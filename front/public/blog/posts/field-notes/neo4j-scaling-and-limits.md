---
title: "How Neo4j Scales, and Where It Stops"
date: "2026-11-29"
dayOrder: 6
excerpt: "Most slow graph queries are slow plans, not small machines. This post reads real Neo4j plans from the Kestrel Bank case, sizes memory in its three buckets plus the part everyone forgets, and climbs the scaling ladder from one server to Infinigraph, up to the ceiling no rung removes: one writer per database."
tags: ["Neo4j", "Performance", "Scalability", "Graph Databases", "Data Architecture", "Infrastructure", "Best Practices", "Banking", "GCP"]
headerImage: "/blog/headers/bamboo-scaffolding-header.jpg"
---

# How Neo4j Scales, and Where It Stops

Kestrel Bank's graph is modeled, loaded, deployed and governed. Then the ring query takes a second and a half, the nightly load runs out of memory, and the architecture review proposes more servers. Usually the plan is wrong, the memory is split badly, or the extra servers would scale reads when the problem is writes. This post closes the enterprise part of the course, after [deployment](/blog/neo4j-deployment-on-gcp) and [governance](/blog/neo4j-graph-governance), and leaves you able to decide three things: why a query is slow, from its plan; how much memory the server needs and of which kind; and which rung of the scaling ladder to climb, and when Neo4j is not the answer.

## The map

The post goes from the cheapest fix to the most expensive, and ends where no fix helps.

```mermaid
flowchart TD
    P["Read the plan<br/><small>PROFILE, EXPLAIN, signals</small>"]:::accent --> S["Start selective<br/><small>anchor where rows are few</small>"]
    S --> E["Eager<br/><small>a load symptom</small>"]
    E --> M["Memory<br/><small>three buckets and the rest</small>"]
    M --> R["Runtimes<br/><small>slotted, pipelined, parallel</small>"]
    R --> L["Scaling ladder<br/><small>replicas, composite, Infinigraph</small>"]
    L --> X["Where it stops<br/><small>one writer per database</small>"]
```

The plan is accented because every later decision depends on it. All numbers below come from the course server, Neo4j 2026.10.2 Community on a laptop with 15.43 GiB of RAM and the Kestrel case loaded: a laptop measurement, not a benchmark. Database hits are deterministic for a given plan and data; times are not.

## 1. Read the plan before tuning anything

**`PROFILE` runs the query and reports, per operator, estimated rows against actual rows, database hits and memory; `EXPLAIN` shows the plan without running it.**

Use `EXPLAIN` for writes. Four signals come first: a `CartesianProduct`, which the Cypher Manual says "ought to be avoided if possible"; an `Eager` in a write query; a `NodeByLabelScan` where a `NodeIndexSeek` should be; and estimated rows far from actual rows.

The ring query from [the modeling post](/blog/neo4j-modeling-for-production), profiled:

```cypher
PROFILE
MATCH (a:Account WHERE a.openedAt >= date('2026-09-01'))
MATCH p = (a) ((:Account)-[:SENT]->(t:Transfer)-[:TO]->(:Account)){3,8} (a)
WHERE all(x IN t WHERE x.amount > 5000000)
RETURN DISTINCT a.accountId, length(p) AS relationships, size(t) AS transfers;
```

The plan, trimmed. Read it bottom up; indented operators run inside the repetition:

```text
Operator                   Est. rows       Rows      DB hits
Distinct                     113,491          6            0
Repeat(Into, Trail)          119,464     24,576            0
  Filter (end Account)   979,511,818    327,675      327,675
  Expand(All) TO         979,511,818    327,675      983,025
  Filter amount          979,511,818    327,675      755,619
  Expand(All) SENT     3,265,039,394    427,944    1,178,027
  Filter Account         187,886,495    106,718      106,718
Filter openedAt                1,451        227        3,628
NodeByLabelScan Account        3,627      3,627        3,628
Total: 3,358,547 db hits, 1.55 s, slotted runtime
```

Three readings. The `NodeByLabelScan` costs 3,628 of 3.36 million hits: an index on `openedAt` would save almost nothing. The estimates inside the repetition are off by three to four orders of magnitude. And the `Repeat` produces 24,576 trails for 6 answers: each hop of the seeded ring carries four parallel transfers, so every cycle is found 4^6 = 4,096 times from each of its six accounts. The cost is multiplicity in the data, and the fix belongs to the model: a derived account to account relationship, maintained by the pipeline, would give the search one edge per pair.

