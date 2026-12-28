---
title: "GraphRAG and Agents on Neo4j: What Works, What Is Announced"
date: "2026-11-29"
dayOrder: 9
excerpt: "Part 9 of Neo4j in the Enterprise. Retrieval over a graph is a Cypher clause plus a traversal, and an agent reaches the graph through one of three doors. This post runs the pattern on Kestrel Bank, separates what is GA from what is Labs or announced, and shows where the security boundary really is."
tags: ["Neo4j", "GraphRAG", "RAG", "Agents", "MCP", "Vector Databases", "Knowledge Graphs", "GCP", "Google ADK", "Enterprise AI", "Banking"]
headerImage: "/blog/headers/hedge-maze-header.jpg"
---

# GraphRAG and Agents on Neo4j: What Works, What Is Announced

Kestrel Bank's advisors ask an assistant which account a customer needs before opening a term deposit, and the fraud team wants an agent that can tell who shares a device with a flagged customer. The first lives in a procedure document, the second in the graph, and what vendors sell for both mixes GA products, Labs projects and announcements. After [the semantic layer](/blog/neo4j-semantic-layer-ontologies) gave the graph its meaning, this post leaves you able to decide three things: which retriever serves which kind of question; which door an agent uses to reach the graph (Aura Agent, the official MCP server, or your own tools); and how to secure that access and measure whether the graph is helping at all.

## The map

Agents sit on top, three doors lead into retrieval, retrieval reads two graphs joined by one relationship, and underneath everything is the role the connection runs as.

```mermaid
block-beta
    columns 3
    a["Agent<br/><small>Gemini Enterprise, ADK, CLI</small>"]:3
    b["Aura Agent"]:1 c["MCP server"]:1 d["Own tools"]:1
    e["Retrievers<br/><small>VectorCypher, templates, Text2Cypher</small>"]:3
    f["Lexical graph<br/><small>Document, Chunk</small>"]:1 g["MENTIONS"]:1 h["Domain graph<br/><small>Account, Product</small>"]:1
    i["Database role<br/><small>what any door can see</small>"]:3
    class i accent
```

Whatever door you pick, the agent sees what its database role sees.

## 1. Two retriever families and an agent that chooses

**Retrievers come in two families, search by meaning and then traverse, or translate the question into a query; a third piece lets an LLM pick between them.**

Neo4j's Python package `neo4j-graphrag` (1.24.0 on PyPI, uploaded 10 November 2026) ships `VectorRetriever`, `VectorCypherRetriever`, `HybridRetriever`, `HybridCypherRetriever`, `Text2CypherRetriever` and `ToolsRetriever`. The `*Cypher` retrievers find nodes by similarity and then run a Cypher fragment from each hit. `Text2CypherRetriever` asks an LLM to write the whole query. `ToolsRetriever` gives an LLM a list of retrievers as tools and lets it call one, several or none.

Follow the questions down to the accented leaf, this post's pattern:

```mermaid
flowchart TD
    Q(["question"]) --> K{"known shape?"}
    K -- yes --> T["Cypher template<br/><small>parameters only</small>"]
    K -- no --> X{"answer in text?"}
    X -- yes --> N{"needs the entities<br/>around it?"}
    N -- no --> V["VectorRetriever<br/><small>or Hybrid for exact terms</small>"]
    N -- yes --> VC["VectorCypherRetriever<br/><small>search, then traverse</small>"]:::accent
    X -- no --> TC["Text2CypherRetriever<br/><small>last resort, reviewed</small>"]
```

Two constraints shape the tree: the user guide says filters work on every retriever except the hybrid ones, so a hybrid retriever cannot carry a permission filter; and Text2Cypher is the only leaf where the model writes the query (idea 6).

The package's example for letting a model choose, adapted to Kestrel:

```python
# neo4j-graphrag 1.24.0, from the user guide. Not run on the course server.
from neo4j_graphrag.retrievers import VectorCypherRetriever, ToolsRetriever

retrieval_query = """
MATCH (node)-[:PART_OF]->(d:Document)
OPTIONAL MATCH (node)-[:MENTIONS]->(p:Product)
RETURN node.text AS text, d.title AS document, score, collect(p.name) AS products
"""
chunks = VectorCypherRetriever(driver, index_name="chunk_embedding",
                               retrieval_query=retrieval_query, embedder=embedder)
tool = chunks.convert_to_tool(name="procedures",
                              description="Bank procedures and the products they mention")
router = ToolsRetriever(driver=driver, llm=llm, tools=[tool, devices_tool])
```

