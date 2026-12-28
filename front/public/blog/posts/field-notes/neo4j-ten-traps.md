---
title: "Ten Things That Look Right in Neo4j and Are Not"
date: "2026-11-29"
dayOrder: 10
excerpt: "Part 10 of Neo4j in the Enterprise. The incidents that hurt a graph in production rarely start with an exotic bug. They start with a choice that looked reasonable: a MERGE, a load balancer, a GRANT, a PageRank on the live cluster. Ten of them, with the evidence from Kestrel Bank and a checklist to run before go live."
tags: ["Neo4j", "Best Practices", "Graph Databases", "Data Modeling", "Security", "Performance", "GraphRAG", "Knowledge Graphs", "Banking", "Enterprise Data"]
headerImage: "/blog/headers/pitcher-plant-header.jpg"
---

# Ten Things That Look Right in Neo4j and Are Not

Nine posts built Kestrel Bank's graph from the whiteboard to an agent, and each ended with a table of traps. Read together, those tables say something uncomfortable: almost nothing on them is exotic. Each trap is a choice a careful engineer makes because it worked in a relational database, a stateless service or a vector store. This closing post keeps the ten that do the most damage and look the most reasonable, each with what looks right, why it is not (the number the case measured or the line in the documentation), what to do instead, and the post that develops it. It ends with ten questions to answer before go live.

## The map

The ten fall into the five phases of the course, in the order they bite: modeling mistakes are cheap on the whiteboard and expensive after the first load, and the last three appear only once people use the graph.

```mermaid
mindmap
  root((Ten traps))
    Model
      1 MERGE without a key
      2 Values as nodes
    Load
      3 A green load
    Operate
      4 Load balancer
      5 More primaries
      6 Sharding by name
    Govern
      7 DENY and silence
    Use
      8 GDS in production
      9 Read only as boundary
      10 GraphRAG unmeasured
```

Three of them (3, 7 and 10) fail silently: the system answers, and the answer is incomplete.

## 1. MERGE without a uniqueness constraint

**Looks right.** `MERGE` reads as "create if missing", so a nightly load that merges customers by `customerId` looks idempotent.

**Why it is not.** `MERGE` guarantees that a pattern exists, not that it is unique. Without a uniqueness constraint it scans, and the Cypher manual is explicit: two concurrent `MERGE` statements can both find nothing and both create. The Spark connector's `Overwrite` mode is a `MERGE` on `node.keys`, so concurrent partitions duplicate the same way, silently.

**Do this instead.** Create the constraint before the first load, `IF NOT EXISTS` on all DDL, and make the pipeline refuse to run when a merged label has no key. On the case, this lists every label without one:

```cypher
SHOW CONSTRAINTS YIELD type, labelsOrTypes
WHERE type = 'NODE_PROPERTY_UNIQUENESS'
WITH collect(labelsOrTypes[0]) AS keyed
CALL db.labels() YIELD label
WITH label, keyed WHERE NOT label IN keyed
RETURN label;
```

It returns `Person`, `Company` and `RiskState`. The first two are secondary labels on `Customer`, whose key covers them. `RiskState` is a real finding: the case's own loader merges it, from a customer already matched, with no constraint behind it. One sequential load gets away with that; two concurrent ones may not. The fix is a uniqueness constraint on `customerId` plus `validFrom`.

**Where.** [Modeling for Production](/blog/neo4j-modeling-for-production), idea 7, and [Getting Data into Neo4j](/blog/neo4j-ingestion-and-curation-gcp), idea 1.

## 2. Low cardinality values as nodes

**Looks right.** `(:Channel)`, `(:Country)` and `(:Status)` nodes look like normalization, and the whiteboard looks more like a graph.

**Why it is not.** A value with a handful of options, turned into a node, is a supernode by design. The case shows the size of it:

```cypher
MATCH (t:Transfer)
RETURN t.channel AS channel, count(*) AS transfers
ORDER BY transfers DESC;
```

Four values come back, and `web` holds 40,452 of the 63,029 transfers. Follow the accented node: as a node, it would collect all of them, and no question ever starts there.

```mermaid
flowchart TD
    A["Account"] -- SENT --> T["Transfer<br/><small>63,029 in the case</small>"]
    T -- "VIA<br/><small>40,452</small>" --> W["Channel web"]:::accent
    T -- "VIA<br/><small>7,572</small>" --> B["Channel branch"]:::muted
    T -- "VIA<br/><small>7,565</small>" --> P["Channel app"]:::muted
    T -- "VIA<br/><small>7,440</small>" --> M["Channel atm"]:::muted
    W --> Q(["no query starts here"])
```

