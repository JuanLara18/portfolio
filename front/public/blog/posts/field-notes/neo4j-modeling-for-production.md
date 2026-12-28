---
title: "Modeling a Graph That Survives Production"
date: "2026-11-29"
dayOrder: 2
excerpt: "Graph models rarely fail in production for exotic reasons. They fail because a category became a node, a MERGE had no constraint behind it, or history was bolted on after the first audit. This post builds Kestrel Bank's model from its questions and turns it into a contract the database enforces."
tags: ["Neo4j", "Data Modeling", "Graph Databases", "Knowledge Graphs", "Best Practices", "Data Architecture", "Banking", "Data Quality", "Enterprise Data"]
headerImage: "/blog/headers/wax-foundation-comb-header.jpg"
---

# Modeling a Graph That Survives Production

The first graph model in a bank is usually the table model with arrows drawn on it. It works in the demo. Six months later the treasury account has 33,000 outgoing edges, a nightly `MERGE` has created duplicate customers, and compliance asks what risk rating a client had last June when the model only stores the current one. That is a modeling problem, and it is cheaper to solve on the whiteboard than in the incident review. This post continues [Thinking in Graphs](/blog/neo4j-thinking-in-graphs) with the Kestrel Bank case and leaves you able to decide three things: whether a piece of data is a node, a relationship, a property or a label; how to model time, versions and facts that join more than two things; and which part of the model to declare as a contract the database enforces, and how to change it once it is live.

## The map

The post follows one loop. Questions shape the model, the model meets three hard cases, the survivors become a contract, and refactoring sends you back to the questions.

```mermaid
flowchart TD
    Q["Questions<br/><small>what the bank needs answered</small>"] --> S["Shape<br/><small>node, relationship, property, label</small>"]
    S --> H["Hard cases<br/><small>n-ary facts, time, density</small>"]
    H --> C["Contract<br/><small>constraints and graph type</small>"]:::accent
    C --> R["Refactor<br/><small>new questions, new shape</small>"]
    R -.-> Q
```

The contract is highlighted because most teams skip it. A model that lives only in a diagram and in the loader's habits is a convention, and conventions erode.

## 1. Model from the questions, not from the entities

**A graph model is a bet on which traversals must be cheap, so it starts from the questions and is tested against them.**

Neo4j's official modeling guide describes a loop: use cases, a draft, every question walked against the draft, sample data, performance tests, refactoring. No model serves every query; you prioritize.

```mermaid
stateDiagram-v2
    [*] --> UseCases
    UseCases --> Draft: questions listed
    Draft --> Walked: each question traced
    Walked --> Loaded: sample data in
    Loaded --> Measured: queries profiled
    Measured --> Draft: a query is slow or awkward
    Measured --> [*]: questions answered at volume
```

The loop back from `Measured` matters most: the guide warns that small test data hides performance problems. Kestrel Bank starts with three questions.

| Question | What it forces into the model |
|---|---|
| Who is really behind this account? | `OWNS` relationships between customers with the stake as a `share` property, walkable to any depth |
| Which customers share identifiers? | `Phone`, `Email`, `Address` and `Device` as nodes, so a shared value is a shared node |
| What risk did this customer carry on a given date? | History as `RiskState` nodes with validity dates, not a property overwritten in place |

The first question, against the case data: walk up to three ownership hops from the company that holds the account and multiply the stakes along each chain.

```cypher
MATCH (:Account {accountId: 'A003254'})<-[:HOLDS]-(holder:Company)
MATCH chain = (owner:Person)-[:OWNS]->{1,3}(holder)
RETURN owner.name AS owner, owner.pep AS pep,
       round(reduce(s = 1.0, r IN relationships(chain) | s * r.share), 2) AS effectiveShare
ORDER BY effectiveShare DESC;
```

Three people come back: a politically exposed person with an effective 0.42 through a holding company, and two others with 0.30 and 0.28. In SQL, a recursive CTE; here, one pattern.

