---
title: "Governing the Graph: Access, Audit, and Schema as Contract"
date: "2026-11-29"
dayOrder: 5
excerpt: "A shared graph is the most connected copy of the bank's data, which makes it the easiest to leak. This post covers who sees which subgraph in Neo4j, why a hidden read returns no error, how to get audit logs into Cloud Logging without PII, and how to keep the schema, the privileges and erasure under version control."
tags: ["Neo4j", "Data Governance", "Security", "AI Governance", "Knowledge Graphs", "GCP", "Banking", "Enterprise Data", "Best Practices", "MCP"]
headerImage: "/blog/headers/concentric-castle-walls-header.jpg"
---

# Governing the Graph: Access, Audit, and Schema as Contract

Kestrel Bank's graph now joins customers, accounts, transfers, devices, phones, emails and addresses in one place. That is why fraud wants it and the data protection officer does not. In BigQuery the contact data sits behind column policies; in the graph it is one hop from every customer, and an agent walks there faster than any analyst. Governing the graph means deciding who walks where, recording that they did, and keeping the rules in a repository. After [modeling](/blog/neo4j-modeling-for-production), [ingestion](/blog/neo4j-ingestion-and-curation-gcp) and [deployment](/blog/neo4j-deployment-on-gcp), this post leaves you able to decide three things: how to give access to a subgraph by role, by user attribute or by property value; what to audit and how to ship it to Cloud Logging without leaking PII; and how to version the schema as a contract and handle personal data and erasure.

## The map

Identity becomes roles, roles carry privileges, privileges cut the visible subgraph, and everything that happens is logged. The schema contract sits underneath, because privileges and erasure both depend on labels being what they claim to be.

```mermaid
flowchart TD
    I["Identity<br/><small>person or agent, IdP</small>"] --> R["Roles<br/><small>RBAC, ABAC rules</small>"]
    R --> P["Privileges<br/><small>label, type, property, value</small>"]:::accent
    P --> S["Visible subgraph<br/><small>what a query can see</small>"]
    S --> A["Audit<br/><small>security and query logs</small>"]
    C["Schema contract<br/><small>constraints, graph type, git</small>"]:::muted -.-> P
    C -.-> E["PII and erasure<br/><small>separate nodes, deletes</small>"]:::muted
```

The accent is on privileges: that is where the decisions live.

## 1. Three layers: authenticate, assign roles, grant on the subgraph

**Neo4j authorization is three layers: a user authenticates, holds roles, and each role carries privileges on a part of the graph.**

Privileges go to roles and roles go to users; all of it lives in the `system` database. Read the stack from top to bottom: the role is the narrow waist every path goes through.

```mermaid
block-beta
    columns 2
    a["Person or agent"]:2
    b["IdP<br/><small>OIDC claims and groups</small>"]:2
    c["Group mapping<br/><small>RBAC</small>"]:1 d["Auth rule<br/><small>ABAC</small>"]:1
    e["Role<br/><small>fraud_analyst</small>"]:2
    f["Privileges<br/><small>TRAVERSE, READ, MATCH, value rules</small>"]:2
    g["Visible subgraph"]:2
    class e accent
```

The built-in roles nest: `PUBLIC` (every user), `reader` reads everything, `editor` writes on existing labels and types, `publisher` creates new ones, `architect` manages indexes and constraints, `admin` manages databases, users, roles and privileges. Each includes the one before. None of them is a governance design; `reader` sees every phone number in the bank.

All of this is Enterprise Edition, or Aura Business Critical and Virtual Dedicated Cloud. Community authenticates but does not authorize. On the course server, Neo4j Community 2026.10.2:

```cypher
SHOW CURRENT USER;
// user: "neo4j", roles: NULL

CREATE ROLE fraud_analyst;
// 51N27: ... 'CREATE ROLE' is not supported in community edition.
```

`SHOW ROLES`, `GRANT TRAVERSE` and `SHOW PRIVILEGES AS COMMANDS` fail with the same code. A user with no roles cannot be narrowed. If the graph holds PII, Community is a development tool.

