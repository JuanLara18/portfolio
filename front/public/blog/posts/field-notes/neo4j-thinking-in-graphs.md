---
title: "Thinking in Graphs with Neo4j"
date: "2026-11-29"
dayOrder: 1
excerpt: "Part 1 of Neo4j in the Enterprise. What a property graph is, why a traversal is not a join, when a graph pays and when it does not, the Cypher you need on day one, and the three ideas that decide how Neo4j fits next to BigQuery in a bank."
tags: ["Neo4j", "Graph Databases", "Knowledge Graphs", "Data Modeling", "Data Architecture", "GCP", "BigQuery", "Banking", "Enterprise Data", "Best Practices"]
headerImage: "/blog/headers/leaf-veins-network-header.jpg"
---

# Thinking in Graphs with Neo4j

A fraud analyst at a bank asks a question that sounds simple: which customers share a phone, a device or an address with this one, and with whoever shares with them? In the warehouse that is a self join per hop, and nobody knows how many hops the answer needs. Questions like this are why banks run a graph database next to BigQuery, and why some run one they did not need. This post opens a ten part course on Neo4j in enterprise data architecture on GCP. It equips you to make three decisions: whether your problem is really a graph problem or a join wearing a costume; whether to materialize the graph in Neo4j, keep it in sync, or query it where the data already lives; and how to read and write the Cypher you need to start.

## The map

From the model, to the fit, to a concrete bank, to the three ideas the course is built on.

```mermaid
mindmap
  root((Thinking in graphs))
    The model
      Four pieces
      Traversal, not join
    The fit
      When a graph pays
    Kestrel Bank
      The case
      Cypher in ten patterns
    Three theses
      Derived store
      Copy, sync, or not
      Control in the database
```

Each branch is a section; every later post returns to the three theses.

## 1. A graph database stores connections as data

**A property graph has four pieces: nodes, labels, relationships and properties, and the relationships are stored, not computed.**

Here is a fragment of Kestrel Bank, the fictional bank this course runs on. Follow the accented node: one customer, the account they hold, a transfer out of it, and the device they use.

```mermaid
flowchart TD
    C["Customer:Person<br/><small>customerId C00101</small>"]:::accent
    A["Account<br/><small>accountId A003621</small>"]
    T["Transfer<br/><small>COP 9,500,000, channel app</small>"]
    B["Account<br/><small>accountId A003622</small>"]
    D["Device<br/><small>deviceId DEV00000001</small>"]
    C -- HOLDS --> A
    C -- "USES<br/>firstSeen" --> D
    A -- SENT --> T
    T -- TO --> B
```

**Nodes** are things with identity. **Labels** say what kind of thing a node is, and a node can carry several: `Customer:Person` here, `Customer:Company` for a business. **Relationships** have exactly one type and one direction, connect two nodes, and can be traversed either way at query time. **Properties** are key and value pairs on both: `firstSeen` lives on `USES` because it describes the connection.

The transfer is a node, not a relationship between accounts: it has its own identity, amount, time and channel, and later links to alerts and cases. A relationship connects exactly two nodes, so anything that touches a third thing becomes a node.

Neo4j is *schema optional*: you can write any label and property without declaring it. That is not schema less. Kestrel Bank declares a uniqueness constraint on every business key before loading a row, because merging on a key without one can create duplicates. Community Edition gives you uniqueness constraints; existence, type and key constraints, and the declarative graph types that went GA in 2026.06, are Enterprise.

## 2. The traversal is cheap; the join does not exist

**In SQL a hop is a join whose cost depends on the size of the tables; in a graph a hop is following a pointer from where you stand.**

Take the analyst's question in its smallest form: customers who share a device with customer `C00101`. On top is the relational shape, with the accented join table between customers and devices. Below, the same facts as a graph.