**On GCP.** Draw the model before any job moves a row out of BigQuery. The relational-to-graph guide says to keep business keys, which get uniqueness constraints, and to drop surrogate keys and foreign key columns, which become relationships.

## 2. Node, relationship, property or label: one rule each

**Each of the four building blocks has one job, and most modeling mistakes are a block doing another's job.**

These rules come from the modeling skill in the `neo4j-contrib` repository, not from the manual. They are a good default.

- **Node**: has identity of its own and is a place where queries start.
- **Relationship**: a directed connection between exactly two things.
- **Property**: a scalar you read together with its owner.
- **Label**: a small, stable set of categories you filter or traverse by. Never a high cardinality value.

| Data in Kestrel Bank | Choice | Why |
|---|---|---|
| Transfer `channel` | Property | Four values; as nodes, `web` alone would collect 40,452 relationships |
| Customer `country` | Property | Every one of the 2,015 customers is `CO`: one node holding the whole bank |
| Customer `segment` | Property | Four values, read with the customer (idea 9 tries the alternative) |
| `Device`, `Phone`, `Email` | Node | The shared value is the fraud signal, and PII lives apart from the customer |
| `Person`, `Company` | Label on `Customer` | Two stable categories that change which patterns apply |
| `share` on `OWNS` | Relationship property | Describes the connection, not either end |

The test for a node is not "is it a noun" but "will a query start or meet here". Two customers who share a device meet at the `Device` node; nobody starts a query at `web`.

## 3. Specific relationship types

**Name relationships with domain verbs (`HOLDS`, `OWNS`, `USES`) and labels with domain nouns, never `RELATED_TO` or `:Entity`.**

A relationship type is what the planner uses to prune a traversal. With `(c)-[:OWNS]->(co)` the engine expands only ownership edges. With `(c)-[r:RELATED_TO]->(co) WHERE r.kind = 'owns'` it expands every edge and reads a property on each to discard most of them. You also lose validation: a type can be constrained, a `kind` property tells the schema nothing. The same goes for a catch-all `:Entity` label.

Direction is chosen once, by the natural reading (a customer `USES` a device), and queried either way. Cypher traverses both directions, so an inverse relationship only duplicates data. The fraud ring check reads `USES` backwards:

```cypher
MATCH (d:Device)<-[:USES]-(c:Customer)
WITH d, count(c) AS customers
WHERE customers > 2
RETURN d.deviceId, customers;
```

It returns `DEV00000001` and `DEV00000002`, three customers each: the seeded ring that [the first post](/blog/neo4j-thinking-in-graphs) found by eye.

## 4. The intermediate node is the hyperedge Neo4j does not have

**A relationship joins exactly two nodes; when a fact joins more than two things or has a life of its own, promote it to a node.**

The official modeling designs page calls this the intermediate node. Kestrel Bank's transfer is the textbook case. Compare the two shapes of the same fact:

```mermaid
flowchart TD
    subgraph Edge["As a relationship"]
        direction LR
        A1["Account"] -- "TRANSFERRED<br/><small>amount, at, channel</small>" --> B1["Account"]
    end
    subgraph Node["As an intermediate node"]
        direction TB
        A2["Account"] -- SENT --> T["Transfer<br/><small>txId, amount, at, channel</small>"]:::accent
        K["Case<br/><small>added later</small>"]:::muted -.-> T
        T -- TO --> B2["Account"]
    end
    Edge ~~~ Node
```

As a relationship, the transfer cannot be the end of another relationship: when an analyst opens a case about it, there is nothing to point at. As a node, it has an identity (`txId`, with a uniqueness constraint), a range index on `at`, and cases, alerts and reversals attach to it without touching the accounts.

The neo4j-contrib skill's field heuristic for promoting: more than two properties, a subject of its own queries, or more than two participants. The official guide adds that these nodes often appear during refactoring, not in the first draft.

The cost is one extra hop per fact, in every query that follows money. The ring check from the case walks a cycle of transfers:

```cypher
MATCH (a:Account WHERE a.openedAt >= date('2026-09-01'))
MATCH p = (a) ((:Account)-[:SENT]->(t:Transfer)-[:TO]->(:Account)){3,8} (a)
WHERE all(x IN t WHERE x.amount > 5000000)
RETURN DISTINCT a.accountId, length(p) AS relationships, size(t) AS transfers;
```

The six ring accounts each come back with 12 relationships for 6 transfers: the engine walks twice the edges the quantifier counts. Keep the amount filter. Without it, this pattern over 63,029 transfers ran past two minutes on the course server before I terminated it.

**On GCP.** A BigQuery or AlloyDB join table with columns of its own is a candidate intermediate node; one with only two foreign keys is a relationship.

## 5. Time is modeled, not built in

**Neo4j has temporal types but no temporal model; history is a structure you design, and the choice decides which time questions are cheap.**

The modeling guide's versioning page describes entity versioning (an immutable entity, state nodes, a pointer to the latest) and time based versioning (`validFrom`, `validTo`). Kestrel uses both: each `RiskState` has a validity window, and `CURRENT_RISK` points at the open one.

```mermaid
flowchart TD
    C["Customer C01616"]
    subgraph History["HAS_RISK_STATE"]
        direction TB
        S1["medium<br/><small>2024-01-03 to 2024-11-29</small>"] -. then .-> S2["low<br/><small>2024-11-29 to 2026-11-15</small>"]
        S2 -. then .-> S3["high<br/><small>from 2026-11-15, open</small>"]:::accent
    end
    C --> History
    C -- CURRENT_RISK --> S3
```

The pointer makes "what is the risk now" a single hop. The validity window answers the auditor's question, "what was it on a date":

```cypher
MATCH (c:Customer)-[:HAS_RISK_STATE]->(s:RiskState)
WHERE s.validFrom <= date('2025-06-30')
  AND (s.validTo IS NULL OR s.validTo > date('2025-06-30'))
RETURN count(DISTINCT c) AS customers;
```

It returns 69 customers with a state in force on 2025-06-30. A change of rating closes the open state, opens a new one and moves the pointer in one transaction. This write produced the third state in the diagram (run inside a transaction that was rolled back):

```cypher
MATCH (c:Customer {customerId: 'C01616'})-[cur:CURRENT_RISK]->(old:RiskState)
SET old.validTo = date('2026-11-15')
CREATE (c)-[:HAS_RISK_STATE]->(new:RiskState {
  customerId: c.customerId, rating: 'high', validFrom: date('2026-11-15')})
DELETE cur
CREATE (c)-[:CURRENT_RISK]->(new);
```

Two decisions hide here. The open end is `null`, so the date query needs the `IS NULL` branch; a sentinel such as `date('9999-12-31')` simplifies the filter and must be documented. And this is valid time only. A bitemporal model, which also records when the bank learned each fact, needs a second pair of dates on every state, built by hand: there is no official pattern.

**On GCP.** A slowly changing dimension of type 2 in BigQuery, with `valid_from` and `valid_to`, maps directly onto state nodes with `validFrom` and `validTo`. Load the dates as `date()` or `datetime()`, never as strings.

## 6. Dense nodes are designed, not discovered

**Most supernodes are created by the model, and the ones the domain forces on you are mitigated by structure and by where queries start.**

A low cardinality value as a node is a hub by design: `(:Country)`, `(:Status)`, `(:Channel)`. Domain hubs are different: a treasury account that pays payroll, a large merchant. Kestrel seeds one.

```cypher
MATCH (a:Account)
RETURN a.accountId, COUNT { (a)-[:SENT]->() } AS sent
ORDER BY sent DESC LIMIT 2;
```

`A900000` has sent 33,000 transfers; the runner-up, 19. Whether that hurts depends on where the query starts. Asking how many times the treasury paid one employee account, the planner anchors on the employee side: 199 database hits in `PROFILE`. Forced by an index hint to start from the treasury, the same query costs 198,028, because it expands all 33,000 transfers and then filters. The planner had estimated 17 rows for that expansion: it does not know your hub exists.

