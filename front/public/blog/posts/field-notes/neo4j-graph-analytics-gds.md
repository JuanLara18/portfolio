---
title: "Graph Analytics That Pay Their Way"
date: "2026-11-29"
dayOrder: 7
excerpt: "Part 7 of Neo4j in the Enterprise. Graph Data Science copies the graph into memory and computes there, so the projection is the real decision. This post runs it on Kestrel Bank, chooses where the computation should live, and takes the results back to BigQuery and to the analysts."
tags: ["Neo4j", "Graph Theory", "Fraud Detection", "Entity Resolution", "BigQuery", "GCP", "Data Science", "Banking", "Knowledge Graphs", "Best Practices"]
headerImage: "/blog/headers/leafcutter-ant-header.jpg"
---

# Graph Analytics That Pay Their Way

Kestrel Bank's fraud team wants a score per account, the entity resolution team wants groups of customers, and data science wants features for Vertex AI. All three say "run PageRank on the graph", and half the time something cheaper would do. Graph algorithms earn their cost when the signal is in the network and nowhere else. This post opens the part of the course about using the graph, and leaves you able to decide three things: whether a question needs Graph Data Science (GDS) or is served by Cypher, SQL or a dataframe; where the computation runs, as a plugin in the database, on a dedicated server or in an ephemeral session; and how results get back to BigQuery and to the analysts.

## The map

A question earns GDS only if the network carries the signal. Then the work is a projection, an estimate, an algorithm, a place to run it, and a way back.

```mermaid
flowchart TD
    Q(["Business question"]) --> N{"Signal in the network?"}
    N -- no --> S["Cypher, SQL, a dataframe"]:::muted
    N -- yes --> P["Projection<br/><small>what is a node, what is an edge</small>"]:::accent
    P --> E["Estimate<br/><small>memory before heap</small>"]
    E --> A["Algorithm<br/><small>by family and tier</small>"]
    A --> W["Where it runs<br/><small>plugin, secondary, session</small>"]
    W --> B["Back to people<br/><small>BigQuery, Explore, Dashboards</small>"]
```

The accent is on the projection: idea 2 shows it changes results more than the algorithm does.

## 1. GDS copies the graph into memory and computes there

**GDS does not query the stored graph; it projects a copy into the heap, runs algorithms on the copy, and keeps it there until you drop it.**

The [execution model post](/blog/graph-analytics-gds-execution-model) covers the in-memory format in depth. What matters here is where each output lands:

```mermaid
flowchart TD
    DB[("Neo4j store<br/><small>the stored graph</small>")] -- project --> G["In-memory projection<br/><small>lives on the heap</small>"]:::accent
    G -- run --> AL["Algorithm"]
    AL -- stream --> R["Rows to the client"]
    AL -- stats --> ST["One summary row"]
    AL -- mutate --> G
    AL -- write --> DB
    G -- "gds.graph.drop" --> X(["Heap freed"])
```

`stream` returns one row per node or pair. `stats` returns one summary row, for calibrating parameters. `mutate` adds the result to the projection, so the next algorithm reads it without touching the database. `write` is the only mode that changes the stored graph; every snippet here uses the other three.

The arrow teams forget is the last one. A projection holds heap until `gds.graph.drop` or a restart, and every analyst who projects and walks away leaves a copy behind:

```cypher
CALL gds.graph.list() YIELD graphName, memoryUsage, nodeCount
RETURN graphName, memoryUsage, nodeCount;

CALL gds.graph.drop('p7_sharedIds') YIELD graphName RETURN graphName;
```

## 2. The projection is the analytical decision

**What becomes a node, what becomes an edge, its direction, its weight and how parallel edges aggregate decide the answer before any algorithm runs.**

The stored graph is bipartite: customers point at phones, emails, addresses and devices. "Which customers belong together" is about customers only, so the projection folds shared identifiers into a weighted edge between two customers:

```mermaid
flowchart TD
    subgraph Stored["Stored: bipartite"]
        C1["C00101"] --> D1["DEV00000001"]:::muted
        C3["C00103"] --> D1
        C1 --> AD["Address"]:::muted
        C3 --> AD
    end
    subgraph Projected["Projected: monopartite"]
        P1["C00101"]:::accent -- "shared: 2" --- P3["C00103"]:::accent
    end
    Stored == "gds.graph.project" ==> Projected
```