## 2. TRAVERSE, READ and MATCH cut a subgraph

**Graph privileges come in three verbs, `TRAVERSE` to find an element, `READ` to see its properties, `MATCH` for both, scoped by database, label, relationship type and property.**

Kestrel keeps `Phone`, `Email` and `Address` as nodes, not customer properties, and this is where that pays. A fraud analyst needs to know that six customers share an address. They do not need to read it.

```cypher
// Enterprise Edition or Aura BC and VDC. Not run on the course server.
CREATE ROLE fraud_analyst;
GRANT ACCESS ON DATABASE kestrel TO fraud_analyst;
GRANT MATCH {*} ON GRAPH kestrel NODES Customer, Account, Transfer, Device TO fraud_analyst;
GRANT MATCH {*} ON GRAPH kestrel RELATIONSHIPS HOLDS, SENT, TO, USES, OWNS TO fraud_analyst;
GRANT TRAVERSE ON GRAPH kestrel NODES Phone, Email, Address TO fraud_analyst;
GRANT TRAVERSE ON GRAPH kestrel RELATIONSHIPS HAS_PHONE, HAS_EMAIL, HAS_ADDRESS TO fraud_analyst;
```

The syntax follows the read privileges page of the Operations Manual, adapted to the case. Compare what two roles see of the same customer:

```mermaid
flowchart TD
    subgraph FA["fraud_analyst"]
        direction TB
        C1["Customer C00101"] --> A1["Account"]
        C1 --> D1["Device"]
        C1 --> X1["Address<br/><small>found, value not readable</small>"]:::accent
    end
    subgraph CO["compliance"]
        direction TB
        C2["Customer C00101"] --> A2["Account"]
        C2 --> D2["Device"]
        C2 --> X2["Address<br/><small>Carrera 45 # 12-30, Cali</small>"]
    end
    FA ~~~ CO
```

The address node is there for both. Only compliance can read its `value`. So the ring query still works for the analyst, because it counts shared nodes and never reads them (run on the course server):

```cypher
MATCH (c:Customer)-[:HAS_ADDRESS]->(a:Address)
WITH a, collect(c.customerId) AS customers
WHERE size(customers) > 2
RETURN size(customers) AS sharing, customers;
// 6, ["C00101", "C00104", "C00105", "C00103", "C00102", "C00106"]
```

As properties on `Customer`, the same data would need a `DENY READ` per property, and a shared value would no longer be a shared node. Separate PII nodes turn a column policy into a label policy, the cheap kind.

## 3. DENY wins, and a hidden read is silent

**Access needs a GRANT and no DENY; what a role cannot read disappears without an error, and what it cannot write fails loudly.**

| | No DENY | DENY |
|---|---|---|
| **GRANT** | access | no access |
| **No GRANT** | no access | no access |

The manual is explicit: `DENY` does not erase a `GRANT`, both exist, and `REVOKE` removes either. A broader grant never undoes a deny. Design roles as additive grants and keep denies for narrow exceptions.

```cypher
// Enterprise. Analysts stop reading customer names; the nodes stay traversable.
DENY READ {name} ON GRAPH kestrel NODES Customer TO fraud_analyst;
```

The second half matters more. In the manual's words, a read restriction makes it look "as if you had a smaller database." No error, no warning, no row count that tells you anything is missing. A write restriction errors on the attempt.

Take the beneficial owner query from [the modeling post](/blog/neo4j-modeling-for-production): three owners come back for account `A003254`, one of them the politically exposed person `C00008`. Run it as a role that cannot see `C00008` and it returns two rows. Both are correct for that role, and neither says a chain was cut. An agent reads them as the whole truth and writes "no PEP involvement" in its summary. "I did not see it" and "it does not exist" are the same result set. Test each role in CI with expected counts, and log which role ran each query.

Since 2026.03, a role assigned to an auth rule (idea 4) cannot receive denies, which forces the split: additive roles for rules, roles with denies for direct assignment.