```mermaid
flowchart TD
    subgraph REL["Tables"]
        cu[("customer")]
        cd[("customer_device<br/><small>join table</small>")]:::accent
        de[("device")]
        ac[("account<br/><small>customer_id FK</small>")]
        cd -- FK --> cu
        cd -- FK --> de
        ac -- FK --> cu
    end
    subgraph GR["Graph"]
        C["Customer"]
        D["Device"]
        A["Account"]
        C -- USES --> D
        C -- HOLDS --> A
    end
    REL == becomes ==> GR
```

The join table became the `USES` relationship, its extra columns properties on it. The foreign key became `HOLDS`. Surrogate keys disappeared; business keys stayed, each with a uniqueness constraint. The one hop question in SQL:

```sql
SELECT DISTINCT o.customer_id
FROM customer_device me
JOIN customer_device o ON o.device_id = me.device_id
WHERE me.customer_id = 'C00101'
  AND o.customer_id <> 'C00101';
```

Widen it to "anyone who shares a device or an address with this customer, or with someone who does". Each hop adds two joins per kind of link, and unknown depth means a recursive CTE. In Cypher the depth is a number in the pattern:

```cypher
MATCH (c:Customer {customerId: 'C00101'})
      ((:Customer)-[:USES|HAS_ADDRESS]->(:Device|Address)<-[:USES|HAS_ADDRESS]-(:Customer)){1,2}
      (other:Customer)
WHERE other <> c
RETURN count(DISTINCT other) AS reached, collect(DISTINCT other.customerId) AS ids;
```

It returns five customers, `C00102` to `C00106`: the rest of the fraud ring in section 4.

The mechanism is index free adjacency: each node record points to its own relationships, so a hop costs in proportion to that node's degree, not the size of the database, while a join probes an index whose cost grows with the table at every hop. That saving is a constant factor; the bigger win is that a traversal from one entry point touches only the neighbourhood it needs. The mechanics, and where a columnar engine still wins, are in [Inside a Graph Engine: Index-Free Adjacency](/blog/graph-engine-internals-index-free-adjacency).

## 3. When a graph pays, and when it does not

**A graph pays when the question walks relationships of variable or unknown depth from a starting point; it does not pay when the question aggregates rows.**

| Pays | Why | Does not pay | Why |
|---|---|---|---|
| Fraud rings | Shared devices, addresses and money cycles, depth unknown | Monthly balances by segment | One wide table, a `GROUP BY` |
| Beneficial ownership | Ownership chains of one to many levels, shares multiply | Time series of transactions | Ordered scans and windows, not hops |
| Lineage and impact | "What breaks if this table changes" walks dependencies | BI dashboards | Star schemas and aggregates are what the warehouse is built for |
| Customer 360 | Entities linked through many kinds of relationship | Few fixed relationships | Two or three indexed joins are fine |
| Recommendation | Neighbours of neighbours, weighted | Set operations over large sets | Relational engines are optimized for them |

A practical test: if the question fits in two or three indexed joins and the depth never changes, you do not need a graph. If you are writing recursive CTEs, or the question starts with "anyone connected to", you probably do. Even Neo4j concedes that for highly structured, predefined schemas a relational database is the right tool.

**On GCP.** The right column is BigQuery's home ground. For the left column, the next decision is whether to copy the data out of BigQuery at all (section 6).

## 4. Kestrel Bank, the case for the whole course

**Every Cypher snippet in this course runs against one synthetic bank, so you can reproduce every result.**

Kestrel Bank is fictional and Colombian: pesos, six branches from Bogotá to Cartagena, about 2,000 customers, 3,600 accounts and 63,000 transfers, generated with a fixed seed. The model in one picture, with phones, emails and addresses drawn as one box (they are three labels in the data):

```mermaid
erDiagram
    direction LR
    Customer ||--o{ Account : "HOLDS"
    Customer }o--o{ Customer : "OWNS"
    Customer }o--o{ Device : "USES"
    Customer }o--o{ Contact : "HAS_PHONE, EMAIL, ADDRESS"
    Customer ||--o{ RiskState : "HAS_RISK_STATE"
    Account ||--o{ Transfer : "SENT"
    Transfer }o--|| Account : "TO"
    Account }o--|| Product : "OF_PRODUCT"
```