Country is worse: all 2,015 customers are `CO`, one node holding the whole bank. And a hub hurts whenever a query is forced through it: on the treasury account `A900000`, with 33,000 transfers, the same `PROFILE` went from 199 database hits to 198,028 when a hint made it start at the hub.

**Do this instead.** Keep it a property, or a label if it is small, stable and filters traversals. The test for a node is not "is it a noun" but "will a query start or meet here".

**Where.** [Modeling for Production](/blog/neo4j-modeling-for-production), ideas 2 and 6; reading the plan in [How Neo4j Scales](/blog/neo4j-scaling-and-limits).

## 3. ON ERROR CONTINUE and a green job

**Looks right.** The load finished, the exit code is zero, the dashboard is green.

**Why it is not.** `CALL () { } IN TRANSACTIONS` commits each batch on its own, and with `ON ERROR CONTINUE` a failed batch is skipped while the outer query succeeds. This sketch writes nothing; the second "batch" divides by zero (not run on the course server):

```cypher
UNWIND [1, 0, 2] AS x
CALL (x) {
  WITH 10 / x AS y
  RETURN y
} IN TRANSACTIONS OF 1 ROW
  ON ERROR CONTINUE
  REPORT STATUS AS s
RETURN x, s.committed AS committed, s.errorMessage AS error;
```

By the manual's rules the query succeeds, and the status of the middle batch reports `committed` as false with an `errorMessage`. In Kestrel's transfer load, with batches of 5,000 rows, that row is 5,000 transfers that vanish until month end. And because committed batches stay, the load is not atomic either.

**Do this instead.** Always add `REPORT STATUS AS s`, and turn any row with an `errorMessage` into an alert and a failed run. Recovery is "fix the data and run it again", which is safe only because of trap 1.

**Where.** [Getting Data into Neo4j](/blog/neo4j-ingestion-and-curation-gcp), idea 2.

## 4. A load balancer in front of neo4j://

**Looks right.** One stable address for every client, the way every other database in the bank is fronted.

**Why it is not.** With `neo4j://`, the driver asks a router for a routing table and then connects directly to the address each server advertises. The balancer only handles the first contact. Follow the arrows:

```mermaid
sequenceDiagram
    autonumber
    participant A as Graph API
    participant L as Load balancer
    participant R as Router
    participant W as Writer
    A->>L: routing table for kestrel
    L->>R: forwards the first contact
    R-->>A: writer at its advertised address
    A-xW: write transaction
    note over A,W: address unreachable, driver fails
```

Step 3 returns addresses the balancer never sees. If the client cannot reach them, step 4 fails.

**Do this instead.** Advertise an address per server that clients can reach. On GCP, clients outside the GKE cluster need one internal address per server; an internal load balancer is fine for the first contact, never as the only path. Otherwise, `bolt://` to one server (no routing) or server side routing with `dbms.routing.default_router=SERVER`.

**Where.** [Deploying on GCP](/blog/neo4j-deployment-on-gcp), idea 4.

## 5. More primaries to write faster

**Looks right.** More servers, more throughput, as with any stateless service.

**Why it is not.** Each database has one writer, elected through Raft, and a commit waits for a majority of primaries. Three primaries tolerate one failure and five tolerate two, but every added primary is another replica in the commit path. More primaries raise fault tolerance and commit latency, not write throughput. Secondaries scale reads only.

**Do this instead.** Size the writer for the write rate, put reads on secondaries, and split databases by domain when one writer is not enough (each database gets its own). If transactional graph writes truly exceed one machine, that is a different engine, such as Spanner Graph.

**Where.** [Deploying on GCP](/blog/neo4j-deployment-on-gcp), idea 3, and [How Neo4j Scales](/blog/neo4j-scaling-and-limits).

## 6. Composite databases or Infinigraph as transparent sharding

**Looks right.** A composite database puts several databases behind one name, and Infinigraph is sold as sharding. Together they sound like the warehouse's horizontal scaling.

**Why it is not.** A composite is federation: relationships cannot cross constituents, a transaction reads several but writes one, and indexes and privileges stay on the constituents (Enterprise, self managed, not on Aura). Infinigraph shards properties, not structure: every node and relationship lives in one graph shard. It is self managed only, a separate subscription, and property based access control does not work on sharded databases. "100 TB and beyond" comes from Neo4j's announcement, with no public benchmark behind it.

**Do this instead.** Use a composite when the model already splits by domain and cross domain queries are rare, with proxy nodes that keep the other graph's key. Use Infinigraph when properties (text, embeddings, wide records) are the weight. Neither removes the ceiling of trap 5.

**Where.** [How Neo4j Scales](/blog/neo4j-scaling-and-limits), the scaling ladder.