The Cypher projection is an aggregation function inside a `WITH`; each row is a source, a target and their properties:

```cypher
MATCH (c1:Customer)-[:HAS_PHONE|HAS_EMAIL|HAS_ADDRESS|USES]->(id)
      <-[:HAS_PHONE|HAS_EMAIL|HAS_ADDRESS|USES]-(c2:Customer)
WHERE c1.customerId < c2.customerId
WITH c1, c2, count(id) AS shared
WITH gds.graph.project('p7_sharedIds', c1, c2,
       { relationshipProperties: { shared: shared } },
       { undirectedRelationshipTypes: ['*'] }) AS g
RETURN g.graphName, g.nodeCount, g.relationshipCount;
```

```text
g.graphName     g.nodeCount  g.relationshipCount
"p7_sharedIds"  36           60
```

Thirty six nodes, not 2,015 customers. A Cypher projection holds only the nodes that appear in its rows. For entity resolution that is fine; for a metric over the population it silently changes the denominator. With an `OPTIONAL MATCH` and a null target the same projection keeps all 2,015 customers and reports 1,995 components instead of 16. The [ingestion post](/blog/neo4j-ingestion-and-curation-gcp) already ran WCC on it: the ring and fifteen duplicate pairs.

Weights change answers too. Project the transfers as accounts to accounts, aggregating 63,029 transfers into 31,471 edges with a count and a total amount, and run PageRank twice:

```cypher
MATCH (a:Account)-[:SENT]->(t:Transfer)-[:TO]->(b:Account)
WITH a, b, count(t) AS transfers, sum(t.amount) AS amount
WITH gds.graph.project('p7_transfers', a, b,
       { relationshipProperties: { transfers: transfers, amount: amount } }) AS g
RETURN g.nodeCount, g.relationshipCount;

CALL gds.pageRank.stream('p7_transfers', { relationshipWeightProperty: 'amount' })
YIELD nodeId, score
RETURN gds.util.asNode(nodeId).accountId AS account, round(score, 2) AS score
ORDER BY score DESC LIMIT 3;
```

```text
account    score            unweighted run:  account    score
"A003254"  6.35                              "A002095"  2.61
"A002577"  3.66                              "A001612"  2.44
"A003428"  3.48                              "A002445"  2.16
```

Unweighted, the top accounts are ordinary. Weighted by amount, the top is `A003254`, held by the trading company 42% controlled by a PEP, which received five transfers of COP 480 million. The projection decided the question.

Two more traps, from the documentation: every node gets the same set of properties, and the first row in which a node appears fixes its labels and properties. Shape the data in the `MATCH`, then project.

## 3. Estimate before you project

**Every projection and algorithm has an `.estimate` that returns the minimum and maximum memory it needs, without allocating anything.**

On the case, customers and their identifiers:

```cypher
CALL gds.graph.project.estimate(['Customer', 'Phone', 'Email', 'Address', 'Device'], '*')
YIELD requiredMemory, nodeCount, relationshipCount
RETURN requiredMemory, nodeCount, relationshipCount;
```

```text
requiredMemory          nodeCount  relationshipCount
"[1262 KiB ... 1774 KiB]"  10030      22516
```

The useful trick is the fictitious graph: pass counts instead of a graph name and GDS sizes a graph you do not have yet, here 50 million nodes and 500 million relationships:

```cypher
CALL gds.graph.project.estimate('*', '*', { nodeCount: 50000000, relationshipCount: 500000000 })
YIELD requiredMemory RETURN requiredMemory;
// "[4024 MiB ... 4792 MiB]"

CALL gds.fastRP.mutate.estimate(
  { nodeProjection: '*', relationshipProjection: '*',
    nodeCount: 50000000, relationshipCount: 500000000 },
  { embeddingDimension: 64, mutateProperty: 'emb' })
YIELD requiredMemory RETURN requiredMemory;
// "[42 GiB ... 43 GiB]"
```

The topology fits in under 5 GiB; FastRP with 64 dimensions needs about 42 GiB. Memory follows what you compute, not what you store, so size the heap or the session from the algorithm estimate. At the other end, `gds.graph.list` reports 36 MiB for the 36 node projection: toy graphs are dominated by fixed allocations.