In `retrieval_query` the package binds `node` (the hit) and `score`; idea 3 runs the same in plain Cypher.

## 2. The lexical graph and the domain graph

**A GraphRAG graph is two graphs: the lexical one holds the text as documents and chunks, the domain one holds the entities, and the relationship between them is what lets an answer cite its evidence.**

`SimpleKGPipeline` in `neo4j-graphrag` writes `Document` and `Chunk` nodes, `NEXT_CHUNK` between consecutive chunks, a relationship from each chunk to its document, and links from extracted entities back to their chunk. Kestrel Bank has the same shape in miniature: six documents, fourteen chunks, and `MENTIONS` from a chunk to the products it talks about. Follow the accented relationship; it is the bridge:

```mermaid
flowchart TD
    subgraph LEX["Lexical graph"]
        direction LR
        D["Document<br/><small>Term deposit procedure</small>"]
        C1["Chunk D01-1<br/><small>embedding</small>"]
        C2["Chunk D01-2"]
        D ~~~ C1
        C1 -- NEXT_CHUNK --> C2
        C1 -- PART_OF --> D
    end
    M["MENTIONS<br/><small>chunk to product</small>"]:::accent
    subgraph DOM["Domain graph"]
        direction LR
        P["Product<br/><small>Term Deposit</small>"]
        A["Account"]
        CU["Customer"]
        A -- OF_PRODUCT --> P
        CU -- HOLDS --> A
    end
    LEX --> M --> DOM
```

The lexical side answers "where does it say so", the domain side "who does it affect". Without the bridge you have a vector store next to a graph. With it, a paragraph leads to the accounts it governs, and an entity leads back to the sentence it came from, which is how you audit an extraction.

## 3. Vector search is a Cypher clause

**In Cypher 25, vector search is the `SEARCH` clause, and its `WHERE` filters inside the index, so a permission or tenant filter still returns real neighbours instead of a shrunken list.**

`SEARCH` arrived in 2026.01. Neo4j's filtering blog marks in-index filters as preview in 2026.01 and GA in 2026.02; `IN` inside the filter came in 2026.06. The case has a vector index, `chunk_embedding`, 16 dimensions, cosine.

The case's vectors are a hash of words, not a semantic model: they exercise the index and the syntax and say nothing about retrieval quality. The "question" below is that hash applied to *which account must a customer hold to open a term deposit*, passed as `$question`.

```cypher
MATCH (c:Chunk)
SEARCH c IN (VECTOR INDEX chunk_embedding FOR $question LIMIT 3) SCORE AS score
RETURN c.chunkId, round(score, 3) AS score;
// D01-1 0.694, D06-1 0.685, D03-3 0.658
```

Now the VectorCypher pattern in pure Cypher: search, then traverse from each hit to its document and through `MENTIONS` to the products, counting the accounts that hold them.

```cypher
MATCH (c:Chunk)
SEARCH c IN (VECTOR INDEX chunk_embedding FOR $question LIMIT 3) SCORE AS score
MATCH (c)-[:PART_OF]->(d:Document)
OPTIONAL MATCH (c)-[:MENTIONS]->(p:Product)
WITH c, d, score, p, COUNT { (p)<-[:OF_PRODUCT]-(:Account) } AS accounts
RETURN c.chunkId AS chunk, d.title AS document, round(score, 3) AS score,
       collect(p.name + ": " + accounts) AS products
ORDER BY score DESC;
```

```text
chunk    document                          score  products
"D01-1"  "Term deposit opening procedure"  0.694  ["Checking Account: 550", "Term Deposit: 121", "Savings Account: 458"]
"D06-1"  "Mortgage product sheet"          0.685  ["Mortgage: 484"]
"D03-3"  "Know your customer policy"       0.658  []
```

The first row is the answer with its evidence: the procedure requiring a savings or checking account, and how many accounts hold each product. Rows two and three are the hash being a toy; a real model would rank differently, and the traversal would not change.

Where the filter goes is the decision. Look at the accented path:

```mermaid
flowchart TD
    Q(["query vector, k = 3"]) --> I["SEARCH ... WHERE<br/><small>filter inside the index</small>"]:::accent
    Q --> S["SEARCH, no filter<br/><small>top 3 of everything</small>"]
    I --> R1(["3 rows that pass"])
    S --> F["WHERE after<br/><small>drops what fails</small>"]
    F --> R2(["fewer than 3"])
```

Both halves ran on the course server. Filter afterwards, keeping only first chunks:

```cypher
MATCH (c:Chunk)
SEARCH c IN (VECTOR INDEX chunk_embedding FOR $question LIMIT 3) SCORE AS score
WITH c, score WHERE c.seq = 1
RETURN c.chunkId, round(score, 3) AS score;
// D01-1 0.694, D06-1 0.685   (two rows, not three)
```

Filter inside, on the same index:

```cypher
MATCH (c:Chunk)
SEARCH c IN (VECTOR INDEX chunk_embedding FOR $question WHERE c.seq = 1 LIMIT 3) SCORE AS score
RETURN c.chunkId, round(score, 3) AS score;
// 22ND3: ... The property `seq` is not an additional property for vector search
// with filters on the vector index `chunk_embedding`.
```

The error is the lesson: filterable properties are declared when the index is created, so the filters an agent needs (classification, tenant) are an index design decision:

```cypher
// Manual syntax, adapted. Not run: it would change the case's schema.
CREATE VECTOR INDEX chunk_embedding_filtered IF NOT EXISTS
FOR (c:Chunk) ON c.embedding
WITH [c.seq, c.classification]
OPTIONS { indexConfig: { `vector.dimensions`: 16, `vector.similarity_function`: 'cosine' } };
```

The inner `WHERE` takes predicates on declared properties joined by `AND`: no `OR`, no `<>`, no string operators. When few vectors match, the manual warns, an approximate search can still return fewer than k; ask for more inside `SEARCH` and cut in `RETURN`.

**On GCP.** Embeddings come from Vertex AI; Aura Agent itself uses Vertex models such as `gemini-embedding-001`. Community cannot store the `VECTOR` type, so the case keeps float lists.

## 4. Building the graph with LLMs

**`SimpleKGPipeline` turns documents into a lexical and a domain graph; its schema mode decides how noisy the result is, and its entity resolution is exact matching, a starting point and not a solution for a bank.**

The minimal call, from the knowledge graph builder guide (not run here):

```python
# neo4j-graphrag 1.24.0, from the KG builder guide. Not run on the course server.
kg_builder = SimpleKGPipeline(
    llm=llm, driver=driver, embedder=embedder, from_file=True,
    schema={"node_types": ["Product", "Requirement"],
            "relationship_types": ["REQUIRES"],
            "patterns": [("Product", "REQUIRES", "Requirement")]},
)
await kg_builder.run_async(file_path="term_deposit_procedure.pdf")
```

Without a `schema`, the mode is `EXTRACTED`: the LLM proposes a schema once from the text and applies it everywhere. `FREE` skips schema extraction entirely. In production, pass explicit patterns: GraphAcademy's builder course shows the first free extraction is noisy, and patterns are where the previous post's ontology becomes a contract.

Entity resolution runs by default after each run and merges nodes with the same label and the same `name`. Kestrel shows the danger: 422 pairs of customers share a name and no phone or email. Exact matching merges different people and misses `María` against `Maria`. Serious resolution belongs in the curation pipeline from [the ingestion post](/blog/neo4j-ingestion-and-curation-gcp), and the full extraction pipeline with a SHACL gate is in [Populating a Knowledge Graph with LLMs](/blog/populating-knowledge-graph-llms-banking).

## 5. Three doors for agents

**An agent reaches Neo4j through Aura Agent, through the official MCP server, or through your own tools; they differ in who writes the query, where it runs and whose credentials it carries.**

```mermaid
architecture-beta
    group gcp(cloud)[Kestrel GCP project]
    group neo(cloud)[Neo4j Aura]

    service agent(server)[Bank agent] in gcp
    service mcp(server)[MCP server] in gcp
    service gw(server)[Tool gateway] in gcp
    service aa(internet)[Aura Agent] in neo
    service db(database)[Aura instance] in neo

    agent:R --> L:mcp
    agent:B --> T:gw
    agent:T --> L:aa
    mcp:R --> L:db
    gw:R --> B:db
    aa:B --> T:db
```