## 7. DENY undone with a GRANT, and "not seen" read as "not there"

**Looks right.** A team needs data a `DENY` blocks, so an administrator grants something broader. And an empty result means there is nothing to find.

**Why it is not.** `DENY` always wins: a broader `GRANT` does not erase it, both exist, and only `REVOKE` removes one. The second half is worse. In the manual's words, a read restriction makes it look "as if you had a smaller database", with no error. The beneficial owner query returns three owners for account `A003254`, one of them the politically exposed person `C00008`. Run as a role that cannot see `C00008`, it returns two rows, and an agent writes "no PEP involvement".

```cypher
// Enterprise, from the operations manual (not run on the Community server).
REVOKE DENY READ {name} ON GRAPH kestrel NODES Customer FROM fraud_analyst;
```

**Do this instead.** Design roles as additive grants and keep denies for narrow exceptions. Test each role in CI with expected counts, log which role ran each query, and let agents return the role name with the rows.

**Where.** [Governing the Graph](/blog/neo4j-graph-governance), idea 3.

## 8. GDS on the production cluster

**Looks right.** The data is already there, the plugin is installed, and PageRank is one `CALL`.

**Why it is not.** GDS projects a copy of the graph into the heap, where it competes with transactions for memory and CPU and stays until `gds.graph.drop`. Memory follows the algorithm, not the store. The estimate for a fictitious graph of 50 million nodes and 500 million relationships: the topology fits in under 5 GiB, FastRP with 64 dimensions needs about 42 GiB. Neo4j's documentation warns that the plugin can disrupt transactional queries.

**Do this instead.** Run analytics on a dedicated secondary that serves no transactional load and takes no part in elections (GDS Enterprise), or in an Aura Graph Analytics session sized with `.estimate`, with a short TTL and a `delete` in `finally`. Drop projections in the same job that creates them.

**Where.** [Graph Analytics That Pay Their Way](/blog/neo4j-graph-analytics-gds), ideas 3 and 5.

## 9. Read only tools as the agent's security boundary

**Looks right.** `NEO4J_MCP_READ_ONLY=true` removes `write-cypher` from the official MCP server, and Text2Cypher only generates reads, so the agent "can only read".

**Why it is not.** `read-cypher` decides "read only" by running `EXPLAIN` and trusting the query type, and its README warns that custom procedures misclassified as read only can bypass the check. Text2Cypher lets the model write any read the role allows, and Aura Agent's documentation says it can give inconsistent results. Read only does not mean "reads only what this agent should see". Read the layers from top to bottom; only the last one is enforced by the database:

```mermaid
block-beta
    columns 1
    a["Prompt<br/><small>instructions to the model</small>"]
    b["Generated Cypher<br/><small>Text2Cypher writes it</small>"]
    c["Read only check<br/><small>EXPLAIN query type</small>"]
    d["Database role<br/><small>one per agent, its subgraph only</small>"]
    class d accent
```

**Do this instead.** A database user per agent, with a read only role granted only the subgraph its job needs (Enterprise, or Aura Business Critical and VDC). Cypher templates for known questions, Text2Cypher for exploration behind a person, and the role name returned with every answer.

**Where.** [GraphRAG and Agents](/blog/neo4j-graphrag-and-agents), idea 6, on top of [Governing the Graph](/blog/neo4j-graph-governance).

## 10. GraphRAG by default, without measuring

**Looks right.** The graph has relationships, so retrieval over it must beat chunks in a vector index.

**Why it is not.** Independent evaluations say it depends on the question. Han et al. evaluate both under one protocol and gain by selecting or combining them; Xiang et al. (GraphRAG-Bench) find basic RAG comparable or better on simple fact retrieval and GraphRAG ahead on multi-hop and summary questions. Vendor evidence is thin: the text-to-SQL demo Neo4j publishes for its semantic layer rests on three questions, one dataset and ten runs each.

**Do this instead.** Write the questions users ask, with expected answers and evidence chunks, tagged as fact, multi-hop or summary. Run plain vector retrieval as the baseline, add the graph where multi-hop questions fail, and version the question set with the graph.

**Where.** [GraphRAG and Agents](/blog/neo4j-graphrag-and-agents), idea 8.

## And five more

