---
title: "Getting Data into Neo4j and Keeping It True"
date: "2026-11-29"
dayOrder: 3
excerpt: "A graph in a bank is a derived store, and it is only as good as the pipeline that feeds it. This post covers the load paths from GCP into Neo4j, how to make every load safe to run twice, and the curation that keeps the graph honest: provenance, deletes and entity resolution."
tags: ["Neo4j", "Data Pipelines", "Data Engineering", "GCP", "BigQuery", "Entity Resolution", "Data Quality", "Data Curation", "Knowledge Graphs", "Banking", "ETL"]
headerImage: "/blog/headers/salt-evaporation-ponds-header.jpg"
---

# Getting Data into Neo4j and Keeping It True

The model from [the previous post](/blog/neo4j-modeling-for-production) is a promise; the pipeline decides whether it is kept. At Kestrel Bank the truth lives in BigQuery, and the graph is rebuilt from it, topped up during the day, and asked to explain itself whenever an auditor finds a customer twice. The failures are pipeline failures: a load that ran twice and doubled the transfers, a batch that failed quietly, a record deleted at the source that the graph never heard about. Building on [Thinking in Graphs](/blog/neo4j-thinking-in-graphs), this post leaves you able to decide three things: which path to use from GCP for the initial load, the daily increment and the continuous feed; how to make any load safe to run twice; and how to curate the result with provenance, explicit deletes and entity resolution.

## The map

Data leaves BigQuery by one of several paths, passes through writes that can be repeated, lands in Neo4j, and is curated in place. Changes can flow out again.

```mermaid
flowchart TD
    S[("BigQuery and GCS<br/><small>source of truth</small>")] --> P["Load path<br/><small>offline, batch or stream</small>"]
    P --> W["Repeatable writes<br/><small>constraints, MERGE, batches</small>"]:::accent
    W --> G[("Neo4j<br/><small>derived store</small>")]
    G --> C["Curation<br/><small>provenance, deletes, resolution</small>"]
    C --> G
    G -. CDC .-> O["Downstream<br/><small>Pub/Sub, BigQuery</small>"]
```

The accent is on the writes because every other choice depends on them: any load path can fail, retry or be replayed, and only writes that can run twice make that safe.

## 1. Constraints first, then MERGE by key

**`MERGE` guarantees that a pattern exists, not that it is unique; the uniqueness constraint is what makes a load repeatable.**

The Cypher manual is explicit: without a constraint, two concurrent `MERGE` statements can both find nothing and both create. The constraint creates the index that makes the lookup fast and locks the key while a transaction merges it. Kestrel's thirteen constraints come from [the modeling post](/blog/neo4j-modeling-for-production).

The rule is one key per `MERGE`. Merge each node by its key, then the relationship between nodes already bound, and put everything else in `SET` (or `ON CREATE SET` and `ON MATCH SET`). The transfer block of the case load:

```cypher
LOAD CSV WITH HEADERS FROM 'file:///transfers.csv' AS row
CALL (row) {
  MATCH (src:Account {accountId: row.fromAccount})
  MATCH (dst:Account {accountId: row.toAccount})
  MERGE (t:Transfer {txId: row.txId})
  SET t.amount = toFloat(row.amount), t.currency = row.currency,
      t.at = localdatetime(row.at), t.channel = row.channel, t.loadRunId = $runId
  MERGE (src)-[:SENT]->(t)
  MERGE (t)-[:TO]->(dst)
} IN TRANSACTIONS OF 5000 ROWS
  ON ERROR CONTINUE
  REPORT STATUS AS s
WITH s WHERE s.errorMessage IS NOT NULL
RETURN s.transactionId, s.errorMessage;
```

Run it twice and the graph does not change. Three ways to break that are common. Merging the whole path, `MERGE (a:Account {accountId: $a})-[:SENT]->(t:Transfer {txId: $t})`, creates new accounts whenever that exact path is missing, even if the accounts exist. A changing property inside the `MERGE` pattern creates a second node the day the value changes. And a missing key fails the statement:

```cypher
MERGE (c:Customer {customerId: null}) RETURN c;
// 22N31: data exception - invalid properties in merge pattern.
// 'MERGE' cannot be used with a graph element property value that is null.
```

Filter null keys first, and count what you dropped.

## 2. Batches, not one giant transaction

**Load in batches with `CALL () { } IN TRANSACTIONS`, and accept that a load made of batches is not atomic.**

`IN TRANSACTIONS OF n ROWS` commits every `n` rows; the default is 1000. Neo4j's ingestion guide says to start at 1000 and double until you hit problems, lower if each row does a lot of work. Kestrel's transfers use 5000 because each row is small.

The catch, in the manual's words: inner transactions already committed "remain unchanged and are not rolled back". Follow a load whose second batch hits a bad row:

```mermaid
sequenceDiagram
    autonumber
    participant Q as Outer query
    participant T as Inner transaction
    participant S as Status rows
    Q->>T: rows 1 to 5000
    T-->>Q: committed
    Q->>T: rows 5001 to 10000
    T-->>Q: failed, rolled back
    Q->>S: errorMessage for batch 2
    Q->>T: rows 10001 to 15000
    T-->>Q: committed
    note over Q: query succeeds, batch 2 is missing
```

Step 4 is the one to plan for. With `ON ERROR CONTINUE` the failed batch is skipped and the outer query reports success. The other options: `FAIL` (the default) fails the query, `BREAK` stops but keeps the outer query alive, and `RETRY` tries again with backoff (30 seconds by default) before falling back to one of the three.

`REPORT STATUS AS s` returns one row per batch with `started`, `committed`, `transactionId` and `errorMessage`, and is allowed only with `CONTINUE` and `BREAK`. A production job turns any row with an error into an alert and a failed run. `ON ERROR CONTINUE` without that check is how 5000 transfers vanish until month end.

Because batches are not atomic, recovery is never "roll back the load". It is "fix the data and run it again", which works only because of idea 1.

## 3. Parallel only when batches do not touch

**`IN CONCURRENT TRANSACTIONS` runs batches on several threads, and two batches that lock the same nodes in opposite order deadlock.**

A `MERGE` locks what it touches. In the transfer load the plan shows `LOCK(src, t)` and `LOCK(t, dst)`, so every batch with a payroll transfer locks `A900000`, the treasury account with 33,000 transfers. Sequentially that is free. Concurrently, follow the cycle:

```mermaid
flowchart TD
    subgraph Dead["Deadlock"]
        direction TB
        B1["Batch 1<br/><small>holds A900000</small>"] -- waits for --> X["A001234<br/><small>an employee account</small>"]
        X -- held by --> B2["Batch 2<br/><small>holds A001234</small>"]
        B2 -- waits for --> H["A900000<br/><small>treasury, 33,000 transfers</small>"]:::accent
        H -- held by --> B1
    end
    subgraph Out["Way out"]
        direction TB
        P1["Dense nodes first<br/><small>separate sequential step</small>"] --> P2["Sort by the hot key<br/><small>its rows share batches</small>"]
        P2 --> P3["DISJOINT BY and RETRY<br/><small>scheduler keeps keys apart</small>"]
    end
    Dead ~~~ Out
```

One of the two transactions fails, and you have a failed batch. The ingestion guide's recipe: create the dense nodes first, in a separate step, so concurrent batches only match them; sort the input by the column that maps to the dense node, so its rows land in consecutive batches; and add `ON ERROR RETRY ... THEN CONTINUE` for the conflicts that remain.

Cypher 25 adds `DISJOINT BY` (since Neo4j 2026.06), which tells the scheduler which keys a batch locks so that batches sharing a key never run at once. Checked with `EXPLAIN`, so nothing is written:

```cypher
EXPLAIN
LOAD CSV WITH HEADERS FROM 'file:///transfers.csv' AS row
MATCH (src:Account {accountId: row.fromAccount})
MATCH (dst:Account {accountId: row.toAccount})
CALL (src, dst, row) {
  MERGE (t:Transfer {txId: row.txId})
  SET t.amount = toFloat(row.amount), t.at = localdatetime(row.at)
  MERGE (src)-[:SENT]->(t)
  MERGE (t)-[:TO]->(dst)
} IN 4 CONCURRENT TRANSACTIONS OF 1000 ROWS
  DISJOINT BY (row.fromAccount, row.toAccount)
  ON ERROR RETRY FOR 10 SECONDS THEN CONTINUE
  REPORT STATUS AS s
RETURN s.errorMessage;
```

`DISJOINT BY AUTO` infers the keys from the `MERGE` patterns instead. Check what it inferred: on the course server (Neo4j 2026.10.2), the plan for a plain `MERGE (d:Device {deviceId: row.deviceId})` load showed `DISJOINT BY (row.deviceId)`, but for this transfer load `AUTO` inferred nothing and restricted nothing, without a warning. The explicit form appears in the plan.

## 4. The initial load is offline

**For the first large load, `neo4j-admin database import` writes store files directly; it is fast because it skips the transaction machinery, and that has consequences.**

The full mode imports into a database that does not exist or is empty, from CSV (or Parquet) with a header per source. It does not run Cypher, and the operations manual says CDC captures nothing it loads. Constraints come afterwards, unless you pass `--schema` with a Cypher file of constraints and indexes: Enterprise, block format, since 2025.02.

The incremental mode adds to an existing database. It is **Enterprise**, block format only, needs uniqueness constraints on the keys it matches, and runs in three stages: `prepare` (stopped), `build` (stopped or read only), `merge` (stopped). Since 2025.01 an `:ACTION` column can update or delete, and since 2026.02 there is `--dry-run`.

For scale, a measurement and not a benchmark: the Cypher load of the whole Kestrel case, about 77,000 nodes and 144,000 relationships, took 28 seconds between the `startedAt` and `finishedAt` of its `LoadRun`, on a laptop. Batched Cypher is fine for millions; admin import is for hundreds of millions and a night of downtime.

**On GCP.** On self-managed Neo4j (GKE or a VM, the subject of the deployment post in this series), export from BigQuery to CSV or Parquet in Cloud Storage, copy to the server, import, start. Plan the CDC resync from day one.

## 5. Three ways in from GCP, and one that does not copy

**The managed paths from BigQuery are a Dataflow template, the Aura Import Service and the Spark connector; the continuous path is CDC; Virtual Graph skips the copy.**

Data goes in along the bottom row, through files in Cloud Storage or read straight from BigQuery, and changes come back out along the top.

```mermaid
architecture-beta
    group gcp(cloud)[GCP project]

    service bq(database)[BigQuery] in gcp
    service gcs(disk)[Cloud Storage] in gcp
    service df(server)[Dataflow or Dataproc] in gcp
    service neo(database)[Neo4j] in gcp
    service kc(server)[Kafka Connect] in gcp
    service ps(cloud)[Pub/Sub] in gcp
    service out(database)[BigQuery results] in gcp

    bq:R --> L:gcs
    gcs:R --> L:df
    df:R --> L:neo
    neo:R --> R:kc
    kc:L --> R:ps
    ps:L --> R:out
```

| Path | State | What it is | What to watch |
|---|---|---|---|
| Dataflow Flex Template `Google_Cloud_to_Neo4j` | Preview | JSON job spec in GCS: `config`, `sources`, `targets`, `actions`; nodes `create` or `merge` | No BIGNUMERIC, GEOGRAPHY, JSON, INTERVAL or STRUCT; key constraints need Enterprise; pin a dated template, not `latest` |
| Aura Import Service | API `v2beta1` | Visual model plus `POST import/jobs`; jobs match and update | BigQuery source with private connection not supported |
| Spark connector 6.x on Dataproc | GA, 6.2 | `Append` uses `CREATE`, `Overwrite` uses `MERGE` on `node.keys` | One commit per batch per partition; `Overwrite` without a constraint duplicates silently |
| CDC and Kafka Connect | GA, Enterprise, Aura BC or VDC | Change events to Kafka, then Pub/Sub | Idea 6 |
| Virtual Graph | GA in Aura, 23 November 2026 | Cypher translated to SQL that runs in BigQuery | Read only, seconds to minutes, no `OPTIONAL MATCH` |