**Aura Agent** is GA (announced in February 2026, billed since March). Its three tool types are Cypher Template (a parameterized query), Similarity Search (vector search, optionally followed by a traversal) and Text2Cypher, all read only, published as REST or as an MCP server with OAuth. The docs add what a bank reads first: every agent runs in `europe-west1` (Belgium) with no region choice; it is offered on Free, Professional and Business Critical, not on Virtual Dedicated Cloud; there is no conversation history; and the MCP token endpoint allows 15 requests per hour per `client_id`. Pricing is US$0.35 per agent hour for external agents (public REST or MCP endpoints); internal agents are free.

**The official MCP server**, `github.com/neo4j/mcp`, is at v2.1.2 (23 November 2026). Version 2.0.0, on 28 October, broke compatibility: the HTTP endpoint became `/db/{databaseName}/mcp`, the Neo4j URI travels per request in `X-Neo4j-MCP-URI`, and `NEO4J_MCP_HTTP_ALLOWED_URIS` is mandatory. Its tools are `get-schema`, `read-cypher`, `write-cypher` (removed with `NEO4J_MCP_READ_ONLY=true`) and `list-gds-procedures`, and it needs APOC. In HTTP mode it stores no credentials, which [the governance post](/blog/neo4j-graph-governance) already followed through to the silent read. Do not confuse it with MCP for Aura (hosted by Neo4j, browser OAuth) or the Labs servers in `neo4j-contrib/mcp-neo4j` (no SLA).

**Your own tools** are Cypher templates behind a gateway you run, exposed over MCP or as framework functions: the only door where the bank writes every query. Run on the course server as a read transaction:

```cypher
// Tool: shared_devices(customerId). The agent fills parameters, never query text.
MATCH (c:Customer {customerId: $customerId})-[:USES]->(d:Device)<-[:USES]-(other:Customer)
WITH d, other ORDER BY other.customerId
RETURN d.deviceId AS device, count(other) AS others,
       collect(other.customerId)[..$maxRows] AS sharedWith;
// $customerId = 'C00101', $maxRows = 25:  DEV00000001  2  ["C00103", "C00105"]
// $customerId = "C00101'}) MATCH (x) DETACH DELETE x //":  no rows, 77,002 nodes still there
```

The injected string is just a customer id nobody has. The cap on `$maxRows` is the gateway's, not the model's.

**On GCP.** Google confirms two integrations on its own pages: the Neo4j Agent in the Gemini Enterprise Agent Gallery (Google Cloud blog, 22 April 2026) and the Neo4j extension for Gemini CLI, with four MCP servers (18 February 2026). ADK and Vertex AI Agent Engine appear only in Neo4j's material, without a GA or preview label. Neo4j's pattern is two Cloud Run services, the MCP server in HTTP mode with credentials in Secret Manager and an ADK agent served over A2A, registered in Gemini Enterprise through its Agent Card.

## 6. The database role is the boundary

**What an agent can do is decided by the database role its connection runs as; the read only flag, the prompt and generated Cypher are layers on top, not the boundary.**

Follow a template call: in step 3 the gateway, not the model, decides which role runs it.

```mermaid
sequenceDiagram
    autonumber
    participant A as Agent
    participant G as Tool gateway
    participant N as Neo4j
    A->>G: shared_devices(C00101)
    G->>G: check tool, cap maxRows
    G->>N: template as role kestrel_agent
    N-->>G: rows the role can see
    G-->>A: rows and the role name
```

`read-cypher` decides "read only" by running `EXPLAIN` and trusting Neo4j's query type, and the README warns that custom procedures or functions misclassified as read only can bypass the check. Text2Cypher lets the model write any read the role allows, and Aura Agent's docs say it can give inconsistent results. Keep it for exploration behind a person; answer production questions with templates.

The role underneath is the part that holds: a user per agent, read only, granted only the subgraph the agent's job needs, with privileges by label and property from [the governance post](/blog/neo4j-graph-governance) (Enterprise or Aura Business Critical and VDC). Step 4 carries that post's silent read: hidden nodes are missing, not errors. So step 5 returns the role name with the rows, and the agent can say "no PEP visible to kestrel_agent" instead of "no PEP".