## 4. SSO, ABAC and PBAC are different tools

**SSO says who you are, ABAC decides which roles you get from your token, PBAC decides which rows a role sees by property value; they combine, they do not replace each other.**

In a bank, users come from the IdP over OIDC, not from native accounts. The Operations Manual's example maps IdP groups to roles:

```properties
dbms.security.authentication_providers=oidc-mysso,native
dbms.security.authorization_providers=oidc-mysso,native
dbms.security.oidc.mysso.authorization.group_to_role_mapping=neo4j_readonly=reader;neo4j_dba=admin
```

The recommended flow is `pkce`; `implicit` is deprecated since 2026.06.

ABAC reached general availability in 2026.03.1 (Enterprise, Cypher 25; on Aura, Business Critical and VDC). It assigns roles from token claims. Adapted from the manual's example, with `dbms.security.abac.authorization_providers` set:

```cypher
// Enterprise 2026.03.1 or later. Not run on the course server.
CREATE AUTH RULE fraudRule
    SET CONDITION abac.oidc.user_attribute('department') = 'fraud';
GRANT ROLE fraud_analyst TO AUTH RULE fraudRule;
```

PBAC filters by property value with `FOR ... WHERE`. Kestrel has one property that fits: `pep`. A junior analyst should not see politically exposed persons:

```cypher
// Enterprise or Aura BC and VDC. Not run on the course server.
GRANT MATCH {*} ON GRAPH kestrel FOR (c:Customer) WHERE c.pep = false TO junior_analyst;
```

This is the role from idea 3 that gets two owners instead of three. It is a grant on an allowed value, not a deny on a forbidden one, on purpose:

| | SSO with group mapping | ABAC | PBAC |
|---|---|---|---|
| Decides | who you are, base roles | which roles a token earns | which elements a role sees |
| Status | GA | GA since 2026.03.1 | no GA or preview label in the docs |
| Tier | Enterprise; Aura instance SSO on BC, VDC, AuraDS Enterprise | Enterprise; Aura BC and VDC | Enterprise; Aura BC and VDC |
| Watch out | with `require_local_user`, each user must also exist in the database | a claim that is absent evaluates to `null`; rules do not remove roles granted by RBAC | one property per privilege; a DENY fails open when the property is missing; no property sharded databases; the property must not be writable by users |

The fail open rule is the one that bites. A `DENY ... WHERE n.classification <> 'PUBLIC'` does nothing to a node without `classification`, and a broader grant lets it through. A grant on an allowed value fails closed: no `pep`, no access. And `pep` must be written only by the load pipeline, never by a role that also reads through it.

PBAC also costs at query time. The manual says overhead grows with properties per element and value rules, that `TRAVERSE` rules cost more than `READ`, and recommends label based privileges for hot paths. It publishes no numbers.

## 5. Aura has two planes

**On Aura, console roles manage instances and database roles govern data; the two never cross.**

```mermaid
flowchart TD
    subgraph MP["Management plane"]
        direction TB
        O["Organization<br/><small>ORG_OWNER, ORG_ADMIN, ORG_MEMBER</small>"] --> PR["Project<br/><small>PROJECT_ADMIN, MEMBER, VIEWER</small>"]
        PR --> IN["Instances<br/><small>settings, log forwarding</small>"]
    end
    subgraph DP["Data plane"]
        direction TB
        U["Database user<br/><small>instance SSO or native</small>"] --> RO["Role<br/><small>fraud_analyst</small>"]:::accent
        RO --> G["Graph<br/><small>privileges</small>"]
    end
    MP ~~~ DP
```

Organization and project roles (the project level also has `METRICS_READER`) live in the console, and Aura's user management page says they do not replace database RBAC. A project admin can configure log forwarding and still read no customer. Console SSO and instance SSO are separate configurations, and IdP groups do not grant organization roles.