The template's defaults show where the locks are: 5000 rows and 10 workers for nodes, 1000 rows and one worker for relationships. Credentials go in Secret Manager (`neo4jConnectionSecretId`). Version the job spec with the constraints it assumes, as in [the ontology pipeline post](/blog/ontology-production-pipeline-gcp). Virtual Graph ([first post](/blog/neo4j-thinking-in-graphs)) is here because the cheapest pipeline is the one you do not build.

**On GCP, the way back.** No official connector writes Neo4j results into BigQuery. `gds-bigquery` is experimental, in Early Access, not for production. The pattern Neo4j publishes is SQL to pandas, an Aura Graph Analytics session, results to a DataFrame, and your own code loads BigQuery. For query results, a Spark or Dataflow job with the driver does the same. Test that export like any pipeline.

## 6. CDC is a stream, not a replica

**Change Data Capture turns the transaction log into a stream of change events; it does not copy the database, and it only covers what the log still holds.**

CDC is **Enterprise** (and Aura Business Critical or Virtual Dedicated Cloud), since 5.13. It is enabled per database: `DIFF` records what changed, `FULL` the entity before and after.

```cypher
// Enterprise Edition. Not run on the course server.
ALTER DATABASE neo4j SET OPTION txLogEnrichment "DIFF";
```

It is not an exact copy: the docs say creation date, creating user and internal IDs are not replicated, and point to clustering or backups for that. It costs log: plan for 50% more transaction log data with `DIFF`, 75% with `FULL`. Switching modes changes the event format at once, and turning CDC off invalidates every change identifier issued. Reading with `db.cdc.query` needs admin level privileges, to be granted narrowly.

Retention is what causes incidents. Events live in the transaction log, pruned by `db.tx_log.rotation.retention_policy`. With seven days of retention, as an example:

```mermaid
timeline TD
    section Normal
      Day 0 : Consumer reads change c100
      Day 1 : Consumer stops
    section Retention passes
      Day 8 : Rotation prunes day 1 : unread changes gone
    section Recovery
      Day 9 : Consumer asks for changes after c100 : the log no longer has them : full resync
```

The docs' rule: retention at or above the downtime your consumer can tolerate. The same logs serve differential backups and clustering, so the setting is shared with the platform team.

**On GCP.** Neo4j documents the path to Pub/Sub through Kafka Connect: its source connector reads CDC, Google's Pub/Sub sink connector publishes. A BigQuery subscription on the topic lands the events in a table (plain GCP, not in Neo4j's docs). The Kafka connector 6.x (6.1) cannot read events from a 5.x source: drain the 5.x pipeline before migrating. Neo4j does not document running it on Google's managed Kafka.

## 7. Provenance makes the graph auditable

**Every node records which load wrote it, and every deletion arrives as an event, because a derived graph cannot see what disappeared at the source.**

Kestrel stamps every entity with `loadRunId` and keeps a `LoadRun` node per run. The hash is a proposal, not in the case: a hash of the source row lets the next run skip unchanged rows and prove which version it loaded.

```mermaid
erDiagram
    LOAD_RUN ||--o{ CUSTOMER : stamps
    LOAD_RUN ||--o{ TRANSFER : stamps
    LOAD_RUN {
        string runId PK
        string source
        datetime startedAt
        datetime finishedAt
    }
    CUSTOMER {
        string customerId PK
        string loadRunId FK
        string sourceHash "proposed"
    }
    TRANSFER {
        string txId PK
        string loadRunId FK
    }
```

Provenance is queryable. Which nodes carry no run?

```cypher
MATCH (n) WHERE n.loadRunId IS NULL
RETURN labels(n) AS labels, count(*) AS nodes ORDER BY nodes DESC;
```