## 7. Agent memory in a graph

**Agent memory has three kinds, short term, long term and reasoning, and all three fit in a graph; the hard part is deciding what an agent may make permanent.**

Short term is the conversation as a chain of messages, long term the entities and facts learned, reasoning the decision traces and tool calls an auditor asks for. Neo4j's `neo4j-agent-memory` implements the three and integrates with ADK through `Neo4jMemoryService`; it is Labs, Beta (Python 0.8.0, TypeScript 0.6.0). Graphiti, from Zep, adds the bitemporal piece. A fact moves through states, and the last one is not deletion:

```mermaid
stateDiagram-v2
    [*] --> Proposed: agent extracts a fact
    Proposed --> Valid: passes review
    Proposed --> Rejected: contradicts the source
    Valid --> Invalidated: newer fact arrives
    Invalidated --> [*]: kept with its validity window
    Rejected --> [*]
```

Invalidated facts stay with the time they stopped being true, so the agent can say what it believed and when. Neo4j's framing is that the semantic layer is authored by people and memory is earned by agents, and an automatic check catches contradictions and duplicates, not falsehoods. For a bank, facts about customers go through the Proposed state with a person in the loop. The concepts and Graphiti in depth are in [Graph Memory](/blog/graph-memory-temporal-agents-graphiti-cognee).

## 8. GraphRAG does not win by default

**Independent evaluations find GraphRAG and plain RAG complementary, with the graph winning on multi-hop and summary questions and often losing on simple facts; you find out which your questions are by measuring.**

Han et al. (arXiv 2502.11371) evaluate both under one protocol, find distinct strengths per task, and gain consistently by selecting or combining them. Xiang et al. (arXiv 2506.05690, GraphRAG-Bench) find basic RAG comparable or better on simple fact retrieval, and GraphRAG ahead on complex reasoning, contextual summarization and multi-hop questions. Neo4j's 2024 GraphRAG manifesto argues for the graph more strongly, citing mostly parties tied to Neo4j.

Two modes explain the split:

```mermaid
flowchart TD
    Q(["question"]) --> L{"about one entity<br/>or the whole corpus?"}
    L -- one entity --> LS["Local search<br/><small>open its neighbourhood</small>"]:::accent
    L -- whole corpus --> GS["Global search<br/><small>community summaries</small>"]
    GS --> IX["Indexing cost<br/><small>LLM over every chunk</small>"]:::muted
```

Microsoft GraphRAG clusters extracted entities with Leiden, summarizes communities bottom up and answers corpus-wide questions from the summaries; local search opens an entity's neighbourhood. Ideas 1 to 6 are all local. Global search pays its indexing cost only if people really ask "what do all our complaints say about card fees".

The method: write the questions your users ask, with expected answers and evidence chunks, tag each as fact, multi-hop or summary, and run plain vector retrieval as the baseline before adding the graph. Aura Agent ships an evaluation module with datasets of up to 50 questions and metrics for accuracy, relevance, grounding, tool trajectory and latency. Treat vendor numbers as illustrations: the text-to-SQL demo that Neo4j publishes for its semantic layer rests on three questions, one dataset and ten runs each.

## Traps

| Looks right | Why it is not | Do this instead |
|---|---|---|
| "GraphRAG always wins" | Independent studies find plain RAG equal or better on simple facts | Baseline with vector retrieval; add the graph where multi-hop questions fail |
| Free schema in extraction | The first free extraction is noisy and invents types | Explicit node types, relationship types and patterns |
| Entity resolution by exact name | Kestrel has 422 same-name pairs that are different people | Resolution in the curation pipeline, on shared identifiers |
| Filter permissions after the vector search | Returns fewer than k, sometimes zero | Declare the property in the index; filter inside `SEARCH` |
| `read-cypher` as the security boundary | Misclassified procedures bypass the check | A read only database role per agent, on its subgraph |
| Text2Cypher in production without a net | The model writes any read the role allows; results vary | Cypher templates for known questions; Text2Cypher behind a person |
| Exposing Labs or Graphiti MCP servers | No SLA; Graphiti's server is a reference without authentication | Your own gateway, or the official server behind your identity layer |
| Aura Agent without checking the region | Agents run in `europe-west1`, no choice, not on VDC | Confirm residency first; templates on your own gateway otherwise |
| Memory that consolidates on its own | Automatic checks catch contradictions, not falsehoods | Proposed state and human review for customer facts |
| Vendor benchmarks as evidence | Few questions, one dataset, the vendor's own | Your own question set, versioned with the graph |