When queries must start at the hub, split it. Here by month:

```mermaid
flowchart TD
    subgraph Before["Before"]
        direction TB
        H1["A900000"]:::accent -- "SENT<br/><small>33,000</small>" --> T1["Transfer"]
    end
    subgraph After["After"]
        direction TB
        H2["A900000"] -- "SENT_IN<br/><small>22</small>" --> M["AccountMonth<br/><small>one per month</small>"]
        M -- "SENT<br/><small>1,500 each</small>" --> T2["Transfer"]
    end
    Before ~~~ After
```

```cypher
MATCH (src:Account {accountId: 'A900000'})-[r:SENT]->(t:Transfer)
WITH src, r, t, date.truncate('month', t.at) AS month
MERGE (src)-[:SENT_IN]->(m:AccountMonth {accountId: src.accountId, month: month})
CREATE (m)-[:SENT]->(t)
DELETE r;
```

Run inside a rolled back transaction, it leaves 22 month nodes of 1,500 transfers each, and "March payroll" becomes one hop plus 1,500 edges instead of a filter over 33,000. The price: every query crossing the hub changes shape, so buckets are the last resort. The skill's order of mitigations is query direction, then more specific relationship types, then labels, then buckets.

You will read that a node becomes a problem around 100,000 relationships. That is a field heuristic from the neo4j-contrib skill, not a documented limit. Measure with `PROFILE`.

## 7. Constraints are the data contract

**Constraints are where the model stops being a convention: uniqueness in every edition, existence, type and key in Enterprise.**

A `MERGE` creates when it finds nothing. Without a uniqueness constraint on the key it scans, and two concurrent loads can both find nothing and both create. Create the constraint before the first load, with `IF NOT EXISTS` on all DDL. The case's schema file, abridged:

```cypher
CREATE CONSTRAINT customer_id IF NOT EXISTS FOR (c:Customer) REQUIRE c.customerId IS UNIQUE;
CREATE CONSTRAINT account_id  IF NOT EXISTS FOR (a:Account)  REQUIRE a.accountId  IS UNIQUE;
CREATE CONSTRAINT transfer_id IF NOT EXISTS FOR (t:Transfer) REQUIRE t.txId       IS UNIQUE;
CREATE CONSTRAINT device_id   IF NOT EXISTS FOR (d:Device)   REQUIRE d.deviceId   IS UNIQUE;
// ... 13 uniqueness constraints in total, then range, text, full-text and vector indexes
```

Community stops there. Enterprise adds three kinds, here with the constraints page's syntax adapted to the case. **Enterprise only**: the Community course server rejects them ("Property type constraint is not supported in community edition").

```cypher
// Enterprise Edition. Not run on the course server.
CREATE CONSTRAINT customer_name_exists IF NOT EXISTS
FOR (c:Customer) REQUIRE c.name IS NOT NULL;

CREATE CONSTRAINT transfer_amount_type IF NOT EXISTS
FOR (t:Transfer) REQUIRE t.amount IS :: FLOAT;

CREATE CONSTRAINT account_key IF NOT EXISTS
FOR (a:Account) REQUIRE (a.accountId) IS NODE KEY;
```

A node key is existence plus uniqueness. A type constraint keeps a date from arriving as a string. On Community, those checks live in the loader. In the terms of [TBox and ABox](/blog/tbox-abox-schema-facts-distinction), constraints are the part of the TBox the database can enforce.

## 8. Graph types: the whole schema in one declaration

**A graph type declares labels, properties, types and endpoints in one statement, and the database enforces it; it only constrains what it declares.**

Graph types are Cypher 25 only and Enterprise Edition: a preview from Neo4j 2026.02, GA in 2026.06. Aura's June 2026 release moved them to GA, rolling out from AuraDB Free upward without published dates; check your tier before promising them.