`OWNS` carries a `share`. `RiskState` nodes hold a rating history with `validFrom` and `validTo`, and `CURRENT_RISK` points at the open one. Not drawn: employees and branches, and a small lexical graph of `Document` and `Chunk` nodes for the AI posts. Every loaded node carries a `loadRunId`.

The generator plants patterns later posts must find: a fraud ring, a beneficial ownership chain behind a politically exposed person (PEP), a treasury account that dominates the transfer graph, fifteen duplicate customers, and a versioned risk history. Generator, schema, load and checks live in the blog's repository under [docs/neo4j-course/caso](https://github.com/JuanLara18/portfolio/tree/main/docs/neo4j-course/caso), and run on Neo4j Community 2026.10.2.

The ring first. Six customers opened accounts in September 2026, and they share more than they should. Solid arrows are `USES`, dotted ones `HAS_ADDRESS`; the two accented devices are the signal:

```mermaid
flowchart LR
    C1["C00101"]
    C3["C00103"]
    C5["C00105"]
    C2["C00102"]
    C4["C00104"]
    C6["C00106"]
    D1["DEV00000001"]:::accent
    D2["DEV00000002"]:::accent
    AD["Address<br/><small>Carrera 45 # 12-30, Cali</small>"]:::muted
    C1 & C3 & C5 --> D1
    C2 & C4 & C6 --> D2
    C1 & C2 & C3 & C4 & C5 & C6 -.-> AD
```

The query that finds the two devices:

```cypher
MATCH (d:Device)<-[:USES]-(c:Customer)
WITH d, collect(c.customerId) AS customers
WHERE size(customers) > 2
RETURN d.deviceId AS device, customers;
```

```text
device         customers
DEV00000001    ["C00101", "C00103", "C00105"]
DEV00000002    ["C00102", "C00104", "C00106"]
```

Their accounts, `A003621` to `A003626`, also pass money around a cycle of six transfers.

Then the ownership chain. A PEP owns 60% of a holding that owns 70% of a trading company receiving very large transfers. The effective share is the product along the path:

```cypher
MATCH path = (pep:Person {pep: true})-[:OWNS]->{1,3}(co:Company)
             -[:HOLDS]->(acc:Account)<-[:TO]-(t:Transfer)
WHERE t.amount > 100000000
WITH pep, path, acc, t,
     reduce(s = 1.0, r IN relationships(path) |
            CASE type(r) WHEN 'OWNS' THEN s * r.share ELSE s END) AS effectiveShare
RETURN pep.name, [n IN nodes(path) WHERE n:Company | n.name] AS chain,
       effectiveShare, count(t) AS bigTransfers, sum(t.amount) AS total;
```

```text
pep.name                   chain                                                    effectiveShare  bigTransfers  total
"Valentina Vargas Herrera" ["Altiplano Holdings S.A.S.", "Altiplano Comercial S.A.S."]  0.42            5             2.4E9
```

Five transfers of COP 480 million into a company 42% controlled by a PEP two levels up. In SQL, a recursive CTE with a running product; here, one pattern and a `reduce`.

## 5. Cypher in ten patterns

**Ten shapes cover most of what you write in the first month; each one below ran against the case, with its result in the comment.**