## 4. Algorithm families, in one table

**Each family answers one kind of bank question; check the tier before you build on it.**

Tiers are production quality, beta and alpha (may change or disappear). In GDS 2026.10 the centrality, community and path finding pages list only production quality algorithms.

| Family | Bank question | Tier in 2026.10 | Result on Kestrel |
|---|---|---|---|
| Components (WCC) | Which customers are linked at all? | Production | 1 group of 6 (the ring), 15 pairs (the duplicates) |
| Centrality (PageRank, betweenness, degree) | Which accounts concentrate money or connections? | Production | Degree: `A900000` with 1,500 counterparties, next 19. Weighted PageRank: `A003254` |
| Communities (Louvain, Leiden) | Which groups are denser inside than out? | Production | Leiden on shared identifiers: the same 16 groups as WCC. Louvain on transfers: modularity about 0.19 |
| Similarity (Node Similarity, kNN) | Who looks like this known bad actor? | Not stated per algorithm | kNN on embeddings, below |
| Path finding | How does money get from A to B? | Production | Cypher `SHORTEST` was enough in [post 1](/blog/neo4j-thinking-in-graphs) |
| Embeddings | Network features for a model | FastRP production; GraphSAGE, Node2Vec, HashGNN beta | Ring accounts nearest to each other, below |
| ML pipelines | Node classification, link prediction | Beta; node regression alpha | Not used |

Leiden on shared identifiers found exactly the WCC components: on tiny groups, communities add nothing. Louvain on transfers returns 11 to 17 communities by run, always with modularity near 0.19: little structure, as expected of random synthetic transfers. Communities pay when components are large, say two families bridged into one WCC group by a call center number.

Embeddings show why `mutate` exists. FastRP writes a vector per account into the projection and kNN reads it there:

```cypher
MATCH (a:Account)-[:SENT]->(t:Transfer)-[:TO]->(b:Account)
WITH a, b, count(t) AS transfers
WITH gds.graph.project('p7_transfersU', a, b, {}, { undirectedRelationshipTypes: ['*'] }) AS g
RETURN g.nodeCount;

CALL gds.fastRP.mutate('p7_transfersU',
  { embeddingDimension: 64, randomSeed: 42, mutateProperty: 'emb' })
YIELD nodePropertiesWritten RETURN nodePropertiesWritten;      // 3348

CALL gds.knn.stream('p7_transfersU',
  { nodeProperties: ['emb'], topK: 3, randomSeed: 42, concurrency: 1 })
YIELD node1, node2, similarity
WITH gds.util.asNode(node1).accountId AS a, gds.util.asNode(node2).accountId AS b, similarity
WHERE a = 'A003621'
RETURN b AS similarAccount, round(similarity, 3) AS similarity;
```

```text
similarAccount  similarity
"A003622"       0.977
"A003626"       0.975
"A003623"       0.935
```

The accounts most similar to ring account `A003621` are other ring accounts, two of them its neighbours in the money cycle. FastRP encodes neighbourhood: a feature, not a fraud label. The [embeddings post](/blog/node-embeddings-fastrp-node2vec-graphsage) covers evaluation and temporal leakage before such a vector feeds a model.

## 5. Where to run it

**The same algorithm can run inside the production database, on a dedicated server, or in an ephemeral session; the choice trades isolation against fixed cost.**

Read the three columns left to right as more isolation; the bottom row is what each one costs while idle:

```mermaid
block-beta
    columns 3
    a["Plugin in the database<br/><small>AuraDB Professional, GDS on a server</small>"] b["Dedicated secondary<br/><small>GDS Enterprise, self managed</small>"] c["Aura Graph Analytics<br/><small>ephemeral session</small>"]
    d["Shares heap and CPU<br/><small>with transactions</small>"] e["Own server<br/><small>same cluster, same data</small>"] f["Own memory<br/><small>copy over the network</small>"]
    g["No extra fixed cost<br/><small>production pays</small>"] h["A server and a license<br/><small>always on</small>"] i["Nothing when idle<br/><small>per session minute</small>"]
```

**Plugin in the database.** On AuraDB Professional the plugin costs nothing extra; Neo4j's documentation warns that it shares resources, can disrupt transactional queries and loses projections on restart. GDS Community, as on this course's server, is capped at 4 cores. Fine for exploration, wrong next to the fraud API.