**On GCP.** Entra ID has its own IdP type in Aura and maps groups by Object ID; Google appears as a console login IdP, with no instance steps on the page. Instance SSO needs a publicly reachable IdP and the Authorization Code Flow, which complicates machine identities. Aura's tool authentication covers people in Query and Bloom, not applications, and is not available on VDC. Customer managed keys with Cloud KMS (a symmetric key in the instance's region) are documented for VDC and AuraDS Enterprise, and the key is chosen when the instance is created.

## 6. Audit: two logs and a router

**Neo4j writes `security.log` and `query.log`; on Aura they forward to Cloud Logging, and from there the Log Router decides where audit lives and for how long.**

`security.log` records logins, successful and failed, every administration command on `system`, and RBAC authorization failures. `query.log` records queries. Both are Enterprise, and Community shows how that misleads. On the course server the settings report full logging:

```cypher
SHOW SETTINGS YIELD name, value WHERE name STARTS WITH 'db.logs.query' RETURN name, value;
// 11 rows, among them:
// db.logs.query.enabled                    VERBOSE
// db.logs.query.obfuscate_literals         false
// db.logs.query.parameter_logging_enabled  true
// db.logs.query.max_parameter_length       2147483647
```

After every query in this course, `logs/query.log` and `logs/security.log` are still zero bytes. The files exist, the settings say verbose, nothing is written. Never take a setting as evidence of an audit trail; read the file.

Those defaults are the same in Enterprise, where they do write: every query, start and finish, with literals and full parameters in clear text. A lookup by phone number puts the phone number in the log. For production:

```properties
db.logs.query.enabled=INFO
db.logs.query.threshold=0s
db.logs.query.obfuscate_literals=true
db.logs.query.parameter_logging_enabled=false
db.logs.query.obfuscate_errors=true
```

`obfuscate_literals` does not hide parameter values, so parameters need their own switch. Leave `early_raw_logging_enabled` off: it logs raw text without password obfuscation. Self managed rotation keeps seven files of 20 MB each: a buffer, not a retention policy.

The audit path on Aura ends in your project, and the Log Router is where retention gets decided:

```mermaid
architecture-beta
    group gcp(cloud)[Kestrel GCP project]

    service db(database)[Aura instance]
    service logging(cloud)[Cloud Logging] in gcp
    service router(server)[Log Router] in gcp
    service bq(database)[BigQuery] in gcp
    service gcs(disk)[Bucket] in gcp
    service siem(internet)[SIEM]

    db:R --> L:logging
    logging:R --> L:router
    router:T --> L:bq
    router:R --> L:gcs
    gcs:R --> L:siem
```

**On GCP.** Aura Business Critical, VDC and AuraDS Enterprise forward security and query logs to Cloud Logging in your own project, authenticated with Workload Identity Federation over the internal `logging.googleapis.com` endpoint. Security logs are "initially available at no cost"; query logs carry a volume based egress charge, and the "Remove start entries" filter cuts that volume by almost half. The page says nothing about retention: you set it on the log bucket and the sinks, typically BigQuery for investigation and a bucket for long retention that the SIEM reads. Google SecOps documents ingestion of Aura logs. On Aura you do not edit `neo4j.conf`, so confirm what reaches the query log before routing it into a project half the bank can read. Self managed on GKE, switch both logs to JSON and let your logging agent collect them.

## 7. Schema as contract, in git

**Constraints, graph types and privileges are code: versioned migrations, reviewed in a pull request, applied per environment and verified after.**

The contract from [the modeling post](/blog/neo4j-modeling-for-production) has three parts that drift if nobody owns them: constraints and graph type, roles and privileges, and the migrations between versions.

```mermaid
gitGraph
    commit id: "V1 uniqueness"
    commit id: "V2 roles"
    branch pbac-pep
    commit id: "V3 junior_analyst"
    commit id: "CI role counts"
    checkout main
    merge pbac-pep tag: "dev"
    commit id: "applied to prod" tag: "prod"
```