```cypher
// 1. Match a pattern: the accounts a customer holds
MATCH (c:Customer {customerId: 'C00101'})-[:HOLDS]->(a:Account)
RETURN a.accountId, a.openedAt;                   // 3 rows; A003621 opened 2026-09-02

// 2. Filter with WHERE: very large transfers made at a branch
MATCH (a:Account)-[:SENT]->(t:Transfer)-[:TO]->(b:Account)
WHERE t.amount > 100000000 AND t.channel = 'branch'
RETURN a.accountId, b.accountId, t.amount;        // 5 rows, all into A003254

// 3. Aggregate: grouping keys are whatever is not aggregated
MATCH (c:Customer)-[:HOLDS]->(a:Account)
RETURN c.segment, count(a) AS accounts, collect(DISTINCT c.riskRating) AS ratings;
                                                  // retail 3109, sme 300, private 149, corporate 69

// 4. Degree with a COUNT subquery
MATCH (a:Account)
RETURN a.accountId, COUNT { (a)-[:SENT]->() } AS sent
ORDER BY sent DESC LIMIT 2;                       // A900000 33000, A000187 19

// 5. Variable length with a quantified relationship
MATCH (p:Person {pep: true})-[:OWNS]->{1,3}(co:Company)
RETURN p.name, co.name;                           // the holding and the trading company

// 6. OPTIONAL MATCH keeps rows without a match (the outer join)
MATCH (c:Customer {segment: 'private'})
OPTIONAL MATCH (c)-[:CURRENT_RISK]->(s:RiskState)
RETURN s IS NULL AS noRiskHistory, count(*);      // true 73, false 6

// 7. MERGE by key: match if present, create if absent
MERGE (d:Device {deviceId: $deviceId})
  ON CREATE SET d.firstSeen = date()
WITH d
MATCH (c:Customer {customerId: $customerId})
MERGE (c)-[:USES]->(d);

// 8. Batch writes: one transaction per 1000 rows
LOAD CSV WITH HEADERS FROM 'file:///devices.csv' AS row
CALL (row) {
  MATCH (c:Customer {customerId: row.customerId})
  MERGE (d:Device {deviceId: row.deviceId})
  MERGE (c)-[:USES]->(d)
} IN TRANSACTIONS OF 1000 ROWS;

// 9. Shortest path: how money got from one ring account to another
MATCH p = SHORTEST 1 (a:Account {accountId: 'A003621'})-[:SENT|TO]->+(b:Account {accountId: 'A003626'})
RETURN length(p) / 2 AS transfers;                // 5

// 10. Parameters: the value never becomes part of the query text
MATCH (c:Customer {customerId: $id})-[:USES]->(d:Device)
RETURN d.deviceId, COUNT { (d)<-[:USES]-() } AS users;   // with $id = 'C00101': DEV00000001 3
```

Pattern 4 is how you spot dense nodes before they hurt: the treasury account `A900000` has 33,000 transfers, the next one 19. Pattern 7 merges each node by key and then the relationship, never the whole path; the ingestion post explains why. Patterns 7 and 8 write, so they were checked with `EXPLAIN`.

Patterns 5 and 9 use the newer path syntax (a quantifier like `{1,3}` or `+`, and `SHORTEST k`) instead of the old `[*1..3]`. On versions: since 2025.06 Neo4j ships **Cypher 25**, which keeps evolving, beside **Cypher 5**, frozen except for bug and security fixes. Since 2026.02 the shipped `neo4j.conf` sets `db.query.default_language=CYPHER_25`, and the case server reports `CYPHER 25` as its default. A query can pin its version with a `CYPHER 25` or `CYPHER 5` prefix, which keeps legacy code running while you migrate it. For how Cypher relates to the ISO GQL standard and SQL/PGQ, see [GQL, Cypher and SQL/PGQ](/blog/gql-standard-cypher-sqlpgq).

## 6. Three ideas that run through the course

### Thesis one: the graph is almost always a derived store

**In a bank, the truth lives in BigQuery or AlloyDB; Neo4j holds a projection of it built for traversal.**

It is a design principle, not a demotion. If the graph is derived, every load must be re-runnable (merge by business key), every node must say where it came from (a `loadRunId`, plus a `LoadRun` node per run), the graph must be rebuildable from the source, and governance is inherited: a confidential column stays confidential in the graph. The exception is data only the graph produces, such as resolved entities or investigation cases; it needs a way back to the source, or the graph quietly becomes a second system of record.

**On GCP.** Source tables stay in BigQuery or AlloyDB under their existing policies, and the graph reuses their business keys.

### Thesis two: copy, sync, or do not copy

**There are three ways to put a graph over data that lives in GCP, and choosing between them is the first architectural decision.**