The scan matters when it replaces a seek. A function around the key hides the index:

```cypher
PROFILE MATCH (a:Account) WHERE toUpper(a.accountId) = 'A900000' RETURN a.status;
// NodeByLabelScan + Filter: 7,256 db hits
PROFILE MATCH (a:Account) WHERE a.accountId = 'A900000' RETURN a.status;
// NodeUniqueIndexSeek: 3 db hits
```

The other two signals, from real plans drawn in the order rows flow: an analyst's query with disconnected patterns, and a load that merges a label with no constraint (idea 3).

```mermaid
flowchart LR
    subgraph Analyst["Disconnected MATCH"]
        direction TB
        C["Customer scan<br/><small>2,015 read, 70 high risk</small>"] --> X["CartesianProduct<br/><small>Transfer scan runs 70 times</small>"]:::accent
        X --> R1(["count<br/><small>350, all meaningless</small>"])
    end
    subgraph Load["MERGE without a constraint"]
        direction TB
        L["LoadCSV<br/><small>one row per transfer</small>"] --> M1["Merge src<br/><small>NodeByLabelScan</small>"]
        M1 --> E["Eager<br/><small>every row held first</small>"]:::accent
        E --> M2["Merge dst<br/><small>NodeByLabelScan</small>"]
        M2 --> M3["Merge PAID"]
    end
    Analyst ~~~ Load
```

The analyst wanted large transfers sent by high risk customers and forgot to connect the patterns:

```cypher
PROFILE
MATCH (c:Customer {riskRating: 'high'}), (t:Transfer)
WHERE t.amount >= 100000000
RETURN count(*) AS rows;
// rows = 350; CartesianProduct; Transfer scan 4,412,030 rows; 8,828,161 db hits

PROFILE
MATCH (c:Customer {riskRating: 'high'})-[:HOLDS]->(:Account)-[:SENT]->(t:Transfer)
WHERE t.amount >= 100000000
RETURN count(*) AS rows;
// rows = 0; 9,700 db hits
```

The first returns a number that looks like an answer: 70 customers times the 5 transfers above 100 million pesos. The connected query says the truth, none, for 900 times fewer hits. A `CartesianProduct` over two scans is almost always a bug; idea 3 shows a harmless one.

## 2. Start from the selective side

**The cost of a traversal is set by where it starts; start where the fewest rows are, which may be an index rather than a node.**

[The modeling post](/blog/neo4j-modeling-for-production) measured the easy case: the treasury's payments to one employee account cost 199 hits from the employee side and 198,028 from `A900000`. The harder case has no small endpoint. "How much did the treasury pay in March 2026?" names only the hub:

```cypher
PROFILE
MATCH (:Account {accountId: 'A900000'})-[:SENT]->(t:Transfer)
WHERE t.at >= localdatetime('2026-03-01T00:00') AND t.at < localdatetime('2026-04-01T00:00')
RETURN count(t) AS transfers, sum(t.amount) AS total;
// 1,500 transfers; Expand(All) estimated 17 rows, actual 33,000; 69,008 db hits
```

The planner starts at the hub because its statistics are averages: an account sends 17 transfers on average. The selective side here is time. The range index on `Transfer.at` finds 2,435 March transfers, each with one sender to check:

```cypher
PROFILE
MATCH (t:Transfer)
WHERE t.at >= localdatetime('2026-03-01T00:00') AND t.at < localdatetime('2026-04-01T00:00')
  AND EXISTS { (:Account {accountId: 'A900000'})-[:SENT]->(t) }
RETURN count(t) AS transfers, sum(t.amount) AS total;
// 1,500 transfers; NodeIndexSeekByRange then SemiApply; 15,178 db hits
```

Same answer, 4.5 times fewer hits:

```mermaid
flowchart LR
    subgraph Hub["From the hub"]
        direction TB
        H["A900000<br/><small>planner expects 17 transfers</small>"] --> HT["33,000 transfers<br/><small>all read, then filtered</small>"]
        HT --> HR(["1,500 in March<br/><small>69,008 db hits</small>"])
    end
    subgraph Time["From the time index"]
        direction TB
        I["Transfer.at range<br/><small>2,435 in March</small>"]:::accent --> S["Sender check<br/><small>one SENT per transfer</small>"]
        S --> TR(["1,500 in March<br/><small>15,178 db hits</small>"])
    end
    Hub ~~~ Time
```

