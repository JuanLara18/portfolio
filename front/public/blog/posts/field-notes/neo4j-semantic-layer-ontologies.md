---
title: "Meaning on Top of the Graph: Semantic Layers, Ontologies, and Where Each One Lives"
date: "2026-11-29"
dayOrder: 8
excerpt: "Part 8 of Neo4j in the Enterprise. Analytics says the semantic layer is in Looker, governance says it is the catalog, the AI team says it is the graph. All three are right about different things. This post draws the stack in six layers, puts ontologies, schemas and GraphRAG each in its place, and says who owns what."
tags: ["Neo4j", "Ontologies", "Knowledge Graphs", "Semantic Web", "Metadata", "Data Governance", "GCP", "Knowledge Engineering", "Enterprise AI", "Banking"]
headerImage: "/blog/headers/specimen-drawer-labels-header.jpg"
---

# Meaning on Top of the Graph: Semantic Layers, Ontologies, and Where Each One Lives

Kestrel Bank holds an architecture review about its AI assistant, and the word "semantic" derails it in ten minutes. Analytics says the semantic layer already exists: it is the Looker model. Data governance says it is the glossary in Knowledge Catalog. The AI team says it is the graph, and that GraphRAG will sit on top of it. Then someone asks where the ontology goes, and nobody answers. All three are right about different things. This post is the map that meeting needed, and it leaves you able to decide three things: which of the two things called "semantic layer" you actually need; where each piece lives (glossary, metrics, ontology, schema, graph, memory) and who owns it; and how much ontology is worth building, and in which format.

## The map

Two meanings, three homes, then the stack that holds everything. Three ideas zoom into the stack; the last two say how far to go.

```mermaid
flowchart TD
    W["Two meanings<br/><small>metrics or knowledge</small>"] --> H["Three homes<br/><small>BI layer, catalog, ontology</small>"]
    H --> S["The stack<br/><small>six layers, six owners</small>"]:::accent
    S --> O["Inside layer 3<br/><small>ontology, schema, graph type</small>"]
    S --> P["Pointers<br/><small>find first, then fetch</small>"]
    S --> A["Authored and earned<br/><small>who writes what</small>"]
    O & P & A --> M["How much ontology<br/><small>and what is only announced</small>"]
```

The stack is the accent: every other section is about one of its layers.

## 1. "Semantic layer" means two different things

**A BI semantic layer says how a number is computed; a knowledge layer says what a thing is, what it relates to and which rules apply.**

The first meaning is the analytics one: LookML, dbt's semantic models and Power BI datasets turn columns into governed metrics, so "active customers" gives the same number in every dashboard ([LookML](/blog/lookml-semantic-layer-data-modeling) covers it). A metric in Kestrel's Looker project:

```lookml
measure: active_customers {
  type: count_distinct
  sql: ${customer_id} ;;
  filters: [account_status: "active"]
}
```

That is everything the metric knows. Neo4j's position, in its post on the enterprise knowledge layer, is that a metric is an atom: it carries no relationships between entities and no business rules. It cannot say that an active customer who is a politically exposed person needs enhanced due diligence, or that a payroll account is a kind of deposit.

The second meaning is what Neo4j calls the knowledge layer: an ontology (concepts, relationships, rules), the grounding data that instantiates it, and memory with decision traces.

| | BI semantic layer | Knowledge layer |
|---|---|---|
| Answers | How is this number computed? | What is this, and how does it relate? |
| Unit | Metric, dimension | Concept, relationship, rule |
| Lives in | LookML, dbt, Power BI | Ontology, graph, memory |
| Consumer | Dashboards, SQL agents | Agents that traverse and reason |

This split is a vendor's framing, and analysts such as Forrester note the two terms are used almost interchangeably. The usage is blurred; the difference in content is not. Ask which question the thing answers.

## 2. Three questions, three homes

**"How is X computed", "where is X and who governs it" and "what is X" are three questions, and each has its own system.**