```mermaid
flowchart TD
    S[("Source of truth<br/><small>BigQuery, AlloyDB</small>")]:::accent
    S -- "batch load" --> M["Neo4j, materialized<br/><small>milliseconds, algorithms, writes</small>"]
    S -- "change events" --> Y["Neo4j, kept in sync<br/><small>same engine, fresher data</small>"]
    S -- "no copy" --> V["Virtual Graph<br/><small>Cypher translated to SQL</small>"]
    S -- "no copy" --> G["BigQuery Graph<br/><small>GQL over the tables</small>"]
```

**Copy** in batches: millisecond traversals, algorithms and your own writes, paid for with a pipeline and data as fresh as the last load. **Sync**: changes flow in as events applied with `MERGE`; Neo4j's Change Data Capture (Enterprise) covers the other direction. **Do not copy**: query the warehouse in place. Neo4j's **Virtual Graph** reached GA in Aura on GCP, AWS and Azure on 23 November 2026, according to Neo4j's announcement (the Aura docs page still says Public Preview, and the self-managed Enterprise version is in preview). It translates Cypher deterministically into SQL that runs in BigQuery, Snowflake, Databricks or Iceberg; it is read only, answers in seconds to minutes, and rejects `OPTIONAL MATCH`, `EXISTS` subqueries, shortest path, unbounded variable length patterns, and vector or full-text search. Google's **BigQuery Graph**, GA since 1 September 2026, declares a property graph over existing tables and queries it with GQL, keeping BigQuery's row and column security.

| Way | Latency | Writes | Language | Choose it when |
|---|---|---|---|---|
| Neo4j, materialized | Milliseconds | Yes | Cypher | Interactive traversal, graph algorithms, data the graph itself produces |
| Neo4j, kept in sync | Milliseconds | Yes | Cypher | The same, and staleness of a nightly load is not acceptable |
| Virtual Graph | Seconds to minutes | No | Cypher, translated to SQL | Analysts exploring warehouse data in Cypher, no pipeline wanted |
| BigQuery Graph | A BigQuery job | Through the tables | GQL | The data and the team live in BigQuery and the questions are analytical |

For distributed transactional graphs Google offers Spanner Graph, covered in [Understanding Cloud Spanner](/blog/spanner-graph-for-knowledge-and-agents). Kestrel Bank takes the first row: fraud and ownership work needs milliseconds, algorithms and its own writes.

### Thesis three: control lives in the database

**Who can see which part of the graph is enforced by roles and privileges in Neo4j, not by the application or the prompt in front of it.** In Enterprise Edition and the upper Aura tiers, privileges are granted to roles on a subgraph: by label, relationship type, property and, with property based rules, by value. A denial beats a grant. Forbidden reads do not fail; the data simply is not there, so two roles can get different counts from the same query with no error. For AI agents that write their own Cypher, the only boundary they cannot talk their way around is the role their connection runs as. Community Edition has no fine-grained access control, so the governance and agent posts are written against Enterprise.

## Traps

| Looks right | Why it is not | Do this instead |
|---|---|---|
| Load everything into the graph "just in case" | The graph becomes a second lake with no owner, and dense low value nodes slow every traversal | Load what your questions walk; keep the rest in BigQuery and link by key |
| Choose a graph because the problem has relationships | Every schema has relationships; if the question is an aggregation, the warehouse wins | Ask whether the depth is variable or unknown; if not, write the join |
| Translate the relational schema table by table | Join tables become nodes, surrogate keys survive, and traversals get longer for nothing | Model from the questions; join tables become relationships or intermediate nodes |
| Read "schema optional" as "no schema needed" | `MERGE` on a key with no uniqueness constraint can create duplicates, and typos become new labels | Declare uniqueness constraints before the first load; graph types in Enterprise |
| Expect Virtual Graph to behave like materialized Neo4j | It is read only, answers in seconds to minutes, and rejects `OPTIONAL MATCH`, shortest path and unbounded patterns | Use it for analytical exploration; materialize for interactive or algorithmic work |

## Decisions