Payroll dominates March, so the gain here is modest. An index hint (`USING INDEX t:Transfer(at)`) also moved the start, but into a hash join: 36,944 hits and 6.8 MB of memory against 128 bytes. Verify every hint with `PROFILE`; a rewrite is cleaner.

## 3. Eager is a symptom, not a sin

**`Eager` makes the query materialize every row before the next step runs; it matters when a large write holds millions of rows in memory, and otherwise it is noise.**

The planner inserts it when a later operator might read what an earlier one wrote, classically when a load merges both ends of a relationship by an unconstrained key. `Counterparty` is not in the case, so nothing constrains it. `EXPLAIN` only:

```cypher
EXPLAIN
LOAD CSV WITH HEADERS FROM 'file:///transfers.csv' AS row
MERGE (src:Counterparty {ref: row.fromAccount})
MERGE (dst:Counterparty {ref: row.toAccount})
MERGE (src)-[:PAID]->(dst);
// Eager: read/set conflict for label: Counterparty
// each Merge: NodeByLabelScan + Filter
```

The second `MERGE` might find a node the first just created, so the plan merges every source and holds all rows in memory before merging destinations. With 63,029 rows, harmless; with an initial load of hundreds of millions, an out of memory error.

Three fixes, in order. The constraint: the same load against `Account`, which has one, plans `MergeUniqueNode` and no `Eager` on 2026.10.2. The ingestion guide's recipe: `MATCH` endpoints already loaded, then `MERGE` the relationship. Or separate node and relationship passes, as [the ingestion post](/blog/neo4j-ingestion-and-curation-gcp) does:

```cypher
EXPLAIN
LOAD CSV WITH HEADERS FROM 'file:///transfers.csv' AS row
MATCH (src:Account {accountId: row.fromAccount})
MATCH (dst:Account {accountId: row.toAccount})
MERGE (src)-[:PAID]->(dst);
// no Eager; CartesianProduct of two NodeUniqueIndexSeek(Locking)
```

That plan has the `CartesianProduct` idea 1 warned about, and it is fine: each side is a unique seek returning one row. A signal is a prompt to look, not a verdict; so is `Eager` in a small write.

## 4. Memory in three buckets, plus what lives outside

**Neo4j's memory is heap, page cache and transaction memory, all configured; vector indexes, Lucene and network buffers live outside them, and on GKE the pod limit must cover everything.**

The course server has no memory settings, so it shows Neo4j's own choices:

```cypher
SHOW SETTINGS YIELD name, value
WHERE name IN ['server.memory.heap.initial_size', 'server.memory.heap.max_size',
  'server.memory.pagecache.size', 'dbms.memory.transaction.total.max',
  'db.memory.transaction.max']
RETURN name, value ORDER BY name;
// heap and page cache: NULL (computed at startup)
// dbms.memory.transaction.total.max 2.70GiB; db.memory.transaction.max 0B
```

The startup log and `neo4j-admin server memory-recommendation` fill in the rest:

| Bucket | Laptop default | Recommendation for 15.43 GiB |
|---|---|---|
| Heap, initial | 248 MiB, JVM heuristic | 5000m |
| Heap, max | 3.86 GiB, JVM heuristic | 5000m |
| Page cache | 5.79 GiB, computed heuristic | 6700m |
| Transaction memory, all transactions | 2.70 GiB, 70% of the computed heap | not given |
| Outside both | whatever is left | 4000m "for the operating system, and the native memory needed by Lucene and Netty" |

Two defaults contradict the manual. The heap starts at 248 MiB and grows, while the manual recommends initial equal to max "to avoid unwanted full garbage collection pauses". And no single transaction is capped, so one runaway query can take the whole 2.70 GiB. A transaction over its limit is killed and the server survives: set one.

Follow the block nobody budgets for:

```mermaid
block-beta
    columns 15
    pod["GKE pod memory limit<br/><small>covers every block below</small>"]:15
    heap["Heap<br/><small>5000m, initial = max</small>"]:5 pc["Page cache<br/><small>6700m, store and native indexes</small>"]:6 os["Outside both<br/><small>4000m: OS, Lucene, vector, Netty</small>"]:4
    tx["Transaction memory<br/><small>a cap inside the heap</small>"]:5 space:10
    class os accent
```