| Question | Home | What it holds | Owner |
|---|---|---|---|
| How is X computed? | BI semantic layer (LookML, dbt) | Formulas, filters, grain | Analytics |
| Where is X, and who governs it? | Catalog (Knowledge Catalog) | Glossary terms, stewards, lineage, which tables hold X | Data governance |
| What is X, and how does it relate? | Ontology | Concepts, relationships, constraints, rules | Business domains |

Take "active customer" at Kestrel. The formula lives in Looker. The business term, its steward and the BigQuery columns it is attached to live in the catalog. The concept, its link to `Customer`, `Account` and `Product`, and the rule about PEPs live in the ontology. Each home owns one aspect, and the other two point at it by identifier instead of copying the text. Typed into three places, a definition drifts three ways and nobody owns the difference.

Neo4j draws the same line from its side: its knowledge layer is neither a catalog (the catalog is definitional, the knowledge layer is meant to be executed against) nor a metrics layer. [Knowledge Catalog vs Ontologies](/blog/knowledge-catalog-vs-ontologies) argues that boundary in detail.

**On GCP.** Dataplex Universal Catalog was renamed Knowledge Catalog in April 2026. The APIs, the CLI and the IAM roles keep the `dataplex` prefix, so scripts and permissions do not change.

## 3. The stack in six layers, each with an owner

**Every piece in the debate fits in one of six layers, and each layer has a different owner; GraphRAG is a way of reading, not a place where knowledge is stored.**

Each layer depends on the ones below it. The two accented layers are the ones people most often misplace.

```mermaid
block-beta
    columns 2
    l6["6 Agents<br/><small>plan and act; AI product teams</small>"]:2
    l5["5 Retrieval<br/><small>GraphRAG lives here; data and AI engineering</small>"]:2
    l4["4 Knowledge graph<br/><small>domain, lexical, memory; graph platform</small>"]:2
    l3["3 Ontology and schema<br/><small>meaning; business domains</small>"]:2
    l2a["2 Catalog<br/><small>glossary, lineage; governance</small>"] l2b["2 BI semantic layer<br/><small>metrics; analytics</small>"]
    l1["1 Sources<br/><small>BigQuery, GCS, AlloyDB, documents</small>"]:2
    class l3,l5 accent
```

1. **Sources** hold the truth ([thesis one](/blog/neo4j-thinking-in-graphs)), owned by the data products.
2. **Catalog and BI semantic layer** sit side by side: two questions about the same sources.
3. **Ontology and schema**: business domains own the meaning, the graph platform owns format and versioning. Section 4 opens it.
4. **Knowledge graph**: Neo4j with three kinds of content, the domain graph, the lexical graph (`Document`, `Chunk`) and agent memory, under the access control of [the governance post](/blog/neo4j-graph-governance).
5. **Retrieval**: `neo4j-graphrag` retrievers, `SEARCH` with filters, Cypher templates, MCP servers. GraphRAG lives here, and only here.
6. **Agents** plan and act; they do not hold meaning.

The common mistake is to treat GraphRAG as a store you build and own. It is a read pattern over layer 4: find text by meaning, then walk from it into the domain graph. Kestrel's case has the bridge that makes this possible, `MENTIONS` from chunks to products. Which documents should a relationship manager read for the products customer `C00101` holds?

```cypher
MATCH (c:Customer {customerId: 'C00101'})-[:HOLDS]->(:Account)-[:OF_PRODUCT]->(p:Product)
MATCH (p)<-[:MENTIONS]-(ch:Chunk)-[:PART_OF]->(d:Document)
RETURN p.name AS product, d.title AS document, collect(ch.chunkId) AS chunks
ORDER BY product;
```

```text
product            document                          chunks
"Credit Card"      "Credit card product sheet"       ["D05-1", "D05-2"]
"Savings Account"  "Term deposit opening procedure"  ["D01-1"]
```

The third product the customer holds, an investment fund, is in no document, and the query says so by omission. The domain graph supplies the reasoning (who holds what), the lexical graph the evidence (which chunk to cite). A retriever in layer 5 is this query with a vector search at the front; the agents post in this series builds it.