Two Labs tools do the bookkeeping. neo4j-migrations (4.3.1 in its README) reads files such as `V3__junior_analyst.cypher`, stores applied versions as `__Neo4jMigration` nodes, checksums every applied script and refuses to continue if one changes. The Liquibase extension for Neo4j (5.0.4.1) needs Neo4j 4.4 or later and works on Community and Enterprise. Labs means no product support. On Enterprise 2026.06 or later, the graph type is the declarative core of the schema; Aura's rollout runs from Free upward, so check your tier.

Verification is a query whose output you diff against the repository. On the course server:

```cypher
SHOW CONSTRAINTS YIELD name, labelsOrTypes, properties, type
WHERE labelsOrTypes[0] IN ['Phone', 'Email', 'Address']
RETURN name, labelsOrTypes, properties, type;
// address_val, email_value, phone_value: NODE_PROPERTY_UNIQUENESS on value
```

On Enterprise, `SHOW PRIVILEGES AS COMMANDS` returns every privilege as a `GRANT` or `DENY` statement. Commit that output, and the diff in the next pull request shows exactly who gained access to what.

## 8. PII and erasure in a graph

**Keep personal data in its own nodes, erase by relationships with care for shared values, and remember the copies the graph made.**

Neo4j has no current official guidance on erasure; its GDPR article dates from 2018 and stops at mapping where personal data lives. What follows is my own design on Kestrel's model.

Separate nodes make erasure a bounded operation. They also expose the catch. Customer `C00101` asks to be forgotten:

```cypher
MATCH (c:Customer {customerId: 'C00101'})-[:HAS_PHONE|HAS_EMAIL|HAS_ADDRESS]->(pii)
RETURN labels(pii)[0] AS kind,
       COUNT { (pii)<-[:HAS_PHONE|HAS_EMAIL|HAS_ADDRESS]-(:Customer) } - 1 AS sharedWithOthers
ORDER BY kind;
// Address 5, Email 0, Phone 0
```

The address is shared with five other customers: the fraud ring. Deleting the node erases evidence about five people who asked for nothing. The rule: always remove this customer's relationship, delete the PII node only when this customer was its last holder.

```cypher
MATCH (c:Customer {customerId: $customerId})-[r:HAS_PHONE|HAS_EMAIL|HAS_ADDRESS]->(pii)
WITH r, pii, COUNT { (pii)<-[:HAS_PHONE|HAS_EMAIL|HAS_ADDRESS]-(:Customer) } AS holders
DELETE r
WITH pii, holders WHERE holders = 1
DETACH DELETE pii;
```

Checked with `EXPLAIN` on the course server and not executed. `Customer.name` stays a property in the case, so the same transaction also needs a decision on the customer node itself; what the bank must retain about accounts and transfers is a legal question, not a graph one.

The graph also makes copies: embeddings of documents that mention the person, GDS projections and written back properties, backups, query logs if literals were not obfuscated, and the BigQuery source. An erasure that skips the source comes back with the next load.

## 9. Multi tenancy and AI access

**The database role is the boundary, for tenants and for agents; prompts, read only flags and generated Cypher are not.**

Three ways to isolate a domain: a database per tenant, labels with RBAC or PBAC in one database, or separate instances. On Aura, multiple databases exist only on Business Critical and VDC, at most five per GB of RAM, capped at 100 and 250, sharing compute and instance level authentication. Self managed, `dbms.max_databases` defaults to 100.

For agents, the official MCP server (v2.1.2) in HTTP mode stores no credentials. Each request carries Basic or Bearer credentials and the target in `X-Neo4j-MCP-URI`, allowed by `NEO4J_MCP_HTTP_ALLOWED_URIS`. Neo4j applies that user's RBAC.

```mermaid
sequenceDiagram
    autonumber
    participant U as Analyst
    participant A as Agent
    participant M as MCP server
    participant N as Neo4j
    U->>A: question, signed in by SSO
    A->>M: read-cypher with Bearer token
    M->>N: query as the analyst
    N-->>M: only rows the analyst role sees
    M-->>A: results
    A-->>U: answer
```