- **A full-text index that does not fold accents.** With the default analyzer, `Maria~` does not find "María"; Kestrel's index uses `standard-folding` ([ingestion](/blog/neo4j-ingestion-and-curation-gcp)).
- **Trusting `DISJOINT BY AUTO`.** On Neo4j 2026.10.2 it inferred nothing for the transfer load and restricted nothing, without a warning. Read the plan; declare the keys ([ingestion](/blog/neo4j-ingestion-and-curation-gcp)).
- **Customer managed keys "later".** On Aura the key is chosen when the instance is created; changing it means cloning ([deployment](/blog/neo4j-deployment-on-gcp)).
- **The default `query.log`.** Literals and parameters land in clear text, PII included. Obfuscate literals and disable parameter logging ([governance](/blog/neo4j-graph-governance)).
- **Labs in the critical path.** n10s, Neocarta and the Labs MCP servers carry no product support and no SLA. Put them behind your own interface ([semantic layer](/blog/neo4j-semantic-layer-ontologies)).

## Checklist before production

One question per trap. A "no" is a ticket, not a footnote.

1. Does every label the pipeline merges have a uniqueness constraint, checked in CI?
2. Will a query ever start or meet at each node type, or is it a value dressed as a node?
3. Does the load fail when any `REPORT STATUS` row carries an `errorMessage`?
4. Can every client reach every server's advertised address?
5. Is the writer sized for the write rate, with reads on secondaries?
6. If you use a composite or Infinigraph, can you say which constraint it does not remove?
7. Does CI run each role against expected counts, and does every log line carry the role?
8. Do algorithms run away from the transactional servers, with an estimate and a drop?
9. Does each agent have its own read only role, scoped to its subgraph?
10. Is there a versioned question set with a vector baseline, and has the graph beaten it?

## Where the course leaves you

The series started with a property graph on a whiteboard and ended with agents reading it through a database role. The thread is the same in all ten posts: Neo4j rewards teams that decide on purpose (the key, the model, the topology, the role, the baseline) and punishes those that inherit the decisions from habit. If you came straight here, the traps are a reading order in disguise; the full path, from [Thinking in Graphs](/blog/neo4j-thinking-in-graphs) to [GraphRAG and Agents](/blog/neo4j-graphrag-and-agents), is on [the series page](/blog/series).

## Going Deeper

On this blog: the whole series, [1](/blog/neo4j-thinking-in-graphs), [2](/blog/neo4j-modeling-for-production), [3](/blog/neo4j-ingestion-and-curation-gcp), [4](/blog/neo4j-deployment-on-gcp), [5](/blog/neo4j-graph-governance), [6](/blog/neo4j-scaling-and-limits), [7](/blog/neo4j-graph-analytics-gds), [8](/blog/neo4j-semantic-layer-ontologies) and [9](/blog/neo4j-graphrag-and-agents); and [Choosing a Graph Engine](/blog/choosing-a-graph-engine-2026) for when the answer to trap 5 is another engine.

**Books:**
- Kleppmann, M. (2017). *Designing Data-Intensive Applications.* O'Reilly.
  - Chapters 5 and 6: replication and partitioning, the theory behind traps 4, 5 and 6.
- Robinson, I., Webber, J., & Eifrem, E. (2015). *Graph Databases* (2nd ed.). O'Reilly.
  - The modeling chapters, where traps 1 and 2 are avoided before the first load.

**Online Resources:**
- [Create constraints](https://neo4j.com/docs/cypher-manual/current/schema/constraints/create-constraints/): every constraint kind, with editions and allowed property types.
- [CALL subqueries in transactions](https://neo4j.com/docs/cypher-manual/current/subqueries/subqueries-in-transactions/): the grammar, error options and `REPORT STATUS`.
- [Clustering introduction](https://neo4j.com/docs/operations-manual/current/clustering/introduction/): servers, primaries, secondaries and Raft.
- [Manage privileges](https://neo4j.com/docs/operations-manual/current/authentication-authorization/manage-privileges/): GRANT, DENY, REVOKE and the "smaller graph" semantics.
- [Memory estimation](https://neo4j.com/docs/graph-data-science/current/common-usage/memory-estimation/): `.estimate` and fictitious graphs.

**Academic Papers:**
- Han, H., Ma, L., Wang, Y., Shomer, H., Lei, Y., Qi, Z., et al. (2025). ["RAG vs. GraphRAG: A Systematic Evaluation and Key Insights."](https://arxiv.org/abs/2502.11371) *arXiv*.
  - One protocol for both approaches; the case for choosing per question.
- Xiang, Z., Wu, C., Zhang, Q., Chen, S., Hong, Z., Huang, X., & Su, J. (2025). ["When to use Graphs in RAG: A Comprehensive Analysis for Graph Retrieval-Augmented Generation."](https://arxiv.org/abs/2506.05690) *arXiv*.
  - GraphRAG-Bench: the task types where trap 10 bites.

**Questions to Explore:**
- Which checklist questions can become an automated test that blocks a deploy, and which will always need a person?
- What would a platform look like where every answer carries its own caveats: the role, the skipped batches, the baseline it beat?