```mermaid
flowchart TD
    subgraph Declared["Declared"]
        direction TB
        CU["Customer<br/><small>customerId key, name required</small>"]:::accent
        AC["Account<br/><small>accountId key</small>"]
        TR["Transfer<br/><small>txId key, amount FLOAT</small>"]
        CU -- HOLDS --> AC
        AC -- SENT --> TR
        TR -- TO --> AC
    end
    subgraph Open["Open"]
        DV["Device<br/><small>uniqueness only</small>"]:::muted
        DO["Document<br/><small>not declared</small>"]:::muted
    end
    Declared ~~~ Open
```

The declaration below follows the examples on the set graph types page, adapted to the case. **Enterprise only, not run on the course server.**

```cypher
// Cypher 25, Enterprise Edition or Aura, Neo4j 2026.06 or later.
ALTER CURRENT GRAPH TYPE SET {
  (c:Customer => {customerId :: STRING, name :: STRING NOT NULL, createdAt :: DATE})
    REQUIRE c.customerId IS KEY,
  (a:Account => {accountId :: STRING, status :: STRING NOT NULL, openedAt :: DATE})
    REQUIRE a.accountId IS KEY,
  (t:Transfer => {txId :: STRING, amount :: FLOAT NOT NULL, at :: LOCAL DATETIME NOT NULL})
    REQUIRE t.txId IS KEY,
  (:Customer)-[:HOLDS =>]->(:Account),
  (:Account)-[:SENT =>]->(:Transfer),
  (:Transfer)-[:TO =>]->(:Account),
  CONSTRAINT device_id FOR (d:Device) REQUIRE d.deviceId IS UNIQUE
}
```

Five rules from the documentation decide how you operate it:

1. **It is open.** What it does not mention is unconstrained: `Document` stays free, and `Device` keeps only its uniqueness constraint.
2. **`SET` replaces everything.** Any previous graph type and constraints are overwritten, which is why the `Device` constraint is restated inside. The example is abridged: a real `SET` for Kestrel restates all thirteen, or the constraints on `Phone`, `Email` and the rest are gone when it commits.
3. **`ALTER` redefines an element, it does not patch it.** A property or implied label left out of the new definition stops being enforced. Key and uniqueness constraints are the exception: `ALTER` cannot change them.
4. **`ADD` only adds new elements.** A new property on a declared element is an `ALTER`.
5. **The data must already conform.** On a populated database, conflicting data blocks the `SET`. Migrate first, declare second. `DROP` removes rules, not data.

## 9. Refactoring is normal

**A graph model changes as questions change; the change is a versioned migration run in batches on the live graph, not a reload.**

A property becomes a node, a label splits, a relationship type is renamed. The mechanism is the same: `CALL () { } IN TRANSACTIONS`, so the change commits in batches. One that sounds reasonable: extract `segment` into nodes. Constraint first, because the migration uses `MERGE`:

```cypher
CREATE CONSTRAINT segment_name IF NOT EXISTS FOR (s:Segment) REQUIRE s.name IS UNIQUE;

MATCH (c:Customer) WHERE c.segment IS NOT NULL
CALL (c) {
  MERGE (s:Segment {name: c.segment})
  MERGE (c)-[:IN_SEGMENT]->(s)
} IN TRANSACTIONS OF 1000 ROWS;

MATCH (s:Segment)
RETURN s.name, COUNT { (s)<-[:IN_SEGMENT]-() } AS customers ORDER BY customers DESC;
```

The result is the argument against it: four nodes, and `retail` holds 1,736 of the 2,015 customers. A property filter became a supernode by design, and no question walks "who else is in this segment". The migration is correct; the change is not worth it.

A refactor that is worth it goes through the steps of any schema migration, each one a commit:

```mermaid
gitGraph
    commit id: "schema v1"
    branch migration
    commit id: "add constraint"
    commit id: "backfill in batches"
    commit id: "switch readers"
    checkout main
    merge migration tag: "schema v2"
    commit id: "drop old property"
```

The old property goes only after every reader has moved. The governance post in this series develops the migration repository; here the point is that model changes are code.

## Traps