The manual says the vector index "is loaded in OS memory and not in Neo4j page cache". The case's Lucene indexes total 105 KB; real embeddings, as in posts 8 and 9, can outweigh the store.

The manual sizes the page cache as data plus native indexes, times 1.2 for growth. Kestrel's store is 30 MB, so the rule says about 37 MB; the tool says 6.7 GB, because it assumes a dedicated machine and splits its RAM. Size the page cache from the rule, pick the machine from that, and give the rest to heap and operating system. The tool's other advice holds:

```properties
server.memory.heap.initial_size=5000m
server.memory.heap.max_size=5000m
server.memory.pagecache.size=6700m
db.memory.transaction.max=512m          # illustrative; size from your largest legitimate query
server.jvm.additional=-XX:+ExitOnOutOfMemoryError
```

**On GCP.** On GKE the pod's memory limit is the number the kernel enforces. If it equals heap plus page cache, the vector index and Netty buffers push the pod over and it is killed. Add the "outside both" block to the limit, and pick the node machine type from the page cache rule, not from CPU.

## 5. Runtimes: slotted here, pipelined in production, parallel rarely

**The runtime executes the plan: slotted is Community's default, pipelined is the default on Enterprise and all Aura tiers, and parallel is an Enterprise option for long read only analytical queries.**

Asking Community for another runtime does not fail. It runs slotted, silently:

```cypher
PROFILE CYPHER runtime=parallel
MATCH (a:Account)-[:SENT]->(t:Transfer) RETURN count(t) AS transfers;
// Runtime SLOTTED; 202,270 db hits; 63,029 transfers
// the same with runtime=pipelined; no error, no notification in cypher-shell
```

A performance test on Community measures slotted, whatever the query says.

| Runtime | Default on | Good for | Avoid when |
|---|---|---|---|
| Slotted | Community | Everything; interpreted | On Enterprise, where pipelined is the default |
| Pipelined | Enterprise, all Aura tiers | Transactional and mixed workloads | Keep it unless a query proves otherwise |
| Parallel | Opt in, Enterprise | Graph global analytical reads | Writes (unsupported), short queries, high concurrency |

The Cypher Manual's "general rule" for parallel: queries over roughly 500 milliseconds are candidates, and it is "probably not beneficial for queries which take less than half a second". Throughput "may decrease as a result of running many concurrent queries", and anchored, graph local queries (most of what bank applications send) will not run faster. The 1.55 s ring query is a candidate; a payment lookup is not. Set it per query, never as a default.

## 6. The scaling ladder

**Each rung scales one thing: secondaries scale reads, CCDR moves reads and recovery to another region, composite databases federate graphs by domain, Infinigraph shards properties; none of them adds a writer.**

Each rung costs more to operate than the one below:

```mermaid
flowchart BT
    S1["One server<br/><small>bigger RAM, disks, cores</small>"] --> S2["Secondaries<br/><small>scale reads in a region</small>"]:::accent
    S2 --> S3["CCDR replica<br/><small>reads near users, regional DR</small>"]
    S3 --> S4["Composite database<br/><small>federates graphs by domain</small>"]
    S4 --> S5["Infinigraph<br/><small>shards properties</small>"]
    S5 --> C["Ceiling<br/><small>one writer, one graph shard</small>"]:::muted
```

**One server.** Page cache to hold the store, fast disks, cores for concurrency.

**Secondaries** (Enterprise). They apply transaction logs asynchronously and serve reads, up to 20 per database; [the deployment post](/blog/neo4j-deployment-on-gcp) covers topology and routing. Kestrel climbs this rung first: fraud screening reads far more than it writes.

**CCDR** (Enterprise, self managed, GA in 2026.08). A read only replica of a database in another cluster: reads close to users in another region, and a database to promote after a regional outage.

**Composite databases** (Enterprise, self managed, not on Aura). A composite stores no data; it groups aliases to constituent databases so one query can read several:

```cypher
// Enterprise Edition. Community answers: 'CREATE COMPOSITE DATABASE' is not supported.
CREATE COMPOSITE DATABASE kestrel_all;
CREATE ALIAS kestrel_all.payments FOR DATABASE payments;
CREATE ALIAS kestrel_all.documents FOR DATABASE documents;

USE kestrel_all.payments
MATCH (a:Account {accountId: 'A900000'}) RETURN a.status;
```

The limits make it federation, not sharding. Relationships cannot cross constituents (a proxy node keeps the other graph's key), a transaction reads several but writes one, and indexes and privileges live on the constituents. It fits a model that already splits by domain.

**Infinigraph** (property sharding). The graph structure, every node and relationship without properties, lives in a single graph shard; properties are spread by a hash function across property shards, each with its own replicas. Traversals run on the graph shard and properties are fetched afterwards:

```mermaid
architecture-beta
    group inf(cloud)[Infinigraph database]

    service api(server)[Graph API]
    service gs(database)[Graph shard] in inf
    service p1(disk)[Property shard 1] in inf
    service p2(disk)[Property shard 2] in inf
    service p3(disk)[Property shard 3] in inf
    junction j0 in inf
    junction j1 in inf
    junction j2 in inf

    api:R --> L:gs
    gs:R -- L:j1
    j0:B -- T:j1
    j1:B -- T:j2
    j0:R --> L:p1
    j1:R --> L:p2
    j2:R --> L:p3
```

The feature appeared in 2025.12 and the Infinigraph Edition was announced GA on 27 January 2026. It is self managed only ("Not available on Aura") and "not included in the standard Neo4j Enterprise Edition": a separate subscription. Property based access control does not work on sharded databases, which also cannot be CCDR sources or composite constituents. I found no public production case and no independent benchmark. It helps when properties are the weight (wide records, text, embeddings); it does not split the structure.

## 7. Where it stops

**Writes go to one writer per database on every rung, and in Infinigraph the structure lives on one shard; the ceiling of a Neo4j database is one machine's write throughput and one machine's topology.**

More primaries raise fault tolerance and commit latency, not throughput. Figures such as "100 TB and beyond" come from Neo4j's announcement, not a benchmark. The other side has anecdotes: [The Register reported](https://www.theregister.com/2025/09/11/neo4j_property_sharding_to_address_scalability_challenge/) Jaguar Land Rover choosing TigerGraph in 2021 citing scale and NASA moving to Memgraph citing cost. Treat both as claims and measure your workload.

When the ceiling is real, ask which limit you hit:

```mermaid
flowchart TD
    Q(["Neo4j at its ceiling"]) --> W{"Write throughput<br/>beyond one writer?"}
    W -- yes --> SG["Spanner Graph<br/><small>distributed transactions</small>"]
    W -- no --> A{"Analytics over<br/>lake tables?"}
    A -- yes --> BG["BigQuery Graph<br/><small>GQL on existing tables</small>"]
    A -- no --> G{"Whole graph<br/>algorithms?"}
    G -- yes --> GS["GDS sessions<br/><small>ephemeral compute</small>"]
    G -- no --> N["Stay on Neo4j<br/><small>bigger writer, better plans</small>"]:::accent
```

| Option | What it scales | Status | Price you pay |
|---|---|---|---|
| Neo4j, bigger writer | Everything, up to one machine | GA | A ceiling you can see coming |
| [Spanner Graph](/blog/spanner-graph-for-knowledge-and-agents) | Writes, across splits with their own Paxos leaders | GA | Every write pays a consensus round trip; key design decides locality |
| BigQuery Graph | Analytical graph queries on warehouse and Iceberg tables, no ETL | GA since 1 September 2026 | Analytical latency; Google claims petabyte scale without node or edge counts |
| GDS sessions (Aura Graph Analytics) | Algorithm compute, isolated from the database | Documented by Neo4j | Billed while active; a projection per run |

I found no comparable benchmark between Neo4j and either Google service; the analytics post in this series covers GDS sessions.

**On GCP.** Kestrel's answer is a mix: Neo4j for the operational graph fraud screening walks, BigQuery Graph for graph questions over the lake, GDS sessions for nightly algorithms. Spanner Graph enters only if transfers arrive faster than one writer can take.

## Traps

| Looks right | Why it is not | Do this instead |
|---|---|---|
| A composite database as transparent sharding | No relationships across constituents, writes to one per transaction | Split by domain on purpose, with proxy nodes |
| Infinigraph for a huge structure | The structure lives on one graph shard | Use it when properties are the weight |
| More primaries to write faster | One writer; more primaries slow commits | A bigger writer, or Spanner Graph |
| `runtime=parallel` as a default | Read only, slower on short queries and under concurrency | Per query, for reads over about 500 ms |
| Benchmarking runtimes on Community | It runs slotted whatever you ask, without a warning | Test on the edition you deploy |
| Removing every `Eager` | It only hurts large writes under memory pressure | Constraints first; split loads that are large |
| Pod limit equal to heap plus page cache | Vector indexes, Lucene and Netty live outside | Limit above both by the "outside both" block |
| Leaving memory unset | Heap starts at 248 MiB; no per transaction cap | Initial equal to max; set `db.memory.transaction.max` |
| Starting the traversal at the hub | The planner's averages hide the 33,000 edges | Anchor on the selective side, even an index |
| Disconnected patterns in one `MATCH` | A product of scans returns plausible wrong numbers | Connect the pattern; read the plan |
| Press release figures | "100 TB" has no public benchmark behind it | Measure your workload; read the plan |

## Decisions

| Decision | Option | When |
|---|---|---|
| Next rung | Bigger server | Page cache cannot hold the store, or the writer is saturated |
| | Secondaries | Read load grows in one region |
| | CCDR | Reads in another region, or an RTO in minutes after a regional loss |
| | Composite | The model splits by domain and cross domain queries are rare |
| | Infinigraph | Properties or embeddings dominate size and you accept a separate subscription |
| Runtime | Pipelined | Default on Enterprise and Aura; leave it |
| | Parallel | Long graph global reads, low concurrency |
| Heavy analytics | GDS sessions | Algorithms over a projection, isolated from the operational graph |
| | BigQuery Graph | Graph questions over lake tables without moving data |
| Write ceiling | Neo4j | One writer's throughput is enough, with headroom |
| | Spanner Graph | Transactional graph writes beyond one machine |

## Going Deeper

From this blog: [Thinking in Graphs](/blog/neo4j-thinking-in-graphs), [Modeling for Production](/blog/neo4j-modeling-for-production), [Getting Data into Neo4j](/blog/neo4j-ingestion-and-curation-gcp), [Deploying on GCP](/blog/neo4j-deployment-on-gcp) and [Governing the Graph](/blog/neo4j-graph-governance) in this series; [Index-Free Adjacency](/blog/graph-engine-internals-index-free-adjacency) for why a hop is cheap; [Choosing a Graph Engine](/blog/choosing-a-graph-engine-2026), [Spanner Graph](/blog/spanner-graph-for-knowledge-and-agents) and [the GDS execution model](/blog/graph-analytics-gds-execution-model) for the alternatives.

**Books:**
- Robinson, I., Webber, J., & Eifrem, E. (2015). *Graph Databases* (2nd ed.). O'Reilly.
  - The internals chapter frames scale as capacity, latency and throughput.
- Kleppmann, M. (2017). *Designing Data-Intensive Applications.* O'Reilly.
  - Chapters 5 and 6: replication, partitioning, and why writes scale only with partitions that each have a leader.

**Online Resources:**
- [Cypher runtimes](https://neo4j.com/docs/cypher-manual/current/planning-and-tuning/runtimes/concepts/): slotted, pipelined and parallel, with the 500 ms rule.
- [BigQuery Graph GA](https://cloud.google.com/blog/products/data-analytics/bigquery-graph-connecting-data-and-ai-at-scale/): Google's announcement of property graphs over BigQuery tables.
- [Memory configuration](https://neo4j.com/docs/operations-manual/current/performance/memory-configuration/): heap, page cache, transaction memory and the vector index outside.
- [Composite databases](https://neo4j.com/docs/operations-manual/current/database-administration/composite-databases/): constituents, aliases and limits.
- [Property sharding overview](https://neo4j.com/docs/operations-manual/current/scalability/sharded-property-databases/overview/): graph shard, property shards and licensing.

**Questions to Explore:**
- Is a derived account to account relationship worth its pipeline cost to stop the ring query finding each cycle 4,096 times, and who owns its correctness?
- If transfers grew tenfold, would Kestrel hit the write ceiling before the page cache outgrew the largest GKE machine?