## Decisions

| Decision | Option | When |
|---|---|---|
| Retriever per question | Cypher template | Known shapes with parameters: most operational questions |
| | `VectorCypherRetriever` | The answer is in text and needs the entities around it |
| | Vector or hybrid only | Pure semantic lookup; hybrid for codes and exact terms, without filters |
| | Text2Cypher | Exploration by analysts, reviewed |
| Door for agents | Aura Agent | Graph on Aura, Belgium acceptable, not VDC, read only is enough |
| | Official MCP server | General agents and developer tools, with per-request credentials |
| | Own tools behind a gateway | Regulated data, fine-grained control, residency in your project |
| Where permissions live | Database role per agent | Always, as the boundary |
| | Index filters in `SEARCH` | Classification or tenant on the lexical graph |
| How to evaluate | Own question set with baseline | Before and after every retrieval change |
| | Aura Agent evaluation | Agents built in Aura, up to 50 questions |

## Going Deeper

On this blog: the series so far ([1](/blog/neo4j-thinking-in-graphs), [2](/blog/neo4j-modeling-for-production), [3](/blog/neo4j-ingestion-and-curation-gcp), [4](/blog/neo4j-deployment-on-gcp), [5](/blog/neo4j-graph-governance), [6](/blog/neo4j-scaling-and-limits), [7](/blog/neo4j-graph-analytics-gds), [8](/blog/neo4j-semantic-layer-ontologies)); retrieval patterns in [Advanced RAG](/blog/rag-advanced-patterns) and [Ontology-Grounded RAG](/blog/ontology-grounded-rag-chunks-in-nodes); tools in [From Ontology to Agent Toolbox](/blog/ontology-to-agent-toolbox); serving in [The Graph Layer in Production](/blog/graph-layer-in-production-mcp-build-vs-buy) and [the enterprise graph MCP architecture](/blog/enterprise-graph-mcp-architecture-gcp) (on Spanner Graph, not Neo4j).

**Online Resources:**
- [SEARCH clause](https://neo4j.com/docs/cypher-manual/25/clauses/search): syntax, filter restrictions and the fewer-than-k warning.
- [neo4j-graphrag retrievers](https://neo4j.com/docs/neo4j-graphrag-python/current/user_guide_rag.html): every retriever, `ToolsRetriever` and `GraphRAG`.
- [neo4j-graphrag KG builder](https://neo4j.com/docs/neo4j-graphrag-python/current/user_guide_kg_builder.html): `SimpleKGPipeline`, schema modes and entity resolution.
- [Aura Agent](https://neo4j.com/docs/aura/aura-agent/): tools, limits, region and evaluation.
- [Partner-built agents in Gemini Enterprise](https://cloud.google.com/blog/products/ai-machine-learning/partner-built-agents-available-in-gemini-enterprise): Google's page listing the Neo4j Agent.

**Academic Papers:**
- Han, H., Ma, L., Wang, Y., Shomer, H., Lei, Y., Qi, Z., et al. (2025). ["RAG vs. GraphRAG: A Systematic Evaluation and Key Insights."](https://arxiv.org/abs/2502.11371) *arXiv*.
  - One protocol for both approaches; the case for selecting or combining them per question.
- Xiang, Z., Wu, C., Zhang, Q., Chen, S., Hong, Z., Huang, X., & Su, J. (2025). ["When to use Graphs in RAG: A Comprehensive Analysis for Graph Retrieval-Augmented Generation."](https://arxiv.org/abs/2506.05690) *arXiv*.
  - GraphRAG-Bench: which task types the graph helps and which it hurts.

**Questions to Explore:**
- If every answer depends on the role the agent ran as, should the answer carry the role and the list of tools it called, the way a report carries its data date?
- When does a template library grow large enough that a router model choosing among templates is riskier than one reviewed Text2Cypher path?
- What would a bank's question set look like that separates "the graph helped" from "a better embedding model would have helped"?