| Looks right | Why it is not | Do this instead |
|---|---|---|
| `MERGE` on a key with no constraint | It scans, and concurrent loads create duplicates | Uniqueness constraint before the first load, `IF NOT EXISTS` on all DDL |
| `(:Country)`, `(:Status)`, `(:Channel)` nodes | A handful of values makes a supernode by design | Property, or a label if it is small, stable and filters traversals |
| `RELATED_TO {kind}` and `:Entity` | The planner cannot prune by type, the schema cannot validate | Domain verbs and nouns: `OWNS`, `HOLDS`, `:Account` |
| One node per table, one relationship per foreign key | Keeps surrogate keys and misses intermediate nodes | Start from the questions; keep business keys only |
| `ALTER CURRENT GRAPH TYPE ALTER` with only the changed property | The element is redefined; omitted parts stop being enforced | Pass the full element definition every time |
| `SET` of a graph type on a schema with loose constraints | It overwrites every previously defined constraint | Restate the constraints you keep inside the `SET` |
| Copying the `validFrom`/`validTo` Cypher from the versioning page | Its examples use typographic quotes and an infinity symbol, and do not parse | Retype it; use `null` or a documented sentinel date for the open end |
| A date stored as text and filtered by range | String comparison, no temporal arithmetic, a type that drifts between batches | `date()` or `datetime()`, plus a type constraint on Enterprise |

## Decisions

| Decision | Option | When |
|---|---|---|
| Property or node | Property | Read with its owner, low cardinality, nobody starts or meets there |
| | Node | Has identity, is shared, or is where queries start or meet |
| Relationship or intermediate node | Relationship with properties | Two participants, few properties, never the subject of its own queries |
| | Intermediate node | More than two participants, its own identity, or other facts attach to it |
| History | State nodes with a current pointer | "Now" must be one hop and history is per entity |
| | `validFrom` / `validTo` | Point in time and range questions; combine with the pointer, as Kestrel does |
| Schema | Loose constraints | Community, or Enterprise before 2026.06; uniqueness always |
| | Graph type | Enterprise or Aura on 2026.06 or later, once the data already conforms |

## Going Deeper

From this blog: [Thinking in Graphs](/blog/neo4j-thinking-in-graphs), [Senior Data Modeling](/blog/senior-data-modeling-query-patterns-database-design) for access patterns in general, [TBox and ABox](/blog/tbox-abox-schema-facts-distinction), [Knowledge Graphs in Practice](/blog/knowledge-graphs-practice) and [Modular Ontologies](/blog/modular-ontologies-core-domains-pattern) for splitting a schema by domain.

**Books:**
- Robinson, I., Webber, J., & Eifrem, E. (2015). *Graph Databases* (2nd ed.). O'Reilly.
  - The data modeling chapters cover modeling from use cases and facts as nodes, the two habits this post builds on.
- Barrasa, J., & Webber, J. (2023). *Building Knowledge Graphs*. O'Reilly.
  - Takes the same modeling discipline to knowledge graphs on Neo4j, including where schema and ontology meet.

**Online Resources:**
- [Neo4j data modeling guide](https://neo4j.com/docs/getting-started/data-modeling/): the official modeling loop, relational to graph, and tools.
- [Modeling designs](https://neo4j.com/docs/getting-started/data-modeling/modeling-designs/): intermediate nodes, linked lists and why one direction is enough.
- [Versioning](https://neo4j.com/docs/getting-started/data-modeling/versioning/): entity versioning and time based versioning (retype the examples).
- [Create constraints](https://neo4j.com/docs/cypher-manual/current/schema/constraints/create-constraints/): every constraint kind, with editions and allowed property types.
- [Graph types](https://neo4j.com/docs/cypher-manual/current/schema/graph-types/): set, extend, alter and drop, with the overwrite and redefinition rules.

**Questions to Explore:**
- A graph type is open by design. For a regulated domain such as customer data, which labels would you leave undeclared on purpose, and who decides when they graduate into the contract?
- Kestrel models valid time only. Which regulatory questions would force transaction time too, and would an append only change log answer them better than a second pair of dates?