**Dedicated secondary.** With GDS Enterprise (annual license, no public price), the cluster documentation recommends a server that serves no transactional load and takes no part in elections. In the cluster of [the deployment post](/blog/neo4j-deployment-on-gcp), one more secondary reserved for analytics.

**Aura Graph Analytics (AGA).** A session gets fixed memory and a time to live, receives a projection, runs algorithms and is deleted. It reads from AuraDB, self managed Neo4j or pandas DataFrames. The lifecycle, from the documentation (not run here):

```mermaid
stateDiagram-v2
    [*] --> Provisioning: create, memory and TTL
    Provisioning --> Ready: seconds to minutes
    Ready : project, run, stream
    Ready --> Deleted: delete
    Ready --> Expired: TTL passes
    Expired --> Deleted: after 7 days
    Deleted --> [*]
```

The numbers that drive the design: TTL 1 hour by default, 7 days at most; billing per session minute with a 10 minute minimum; up to 128 GB on Pro and Business Critical, 512 GB on Virtual Dedicated Cloud. At the list price of US$0.40 per GB per hour, a 4 GB session for its minimum costs about 4 × 0.40 × 10/60, or US$0.27 (my arithmetic). Memory does not grow: size it with `sessions.estimate(...)` or the estimates of idea 3. In Aura, Cypher can also open a session implicitly by passing a `memory` key to `gds.graph.project`, and `gds.graph.drop` then deletes it (migration guide, not run here).

**On GCP.** Sessions take a `CloudLocation("gcp", region)`; the documentation's examples use `europe-west1`. Check which regions are offered before the data residency review, and keep the session next to the data: a cross region copy pays egress and may cross a policy.

## 6. The BigQuery round trip

**When the data lives in BigQuery and you need one algorithm, the documented path is SQL to DataFrames, a standalone session, results to a DataFrame, and your own load back.**

Neo4j's BigQuery blog describes this pattern and admits the write back is mentioned but not shown. The Python job is the hub: it reads BigQuery, sends the graph up to the session and gets rows back, then loads them into a table that Vertex AI or a report can use:

```mermaid
architecture-beta
    group gcp(cloud)[GCP project]
    group aura(cloud)[Aura]

    service bq(database)[BigQuery] in gcp
    service job(server)[Python job] in gcp
    service out(database)[Results table] in gcp
    service vx(server)[Vertex AI] in gcp
    service sess(server)[AGA session] in aura

    bq:R --> L:job
    job:T <--> B:sess
    job:B --> T:out
    out:R --> L:vx
```

Assembled from the `graphdatascience` 2.4 documentation and that post. **Not run here**: it needs Aura credentials and a billed session.

```python
# graphdatascience 2.4, standalone session. Not run on the course server.
from datetime import timedelta
from google.cloud import bigquery
from graphdatascience.session import GdsSessions, AuraAPICredentials, CloudLocation, SessionMemory

bq = bigquery.Client()
nodes = bq.query("""
  SELECT FARM_FINGERPRINT(customer_id) AS nodeId, 'Customer' AS labels
  FROM kestrel.customers""").to_dataframe()
rels = bq.query("""
  SELECT src AS sourceNodeId, dst AS targetNodeId, 'SHARES_ID' AS relationshipType, shared
  FROM kestrel.shared_identifier_pairs""").to_dataframe()   # pairs built and deduplicated in SQL

sessions = GdsSessions(api_credentials=AuraAPICredentials.from_env())
gds = sessions.get_or_create(session_name="kestrel-wcc", memory=SessionMemory.m_4GB,
                             ttl=timedelta(minutes=30),
                             cloud_location=CloudLocation("gcp", "europe-west1"))
try:
    G = gds.graph.construct("shared-ids", [nodes], [rels])
    components = gds.wcc.stream(G)                 # DataFrame: nodeId, componentId
finally:
    gds.delete()
bq.load_table_from_dataframe(components, "kestrel.customer_components").result()
```

Four details shape it. Only numeric node properties go into a session, so names stay in BigQuery and join back by key. In standalone mode nothing persists until your code loads the DataFrame. Everything passes through the Python process, so build edges in SQL first (filtered, deduplicated, weighted), never the raw transfer table. And without the `finally`, a crashed job leaves the session billing until its TTL.