On the case: `Device` (2,420), `Email` (2,000), `Phone` (1,800), `Address` (1,795), `RiskState` (240) and the `LoadRun` itself. The case stamps entities but not identifier and history nodes, a gap this query found while writing this post. Run it after every load.

Deletes are the harder half. A `MERGE` load only adds and updates. Neo4j has no official guidance on lineage, deletes or late data, so what follows is my own design. After a full load, whatever the run did not touch is gone from the source, and a sweep marks it:

```cypher
EXPLAIN
MATCH (a:Account)
WHERE a.loadRunId <> 'run-002' AND a.status <> 'gone_from_source'
CALL (a) {
  SET a.status = 'gone_from_source', a.goneSinceRun = 'run-002'
} IN TRANSACTIONS OF 1000 ROWS;
```

After an incremental load absence means nothing, so deletes must arrive as explicit events (a tombstone row, a delete from the source system's change feed). Mark first, delete later: an investigator may still need the closed account, and a sweep after a partial load would mark half the bank. Bulk deletes on Enterprise can go through the incremental import's `:ACTION` column.

## 8. Entity resolution is curation, not a load step

**Deciding that two records are the same customer is a judgment with evidence, made on the graph after the load, and reviewed where the evidence is weak.**

Kestrel hides fifteen duplicates: the same person registered twice, with and without accents, sharing a phone and an email. The route, with the accent on the step that groups:

```mermaid
flowchart TD
    R["Customer records"] --> I["Shared identifiers<br/><small>phone, email, address, device</small>"]
    I --> W["WCC groups<br/><small>connected by any identifier</small>"]:::accent
    W --> D{"Clear evidence?"}
    D -- yes --> A["Accept by rule<br/><small>phone and email shared</small>"]
    D -- no --> H["Human review<br/><small>large groups, weak links</small>"]
    F["Full-text candidates<br/><small>folded accents, fuzzy</small>"] --> H
    A --> E["Resolved customer"]
    H -- confirmed --> E
```

Deterministic rules first. Sharing both a phone and an email is strong evidence here:

```cypher
MATCH (c1:Customer)-[:HAS_PHONE]->(:Phone)<-[:HAS_PHONE]-(c2:Customer)
WHERE c1.customerId < c2.customerId
MATCH (c1)-[:HAS_EMAIL]->(:Email)<-[:HAS_EMAIL]-(c2)
RETURN count(*) AS pairs;
```

It returns the 15 seeded pairs, among them `C00302` "María Torres Martínez" and `C02002` "Maria Torres". The obvious rule is worse: 422 pairs of Kestrel customers have identical names, and not one shares a phone or an email. Matching on name would merge 422 pairs of different people.

For fuzzy names, a full-text index gives candidates. With the default analyzer, `Maria~` does not find "María", a trap found while building the case; Kestrel's index uses `standard-folding`:

```cypher
CALL db.index.fulltext.queryNodes('customer_name_ft', 'Maria~ AND Torres~')
YIELD node, score
RETURN node.customerId, node.name, round(score, 2) AS score
ORDER BY score DESC LIMIT 5;
```

The true duplicate, `C00302`, ties at 2.51 with three other customers named María and Torres. Full-text makes a short list for a reviewer, never a merge.

To consolidate, Weakly Connected Components groups everything that touches. The case's `04-gds.cypher` projects customers who share a phone, email, address or device into a customer graph and runs `gds.wcc.stream`: one group of six (the fraud ring) and fifteen groups of two (the duplicates). Same algorithm, two meanings, so a group is a candidate, not a verdict.

Design for WCC's failure mode: one false link, such as a shared call center number, joins two families into one entity. Cap group size, send large groups to review, and keep identifiers that many customers share out of the projection. For the grey zone, GDS Node Similarity or an external engine such as Senzing, both behind a review queue. [Populating a knowledge graph with LLMs](/blog/populating-knowledge-graph-llms-banking) covers resolution for extracted entities.

## Traps

| Looks right | Why it is not | Do this instead |
|---|---|---|
| `MERGE` of the whole path | Creates nodes whenever that exact path is missing | `MERGE` each node by key, then the relationship |
| `ON ERROR CONTINUE` and a green job | The skipped batch is gone, the query succeeds | `REPORT STATUS`; fail the run on any `errorMessage` |
| A batched load treated as atomic | Committed batches stay when a later one fails | Repeatable loads; recover by fixing and rerunning |
| Trusting `DISJOINT BY AUTO` | It may infer no keys and restrict nothing | Read the plan; declare keys explicitly |
| Admin import with CDC consumers | The import never reaches CDC | Resync every consumer after a bulk import |
| CDC retention below consumer downtime | Pruned changes cannot be replayed | Retention at or above tolerated downtime; alert on lag |
| Spark `Overwrite` without a constraint | Concurrent partitions duplicate silently | Uniqueness constraint before the first write |
| `apoc.periodic.iterate` with `parallel: true` | Deprecated since 2026.04, deadlock prone | `IN CONCURRENT TRANSACTIONS`, idea 3 |
| Accepting every WCC group | One false link bridges two groups | Size cap, drop hub identifiers, review queue |
| A constraint created on a loaded graph | Fails on dirty data, reports only the first violation | Find all violations with `MATCH` first |

## Decisions

| Decision | Option | When |
|---|---|---|
| Initial load | `neo4j-admin database import` | Hundreds of millions of rows, empty database, offline window |
| | Batched Cypher | Millions of rows, or the database must stay online |
| Continuous feed | CDC | Downstream systems need Neo4j's changes as a stream (Enterprise, Aura BC or VDC) |
| | Own events into `MERGE` | Changes originate upstream and already flow through Pub/Sub |
| | Scheduled reload | Hours of staleness are fine; simplest to operate and audit |
| Copy or not | Materialize | Milliseconds, algorithms, writes of your own |
| | Virtual Graph | Read only analytics that tolerate seconds |
| Entity resolution | Rules | Strong shared identifiers |
| | WCC | Consolidating matches into groups, with a size cap |
| | Similarity or external engine | The grey zone, always with human review |

## Going Deeper

From this blog: [Thinking in Graphs](/blog/neo4j-thinking-in-graphs) and [Modeling for Production](/blog/neo4j-modeling-for-production) for the case, [the ontology pipeline](/blog/ontology-production-pipeline-gcp) for versioning, [Knowledge Base Curation](/blog/knowledge-base-curation) for the same discipline on documents, and [Graph Fraud Detection](/blog/graph-fraud-detection-rings-synthetic-identity) for what shared identifiers are used for next.

**Books:**
- Kleppmann, M. (2017). *Designing Data-Intensive Applications.* O'Reilly.
  - Chapters 10 and 11: batch and stream processing, change data capture and derived data.
- Christen, P. (2012). *Data Matching: Concepts and Techniques for Record Linkage, Entity Resolution, and Duplicate Detection.* Springer.
  - The full method behind idea 8: blocking, comparison, classification, evaluation.

**Online Resources:**
- [Transactional and concurrent Cypher ingestion](https://neo4j.com/docs/data-ingestion-guide/best-practices/transactional-and-concurrent-cypher-ingestion/): batch sizes, dense nodes, retry and `DISJOINT BY`.
- [CALL subqueries in transactions](https://neo4j.com/docs/cypher-manual/current/subqueries/subqueries-in-transactions/): the grammar, error options and `REPORT STATUS`.
- [Incremental import](https://neo4j.com/docs/operations-manual/current/import/incremental-import/): stages, constraints and the `:ACTION` column.
- [Change Data Capture](https://neo4j.com/docs/cdc/current/): modes, retention and what CDC is not for.
- [Google Cloud to Neo4j template](https://docs.cloud.google.com/dataflow/docs/guides/templates/provided/google-cloud-to-neo4j): parameters, job spec and unsupported types.

**Questions to Explore:**
- If deletes arrive as events and loads are repeatable, when does the nightly full reload become only a reconciliation check?
- Entity resolution decisions are facts no source system has. Where should they live so that rebuilding the graph does not lose them?