**On GCP.** BigQuery, Cloud Storage and AlloyDB in layer 1; Knowledge Catalog and Looker in layer 2; a repository and CI for layer 3; Neo4j on Aura or GKE ([the deployment post](/blog/neo4j-deployment-on-gcp)) in layer 4; Cloud Run and Vertex AI in layer 5; Gemini Enterprise, ADK or Aura Agent in layer 6.

## 4. Ontology, schema, graph type

**The ontology is the meaning, the schema is the shape the database stores, and the graph type is the part of the shape the database enforces; each step keeps less than the one before.**

Follow the narrowing down to the accent: what the database actually checks.

```mermaid
flowchart TD
    O["Ontology<br/><small>concepts, relationships, rules</small>"] -- "projected to" --> S["Schema<br/><small>labels, types, properties</small>"]
    S -- "declared as" --> G["Graph type and constraints<br/><small>what the database enforces</small>"]:::accent
    G -- "checks" --> D["Data<br/><small>customers, accounts, transfers</small>"]
    O -.-> R["Rules it cannot check<br/><small>loaders, tests, SHACL</small>"]:::muted
    R -.-> D
```

The ontology says that every account has exactly one product, that a loan is a credit product, that a PEP's accounts need enhanced review. The schema turns that into `Account`, `OF_PRODUCT`, `Product`, and a `pep` property. The graph type, from [the modeling post](/blog/neo4j-modeling-for-production), enforces keys, types, required properties and relationship endpoints, and only on Enterprise or Aura (GA in 2026.06, Cypher 25). Everything else, cardinalities and business rules in particular, is checked outside the database or not at all. Neo4j stores what you write; it infers nothing from an axiom.

On Community, the enforced part is the list of constraints, and it can be read like any other data. Which labels in Kestrel's graph carry no constraint at all?

```cypher
SHOW CONSTRAINTS YIELD labelsOrTypes
WITH collect(labelsOrTypes[0]) AS constrained
CALL db.labels() YIELD label
WITH label, constrained WHERE NOT label IN constrained
RETURN collect(label) AS unconstrained;
```

```text
unconstrained
["Person", "Company", "RiskState"]
```

Thirteen uniqueness constraints cover the business keys. `Person` and `Company` ride on `Customer`'s key, which is right. `RiskState` has no key of its own, which is a decision worth writing down: its identity is the customer plus `validFrom`, and nothing in the database says so. That gap between the ontology and the enforced schema is where [TBox and ABox](/blog/tbox-abox-schema-facts-distinction) puts SHACL.

In the RDF world the ontology is OWL and the checkable rules are SHACL shapes ([Ontologies](/blog/ontologies-building-knowledge-bases) covers both). Neo4j's bridge is **neosemantics (n10s)**: it imports RDF and OWL and validates the graph against SHACL. It is Labs, runs only self managed, not on Aura, and its page states no supported Neo4j versions: check its releases first. So the format choice is a property graph with the ontology as a modeling contract, RDF imported with n10s, or both, with OWL as source and a generated graph type as projection.

## 5. For analytical data, store pointers, not copies

**When the facts live in BigQuery, put their metadata in the graph so an agent can find the right table by meaning, then query the warehouse for the numbers.**

Copying warehouse facts into the graph makes a second lake with no owner. What an agent lacks is not the rows but the map: which table holds deposit balances, which column is the risk rating, what the business calls it. Neo4j's **Neocarta** (Labs, under rapid development; the reference post uses v0.7.0) builds that map as a graph: `Database`, `Schema`, `Table` and `Column` nodes from BigQuery metadata, `Glossary`, `Category` and `BusinessTerm` nodes from the Knowledge Catalog glossary, tied with `TAGGED_WITH`, plus usage from BigQuery query logs. The pattern is "find first, then fetch".