| Decision | Options | Choose |
|---|---|---|
| Is it a graph problem? | Graph database; joins or a recursive CTE in the warehouse | Graph when questions walk variable or unknown depth from an entry point; warehouse for aggregations, time series, BI |
| How the graph gets its data | Materialize; sync by events; query in place | Materialize for milliseconds, algorithms and own writes; sync when freshness matters; in place for read only analytics |
| Which engine | Neo4j; BigQuery Graph; Spanner Graph | Neo4j for traversal heavy and algorithmic work; BigQuery Graph for analytical questions on BigQuery data; Spanner Graph for distributed transactional workloads |
| Cypher version in new code | Cypher 25; Cypher 5 | Cypher 25; pin legacy queries with a `CYPHER 5` prefix until they are migrated |

## What comes next

1. Thinking in Graphs with Neo4j (this post)
2. Modeling a Graph That Survives Production
3. Getting Data into Neo4j and Keeping It True
4. Deploying Neo4j on GCP: Aura, GKE, and the Choices in Between
5. Governing the Graph: Access, Audit, and Schema as Contract
6. How Neo4j Scales, and Where It Stops
7. Graph Analytics That Pay Their Way
8. Meaning on Top of the Graph
9. GraphRAG and Agents on Neo4j
10. Ten Things That Look Right in Neo4j and Are Not

## Going Deeper

On this blog: storage mechanics in [Inside a Graph Engine](/blog/graph-engine-internals-index-free-adjacency), engine choice in [Choosing a Graph Engine](/blog/choosing-a-graph-engine-2026), standards in [GQL, Cypher and SQL/PGQ](/blog/gql-standard-cypher-sqlpgq), knowledge graphs in [Knowledge Graphs in Practice](/blog/knowledge-graphs-practice), the mathematics in [Graph Theory](/blog/graph-theory-mathematics-of-connections).

**Books:**
- Robinson, I., Webber, J., & Eifrem, E. (2015). *Graph Databases: New Opportunities for Connected Data* (2nd ed.). O'Reilly.
  - The property graph model and index free adjacency from the people who built Neo4j. Read it for the model, not the comparisons.
- Kleppmann, M. (2017). *Designing Data-Intensive Applications.* O'Reilly.
  - Chapter 2 puts graph data models next to relational and document ones, which is the comparison section 3 compresses.

**Online Resources:**
- [Neo4j Fundamentals](https://graphacademy.neo4j.com/courses/neo4j-fundamentals/): GraphAcademy's free first course on nodes, labels, relationships and properties.
- [Cypher 25: deprecations, additions and compatibility](https://neo4j.com/docs/cypher-manual/25/deprecations-additions-removals-compatibility/): what Cypher 25 adds over Cypher 5, version by version.
- [Variable length patterns](https://neo4j.com/docs/cypher-manual/current/patterns/variable-length-patterns/): quantified paths and relationships, the syntax behind patterns 5 and 9.
- [Neo4j Virtual Graph is now generally available](https://neo4j.com/blog/news/neo4j-virtual-graph-is-now-generally-available/): the GA announcement, with sources, limits and latency.
- [BigQuery Graph overview](https://docs.cloud.google.com/bigquery/docs/graph-overview): Google's property graphs over BigQuery tables, with GQL.

**Academic Papers:**
- Deutsch, A., Francis, N., Green, A., Hare, K., Li, B., Libkin, L., et al. (2022). ["Graph Pattern Matching in GQL and SQL/PGQ."](https://arxiv.org/abs/2112.06217) *Proceedings of SIGMOD 2022.*
  - The pattern matching core that quantified path patterns and `SHORTEST` come from, written by the standards' designers.

**Questions to Explore:**
- If Virtual Graph and BigQuery Graph keep closing the latency gap, at what point does materializing a graph stop being worth its pipeline?
- The graph produces facts the warehouse does not have (resolved entities, cases). What is the cleanest way to write them back without making the graph a second system of record?
- Silent read filtering makes an agent's view of the graph depend on its role. How should you test that an agent's answers are complete for the role it runs as?