Two tempting shortcuts are not ready. `gds-bigquery` (SQL procedures calling GDS) is experimental, Early Access and "not ready for use in production". Virtual Graph, GA in Aura since 23 November 2026 per Neo4j's announcement, translates Cypher into BigQuery SQL but runs no algorithms: compute in AGA, query in Virtual Graph.

## 7. Analysts do not write Cypher

**A score in a table helps a model; an investigator needs to see the neighbourhood, and that means the result stored on the graph and a tool built for browsing it.**

This is where `write` earns its place: once a component or score is a property in the database, the visual tools can filter and style by it. Neo4j offers two:

- **Bloom, called Explore in the Aura console.** The Aura changelog renamed Bloom to Explore and Browser to Query in the console, yet the documentation page under `/docs/aura/explore/` is still titled Bloom, and Bloom remains a standalone product. Check your console before writing a runbook. Perspectives set which labels a team sees and how; search phrases are parameterized, near natural language searches a developer writes once. A fraud team gets "show the ring around account $id" instead of a Cypher prompt.
- **Dashboards.** Tables and charts in Aura, with cards from Cypher or generated from natural language: 3 dashboards on Free, 25 on Professional.

Evidence of what business users use is thin: the European bank in Neo4j's financial crime story reports daily Bloom use by fraud investigators, and ICIJ's reporters searched the Panama Papers through a visual front end. And per the [governance post](/blog/neo4j-graph-governance), the investigator's role still cuts what they see.

## 8. The value is the network signal, not the algorithm

**Most public graph successes in finance describe multi-hop queries, entity resolution and visualization, not named algorithms, and nearly every figure is a vendor claim.**

| Case | Graph pattern | Algorithm or query | The figure, and who says it |
|---|---|---|---|
| Payment fraud (iuvity, Latin America) | Risk profile graph, 250M nodes, 2.2B relationships | Cypher; GDS not named | 200% more detection, US$40M a year avoided: vendor claim |
| Fraud review (Fortune 500 financial firm) | Customers up to 10 degrees, features to SageMaker | Multi-hop traversal | Review time halved: vendor claim |
| Financial crime and AML (European bank) | Counterparties, customers, accounts, entity resolution | GDS embeddings and algorithms, Bloom daily | Qualitative only |
| Beneficial ownership (ICIJ, Panama Papers) | People, companies, addresses, intermediaries | Shortest path, fuzzy search | Volumes are ICIJ's; impact is their own account |
| Entity resolution (Meredith, media) | Anonymous users and shared identifiers | Node Similarity, then WCC | 14 billion IDs to 163 million profiles: vendor claim |
| Data lineage for BCBS 239 (UBS) | Systems, fields and flows | Cypher traversals | No figures |

Only two rows name a GDS algorithm, and one of them ends in WCC, the simplest in the library. No independent study measures what Neo4j or GDS added in fraud or AML. "Up to 80% more accurate" with a footnote reading "customer benchmark data" is a claim to test on your data, not a result. Before projecting anything, walk this tree:

```mermaid
flowchart TD
    Q(["New graph question"]) --> H{"2 or 3 fixed hops<br/><small>on shared keys?</small>"}
    H -- yes --> SQL["SQL in BigQuery<br/><small>self joins</small>"]:::muted
    H -- no --> O{"One algorithm,<br/><small>graph fits a notebook?</small>"}
    O -- yes --> NX["NetworkX<br/><small>in a notebook</small>"]:::muted
    O -- no --> P{"Only patterns<br/><small>over BigQuery tables?</small>"}
    P -- yes --> BG["BigQuery Graph<br/><small>GQL, no copy</small>"]:::muted
    P -- no --> GDS["GDS<br/><small>chained algorithms, graph in Neo4j</small>"]:::accent
```

GDS is the answer when algorithms chain, the graph already lives in Neo4j, or investigators need visual exploration on the same data. Kestrel qualifies on all three; a bank needing only nightly components may not.

## Traps