```mermaid
architecture-beta
    group gcp(cloud)[GCP project]

    service agent(server)[Agent] in gcp
    service carta(server)[Neocarta MCP] in gcp
    service graph(database)[Metadata graph] in gcp
    service bqmcp(server)[BigQuery MCP] in gcp
    service bq(database)[BigQuery] in gcp
    service kc(disk)[Knowledge Catalog] in gcp

    agent:R --> L:carta
    carta:R --> L:graph
    agent:B --> T:bqmcp
    bqmcp:R --> L:bq
    bq:R --> L:kc
    kc:T --> B:graph
```

The top row is the find step, the bottom row the fetch step, and metadata climbs the right side into the graph. The agent asks Neocarta's MCP server which tables match "term deposits opened this quarter", then runs SQL through BigQuery's remote MCP server. The graph holds pointers; BigQuery keeps the data and its row and column policies. The feedback and memory parts of Neocarta's reference architecture were not implemented when the post was written.

Neo4j reports that a text-to-SQL agent with such a graph used far fewer tokens and was more accurate than one reading a YAML schema dump: three questions, one HR dataset, ten runs each, run by the vendor. An illustration, not evidence; [Knowledge Catalog vs Ontologies](/blog/knowledge-catalog-vs-ontologies) shows the same hybrid from the catalog side.

**On GCP.** Run the two MCP servers as separate Cloud Run services with separate identities: the metadata server reads only the graph, and the BigQuery side runs as a principal whose IAM matches the user's, so the find step can never widen what the fetch step returns. Neocarta is Labs: put it behind your own interface so you can replace it.

## 6. Authored versus earned

**The ontology and the semantic layer are authored and approved by people; memory is earned by agents and passes checks before it becomes durable. Agents propose; they do not ratify.**

Neo4j's post "The payload" draws the cleanest ownership line I have found: people write the semantic layer, which changes when the data platform changes; agents write memory, which must pass controls before it lasts. Both lanes end in the same graph.

```mermaid
flowchart TD
    subgraph Authored["Authored"]
        DO["Domain owner<br/><small>drafts a change</small>"] --> PR["Review<br/><small>pull request, approval</small>"]:::accent
        PR --> OV["Ontology version<br/><small>tagged, deployed</small>"]
    end
    subgraph Earned["Earned"]
        AG["Agent<br/><small>writes a candidate fact</small>"] --> CK["Automatic checks<br/><small>contradiction, duplicate</small>"]
        CK --> ME["Durable memory"]
    end
    AG -. "proposes" .-> PR
    OV --> KG[("Knowledge graph")]
    ME --> KG
```

Two warnings for the right lane. Automatic checks catch contradictions and duplicates, not falsehood: a wrong fact stated consistently passes. And the consolidation and forgetting of Neo4j's "Meta Knowledge Graph" were, in that same post, not yet implemented. The agents post in this series covers memory; what matters here is the dotted arrow. An agent that hears customers use a product name the ontology lacks opens a proposal. A person merges it.

That red line is enforced in the database, not in the prompt. With fine-grained privileges (Enterprise Edition, Aura Business Critical or Virtual Dedicated Cloud; syntax from the write privileges page, not run on the course server), the agent's role can write proposals and nothing in the ontology:

```cypher
// Enterprise Edition or Aura Business Critical. Not run on the course server.
GRANT CREATE ON GRAPH kestrel NODES ConceptProposal TO agent_memory;
GRANT SET PROPERTY {*} ON GRAPH kestrel NODES ConceptProposal TO agent_memory;
DENY CREATE ON GRAPH kestrel NODES Concept TO agent_memory;
DENY SET PROPERTY {*} ON GRAPH kestrel NODES Concept TO agent_memory;
DENY DELETE ON GRAPH kestrel NODES Concept TO agent_memory;
```

`MERGE` cannot be denied directly, so the denies are on `CREATE` and `SET PROPERTY`, which `MERGE` needs.

## 7. How much ontology is worth it

**Start with the taxonomy and the relationships your questions walk, split it by domain, and version it like code.**

The smallest useful ontology is a taxonomy. Kestrel's products carry a `family` property; as a hierarchy of concepts, a question can be asked at any level. Run inside a transaction that was rolled back:

```cypher
UNWIND [['product', 'Banking product'], ['credit', 'Credit product'],
        ['deposits', 'Deposit product'], ['investments', 'Investment product'],
        ['lending', 'Loan'], ['cards', 'Card']] AS c
CREATE (:Concept {key: c[0], prefLabel: c[1]});

UNWIND [['credit', 'product'], ['deposits', 'product'], ['investments', 'product'],
        ['lending', 'credit'], ['cards', 'credit']] AS e
MATCH (narrow:Concept {key: e[0]}), (broad:Concept {key: e[1]})
CREATE (narrow)-[:BROADER]->(broad);

MATCH (p:Product), (c:Concept {key: p.family})
CREATE (p)-[:CLASSIFIED_AS]->(c);

// Which credit products have documentation?
MATCH (:Concept {key: 'credit'})<-[:BROADER]-*(:Concept)<-[:CLASSIFIED_AS]-(p:Product)
OPTIONAL MATCH (p)<-[:MENTIONS]-(:Chunk)-[:PART_OF]->(d:Document)
RETURN p.name AS product, collect(DISTINCT d.title) AS documents
ORDER BY product;
```

```text
product                 documents
"Business Credit Line"  []
"Credit Card"           ["Credit card product sheet"]
"Mortgage"              ["Mortgage product sheet"]
"Personal Loan"         []
```

"Credit product" appears nowhere in the data; the hierarchy creates it, and `-[:BROADER]-*` walks it to any depth. The answer is a finding: two of four credit products have no document an assistant could cite. In production `Concept.key` gets a uniqueness constraint, and SKOS names (`prefLabel`, broader) keep the taxonomy portable to RDF tools.

From there, grow only where a question needs it. Split by domain (a core of shared concepts, then deposits, lending, compliance) following [Modular Ontologies](/blog/modular-ontologies-core-domains-pattern). And treat every change as a release, with the agent's proposal from section 6 as one more branch:

```mermaid
gitGraph
    commit id: "core taxonomy"
    branch lending
    commit id: "Loan concepts"
    commit id: "domain review"
    checkout main
    merge lending tag: "v0.2"
    branch agent-proposal
    commit id: "new synonym"
    commit id: "owner approves"
    checkout main
    merge agent-proposal tag: "v0.3"
```

The standing criticism is that ontologies never finish: useful where the domain changes slowly, a liability in dynamic companies without continuous maintenance. It comes from catalog vendors (Alation, among others), so weigh it as a competitor's argument; it is still right about unbounded ontologies. Neo4j's answer is federated ownership: domains own meaning, the platform owns the substrate, as in section 3.

## 8. What is announced, and what you can run

**The productized ontology layer is announced or in private preview; what you can run is the graph, constraints, Labs tools and your own repository.**

| Piece | Status | What it is |
|---|---|---|
| Graph types | GA in Enterprise 2026.06 and Aura (rolling out by tier) | The enforced schema of section 4 |
| neosemantics (n10s) | Labs, self managed only | RDF and OWL import, SHACL validation |
| Neocarta | Labs, v0.7.0 in the reference post | Metadata graph over BigQuery and Knowledge Catalog |
| `neo4j-agent-memory` | Labs, beta (Python 0.8.0) | Memory in the graph, with an ADK memory service |
| Context Engine | Private preview since October 2026, no GA date | Six-layer business ontology, Context Studio, memory and learning |
| Ontology Graph Specification | Announced in November 2026, no stated status | An open source specification, nothing to deploy yet |

Neither of the last two can be operated in production yet. Design the layers and owners now; if the Context Engine arrives, it will take over parts of layers 3 and 4 that already have owners.

## Traps