In step 4 the silent read from idea 3 reaches the agent. Bearer tokens need Enterprise or Aura with SSO. `NEO4J_MCP_READ_ONLY=true` removes `write-cypher`, and the README itself warns that misclassified procedures can slip past the read check. Cypher generated by a model is not a boundary either. A read only role without risky procedures limits damage; it does not stop injection. The AI post in this series goes deeper.

## Traps

| Looks right | Why it is not | Do this instead |
|---|---|---|
| A broader GRANT to undo a DENY | DENY always wins; both stay | Additive roles; REVOKE the DENY |
| "The query found nothing" | Read restrictions are silent | Expected counts per role in CI; log the role |
| PBAC on a property users can write | Users rewrite their own access | Only the load pipeline writes it |
| `DENY ... WHERE` on classification | Fails open when the property is missing | GRANT on allowed values; require the property |
| ABAC rule on a missing tag | Users without tags match | Rules on presence only |
| ABAC to restrict a user | RBAC roles stay | No direct assignment of conditioned roles |
| Default `query.log` | Literals and parameters in clear text | Obfuscate literals, disable parameters |
| Aura log retention | Not specified by Aura | Set it on the Cloud Logging bucket and sinks |
| CMK after go live | The key is chosen at creation; changing it needs a clone | Decide CMK before creating the VDC instance |
| Fine grained rules everywhere | Cost grows with every value rule | Labels for hot paths; measure PBAC |

## Decisions

| Decision | Option | When |
|---|---|---|
| How roles are assigned | RBAC group mapping | Stable job functions mapped to IdP groups |
| | ABAC auth rules | Roles depend on token attributes; Enterprise 2026.03.1 or Aura BC and VDC |
| How PII is hidden | Separate nodes, label privileges | Contact data and anything shared; cheapest at query time |
| | Properties with PBAC | Classification varies by row and is set by the pipeline |
| Tenant isolation | Database per tenant | Tens of tenants, strong isolation, one instance |
| | Labels with RBAC in one database | Many tenants or cross domain queries |
| | Separate instances | Different keys, network or compute |
| Audit destination | Cloud Logging then Log Router | Aura BC and VDC; retention and routing in GCP |
| | SIEM directly | Self managed, when the SIEM already collects from GKE |

## Going Deeper

From this blog: the series so far ([1](/blog/neo4j-thinking-in-graphs), [2](/blog/neo4j-modeling-for-production), [3](/blog/neo4j-ingestion-and-curation-gcp), [4](/blog/neo4j-deployment-on-gcp)), the framework in [DAMA-DMBOK](/blog/dama-dmbok-data-governance), the catalog question in [Knowledge Catalog vs Ontologies](/blog/knowledge-catalog-vs-ontologies), and the agent side in [Bank Grade Agent Security](/blog/bank-grade-agent-security-iam-gateways) and [the enterprise graph MCP architecture](/blog/enterprise-graph-mcp-architecture-gcp).

**Books:**
- DAMA International. (2017). *DAMA-DMBOK: Data Management Body of Knowledge* (2nd ed.). Technics Publications.
  - The data security and metadata chapters give the vocabulary this post turns into roles and privileges.

**Online Resources:**
- [Manage privileges](https://neo4j.com/docs/operations-manual/current/authentication-authorization/manage-privileges/): GRANT, DENY, REVOKE and the "smaller graph" semantics.
- [Property based access control](https://neo4j.com/docs/operations-manual/current/authentication-authorization/property-based-access-control/): value rules, fail open, performance.
- [Attribute based access control](https://neo4j.com/docs/operations-manual/current/authentication-authorization/attribute-based-access-control/): auth rules and their warnings.
- [Logging](https://neo4j.com/docs/operations-manual/current/monitoring/logging/): security and query logs, every obfuscation setting.
- [Aura log forwarding](https://neo4j.com/docs/aura/logging/log-forwarding/): Cloud Logging, filters and costs.

**Questions to Explore:**
- If an agent's answers depend silently on its role, should every answer carry the role it ran as, the way a report carries its data date?
- Erasure has to reach the source, the graph, the embeddings and the backups. Which system should own the erasure request and prove it reached all of them?