| Looks right | Why it is not | Do this instead |
|---|---|---|
| GDS on the production cluster | Projections compete with transactions for heap and CPU | Dedicated secondary or AGA session |
| Project everything | Memory follows projection and algorithm, not the store | Estimate; project only what the question needs |
| Cypher projection as normal Cypher | Absent nodes vanish, one property set for all, first row fixes labels | Shape rows in `MATCH`; `OPTIONAL MATCH` for isolated nodes |
| Default TTL, guessed memory | Fixed memory runs out; idle sessions bill until TTL | `sessions.estimate`, short TTL, `delete` in `finally` |
| Strings into a session | Only numeric node properties are projected | Keep text in BigQuery, join by key |
| Algorithms in Virtual Graph | It translates queries to SQL; no GDS | Compute in AGA, query in Virtual Graph |
| `gds-bigquery` in production | Experimental, Early Access | pandas and a standalone session |
| ML pipelines as stable | Classification and link prediction beta, regression alpha | FastRP out, model in Vertex AI |
| Press release figures as results | No methodology, no independent study | Measure lift against current rules |
| Forgetting `gds.graph.drop` | The projection holds heap until dropped | Drop in the same job; check `gds.graph.list` |

## Decisions

| Decision | Option | When |
|---|---|---|
| GDS or not | SQL, NetworkX, BigQuery Graph | Fixed hops, one algorithm on a small graph, patterns over warehouse tables |
| | GDS | Chained algorithms, graph in Neo4j, investigators on the same data |
| Where to run | Plugin in the database | Exploration, nothing time critical next to it |
| | Dedicated secondary | Self managed, recurring jobs on cluster data |
| | AGA session | Batch jobs, data outside Neo4j, isolation, pay per minute |
| Algorithm | By question | WCC then Node Similarity to resolve entities; weighted PageRank or degree for concentration; Leiden to split large components; FastRP for model features |
| Where the result lands | Property in the graph (`write`) | Investigators in Explore, queries that filter by it |
| | Table in BigQuery | Models, reports, joins with the bank's data |

## Going Deeper

On this blog: the engine in [the GDS execution model](/blog/graph-analytics-gds-execution-model), algorithm choice in [Centrality and Communities](/blog/centrality-communities-in-practice), [Node Embeddings](/blog/node-embeddings-fastrp-node2vec-graphsage), [Graph Fraud Detection](/blog/graph-fraud-detection-rings-synthetic-identity), [PageRank and Eigenvectors](/blog/pagerank-eigenvectors), and the series from [Thinking in Graphs](/blog/neo4j-thinking-in-graphs) to [How Neo4j Scales](/blog/neo4j-scaling-and-limits).

**Books:**
- Needham, M., & Hodler, A. E. (2019). *Graph Algorithms: Practical Examples in Apache Spark and Neo4j.* O'Reilly.
  - The families of idea 4, worked; the procedure names predate GDS, the reasoning does not.

**Online Resources:**
- [Running algorithms](https://neo4j.com/docs/graph-data-science/current/common-usage/running-algos/): the execution modes and what each returns.
- [Cypher projection](https://neo4j.com/docs/graph-data-science/current/management-ops/graph-creation/graph-project-cypher-projection/): the aggregation function and its limits.
- [Memory estimation](https://neo4j.com/docs/graph-data-science/current/common-usage/memory-estimation/): `.estimate` and fictitious graphs.
- [Aura Graph Analytics](https://neo4j.com/docs/aura/graph-analytics/): sessions, limits per plan and billing.
- [GDS sessions in the Python client](https://neo4j.com/docs/graph-data-science-client/current/graph-analytics-serverless/): attached and standalone sessions, estimates, deletion.

**Academic Papers:**
- Chen, H., Sultan, S. F., Tian, Y., Chen, M., & Skiena, S. (2019). ["Fast and Accurate Network Embeddings via Very Sparse Random Projection."](https://arxiv.org/abs/1908.11512) *CIKM 2019*.
  - FastRP, the embedding of idea 4 and the only production quality one in GDS.
- Traag, V. A., Waltman, L., & van Eck, N. J. (2019). ["From Louvain to Leiden: guaranteeing well-connected communities."](https://arxiv.org/abs/1810.08473) *Scientific Reports*, 9, 5233.
  - Why Louvain can return disconnected communities and how Leiden fixes it.

**Questions to Explore:**
- If an AGA session costs cents and the plugin costs nothing but risk, at what job frequency does a dedicated secondary pay for its license?
- A FastRP vector encodes neighbourhood. How do you prove to a model risk reviewer that it does not leak the label through a neighbour already flagged?