| Looks right | Why it is not | Do this instead |
|---|---|---|
| "We have a semantic layer" because Looker is set up | A metric has no relationships or rules; an agent cannot reason with it | Keep LookML for metrics; put entities, relationships and rules in the ontology and graph; link them by identifier |
| Copying BigQuery facts into the graph for the agent | A second lake with no owner, stale by the next load, outside BigQuery's policies | Store metadata as pointers; fetch numbers from BigQuery with the user's permissions |
| A complete enterprise ontology before the first use case | It never finishes, and the critics are right about that | Taxonomy plus the relationships current questions walk; modules by domain |
| n10s or Neocarta in the critical path | Labs: no product support, no compatibility promise, n10s not on Aura | Use them as scaffolding behind your own interface |
| Letting agents write the ontology | Automatic checks catch contradictions, not falsehood | Agents write proposals; people merge; privileges enforce it |
| The same glossary in Looker, the catalog and the ontology | Three definitions drift, and no one owns the difference | One home per aspect; the others reference it |

## Decisions

| Decision | Options | When |
|---|---|---|
| Where a term lives | BI layer, catalog, ontology | Formula in the BI layer; steward and location in the catalog; meaning, relationships and rules in the ontology |
| Ontology format | Property graph with a graph type | Aura or Enterprise, the ontology is a modeling contract, no reasoning needed |
| | RDF and OWL with n10s | Self managed, existing OWL or SHACL assets, Labs acceptable |
| | Both | OWL as source of truth in a repository, a generated graph type as projection |
| Analytical data for agents | Pointers (metadata graph) | Facts stay in BigQuery; the agent needs to find tables by meaning |
| | Materialized in Neo4j | Questions traverse the data itself: rings, ownership, lineage |
| Who approves changes | Domain owner with platform review | Every ontology change, including those agents propose |

## Going Deeper

From this blog: the series so far ([1](/blog/neo4j-thinking-in-graphs), [2](/blog/neo4j-modeling-for-production), [5](/blog/neo4j-graph-governance)), and the semantic background this post links instead of repeating: [LookML](/blog/lookml-semantic-layer-data-modeling), [Knowledge Catalog vs Ontologies](/blog/knowledge-catalog-vs-ontologies), [Ontologies](/blog/ontologies-building-knowledge-bases), [TBox and ABox](/blog/tbox-abox-schema-facts-distinction), [Modular Ontologies](/blog/modular-ontologies-core-domains-pattern), [Apache Ossie](/blog/apache-ossie-open-semantic-stack) for ontology, semantic model and data contracts as one open stack, and [Knowledge as a Product](/blog/knowledge-as-a-product) for the operating model.

**Books:**
- Barrasa, J., & Webber, J. (2023). *Building Knowledge Graphs*. O'Reilly.
  - Ontologies, taxonomies and semantics on Neo4j, written from inside the property graph world.
- Allemang, D., Hendler, J., & Gandon, F. (2020). *Semantic Web for the Working Ontologist* (3rd ed.). ACM Books.
  - RDF, RDFS, OWL and SKOS for engineers; the reference when the ontology leaves the property graph.

**Online Resources:**
- [The enterprise knowledge layer](https://neo4j.com/blog/agentic-ai/enterprise-knowledge-layer/): Neo4j's position on BI semantic layers versus knowledge layers.
- [The payload: the semantic layer, memory, and the loop that fills it](https://neo4j.com/blog/genai/the-payload-the-semantic-layer-memory-and-the-loop-that-fills-it/): authored versus earned.
- [Build a semantic layer from GCP with Neocarta](https://neo4j.com/blog/genai/build-a-semantic-layer-from-gcp-with-neocarta/): the metadata graph over BigQuery and Knowledge Catalog.
- [neosemantics (n10s)](https://neo4j.com/labs/neosemantics/): RDF import and SHACL validation, Labs.
- [Transition to Knowledge Catalog](https://docs.cloud.google.com/knowledge-catalog/docs/transition-dataplex-universal-catalog): what the Dataplex rename changes and what it keeps.

**Questions to Explore:**
- If the ontology lives in a repository and the graph type is generated from it, which rules should fail the deployment and which should only raise a data quality alert?
- An agent proposes a synonym that a thousand conversations support. What evidence should a domain owner require before merging it?
- When the Context Engine or the Ontology Graph Specification becomes operable, which of the six owners loses work, and which gains it?
