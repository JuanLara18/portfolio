---
title: "Deploying Neo4j on GCP: Aura, GKE, and the Choices in Between"
date: "2026-11-29"
dayOrder: 4
excerpt: "Where Neo4j runs decides what you can operate. This post compares Aura's plans with Enterprise on GKE for a bank with private networks and its own keys, then covers cluster shape, driver routing, backups, disaster recovery and the version you should run."
tags: ["Neo4j", "GCP", "Kubernetes", "Infrastructure", "Cloud Computing", "Data Architecture", "Graph Databases", "Enterprise Architecture", "Banking", "Best Practices"]
headerImage: "/blog/headers/offshore-wind-farm-rows-header.jpg"
---

# Deploying Neo4j on GCP: Aura, GKE, and the Choices in Between

Kestrel Bank's graph now has a model ([Modeling for Production](/blog/neo4j-modeling-for-production)) and a pipeline that keeps it true ([Getting Data into Neo4j](/blog/neo4j-ingestion-and-curation-gcp)). It still runs on a laptop. The security team wants it inside a private network with keys the bank controls, the risk team wants it back within an hour after a regional outage, and the platform team wants to know who patches it. Those demands decide the deployment more than any benchmark. This post opens the enterprise part of the course and leaves you able to decide: Aura (and which plan) or self managed Enterprise on GKE; how many servers, which topology per database, and how clients reach them; and which version to run and how to back it up and get it back.

## The map

The post moves from the biggest decision to the smallest. Where Neo4j runs fixes what you can operate; the cluster shape and the client path follow; recovery and versions close the loop.

```mermaid
flowchart TD
    W["Where it runs<br/><small>Aura plan or GKE</small>"]:::accent --> C["Cluster shape<br/><small>servers, databases, topology</small>"]
    C --> R["Client path<br/><small>driver routing, private network</small>"]
    R --> B["Recovery<br/><small>backup, DR, no downgrade</small>"]
    B --> V["Versions and defaults<br/><small>LTS or monthly, day one settings</small>"]
```

The first box is accented because it is the only one you cannot change cheaply. Moving from Aura to GKE, or back, is a migration.

## 1. Aura is a product, not hosted Neo4j

**Choosing Aura buys managed backups, an SLA and maintenance, and gives up the operations you would otherwise run yourself.**

Start with what Aura does not allow: no `neo4j-admin database backup`, no composite databases, no cross-cluster replication (CCDR), no Infinigraph (a separately licensed, self managed edition) and no control of memory settings. If any of those is a requirement, the decision is made.

The plans differ in what a bank cares about. From Neo4j's pricing page and the Aura docs:

| | Professional | Business Critical | Virtual Dedicated Cloud |
|---|---|---|---|
| Zones | One | Multi zone | Multi zone, dedicated infrastructure |
| SLA | None stated, best effort support | 99.95%, 24x7 support | Not on the pricing page |
| Backups | 7 days | Daily, 30 days, point in time restore | Hourly, 60 days |
| Private endpoint on GCP | No | Preview, AWS PrivateLink only | Private Service Connect |
| Customer managed keys | No | Not listed | Yes, Cloud KMS |
| Log forwarding to Cloud Logging | No | Yes | Yes |
| Price | From about 0.09 USD per GB of RAM per hour | From about 0.20 USD | Contact sales |

Two rows settle most bank conversations. On GCP, Private Service Connect and customer managed keys are documented only for VDC (and AuraDS Enterprise for keys). So "private network and our own keys" on GCP means VDC or self managed.

Prices are list prices, an order of magnitude only: a 64 GB Business Critical instance at 0.20 USD per GB hour is around 9,000 USD a month before discounts ([pricing page](https://neo4j.com/pricing/)).

Follow the questions in order; the first "yes" ends the walk:

```mermaid
flowchart TD
    S(["Kestrel needs a graph"]) --> Q1{"CCDR, composite,<br/>Infinigraph or memory control?"}
    Q1 -- yes --> G["Enterprise on GKE<br/><small>you operate it</small>"]
    Q1 -- no --> Q2{"Private network<br/>or own keys on GCP?"}
    Q2 -- yes --> V["Aura VDC<br/><small>PSC, CMK, dedicated</small>"]:::accent
    Q2 -- no --> Q3{"Production SLA?"}
    Q3 -- yes --> B["Aura Business Critical<br/><small>multi zone, 99.95%</small>"]
    Q3 -- no --> P["Aura Professional<br/><small>dev and test</small>"]
```

For a regulated bank the walk usually ends at VDC or GKE, and the tie breaker is whether a team can run a database cluster at three in the morning.

**On GCP.** Aura Professional and Business Critical are in Google Cloud Marketplace, billed pay as you go through Google; VDC is sold through private offers with an annual commitment. Customer managed keys are chosen when the instance is created, must be a symmetric Cloud KMS key in the same region, and changing them later means cloning. Aura's documentation leaves the key's availability to you, so it belongs in the bank's key management runbook.

## 2. Self managed means Enterprise on GKE

**Community is a single instance under GPLv3; a production cluster is Enterprise, and on GKE the official Helm chart is the supported path.**

The course server shows the limit:

```cypher
CALL dbms.components() YIELD name, versions, edition;
// "Neo4j Kernel", ["2026.10.2"], "community"

SHOW SERVERS;
// 51N27: 'SHOW SERVERS' is not supported in community edition.
```

The official chart (`neo4j/neo4j`) replaces the old Labs charts. Each server is installed from it with its own values file. The quickstart's GKE example, trimmed, with this post's storage class instead of its `premium-rwo` (Enterprise, not run here):

```yaml
neo4j:
  name: "kestrel"
  minimumClusterSize: 3
  edition: "enterprise"
  acceptLicenseAgreement: "yes"
  resources:
    cpu: "0.5"
    memory: "2Gi"     # quickstart value; production sizes it as in idea 8
volumes:
  data:
    mode: "dynamic"
    dynamic:
      storageClassName: "neo4j-data"
```

The operations manual asks for the best disks available and a `Retain` reclaim policy, "to avoid data loss when disks are deleted after removing the persistent volume resource":

```yaml
apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata:
  name: neo4j-data
provisioner: pd.csi.storage.gke.io
parameters:
  type: pd-ssd
reclaimPolicy: Retain
```

The chart mounts `backups`, `data`, `import`, `licenses`, `logs` and `metrics`. The shape Kestrel would run, with one primary per zone, a secondary for backups and a second cluster in another region:

```mermaid
architecture-beta
    group main(cloud)[Primary region]
    group dr(cloud)[DR region]

    service apps(server)[Bank apps] in main
    service s1(database)[Server zone a] in main
    service s2(database)[Server zone b] in main
    service s3(database)[Server zone c] in main
    service sec(database)[Secondary] in main
    service bucket(disk)[Backup bucket]
    service replica(database)[Replica cluster] in dr

    apps:B --> T:s2
    s1:R -- L:s2
    s2:R -- L:s3
    s2:B --> T:sec
    sec:B --> T:bucket
    s3:B --> T:replica
```

Three zones because Raft needs a majority: lose one zone and two primaries still commit. The secondary takes backups (idea 6) and CCDR keeps the replica cluster current.

**On GCP.** Use a CSI storage class (`pd.csi.storage.gke.io`); the in tree `gcePersistentDisk` volumes are no longer supported. The manual warns that on some clouds IOPS grow with volume size, so a small `pd-ssd` can be slow. The license is Enterprise, brought by you.

## 3. Servers are not databases

**A cluster is a pool of servers, and each database chooses its own topology on them: one writer, primaries for fault tolerance, secondaries for reads.**

No server has a fixed role. A database has primaries, which take part in writes through Raft (one elected writer, synchronous replication among primaries), and secondaries, which receive transaction logs asynchronously and serve only reads. Three primaries tolerate one failure, five tolerate two; a database can have up to 11 primaries and 20 secondaries.

Kestrel would run two databases on the three servers that hold primaries. Each column is a server; read down to see what it holds, and follow the two writers:

```mermaid
block-beta
    columns 3
    a["Server 1<br/><small>zone a</small>"] b["Server 2<br/><small>zone b</small>"] c["Server 3<br/><small>zone c</small>"]
    k1["kestrel<br/><small>primary, writer</small>"] k2["kestrel<br/><small>primary</small>"] k3["kestrel<br/><small>primary</small>"]
    d1["documents<br/><small>secondary</small>"] d2["documents<br/><small>primary, writer</small>"] d3["documents<br/><small>secondary</small>"]
    class k1,d2 accent
```

The operational graph, `kestrel`, needs to survive a zone, so it gets three primaries, plus one secondary on a fourth server (the one drawn in idea 2) that serves reads and backups. The lexical graph of posts 8 and 9, `documents`, is rebuilt from source and read far more than written, so one primary and two secondaries are enough. The writers sit on different servers because Neo4j spreads leaderships across the cluster. In Cypher (Enterprise, from the operations manual, not run here):

```cypher
CREATE DATABASE kestrel TOPOLOGY 3 PRIMARIES 1 SECONDARY;
CREATE DATABASE documents TOPOLOGY 1 PRIMARY 2 SECONDARIES;
ALTER DATABASE documents SET TOPOLOGY 1 PRIMARY 3 SECONDARIES;
```

`SHOW DATABASES` then returns one row per copy. On the Community server the columns exist, with nothing to count:

```cypher
SHOW DATABASES
YIELD name, role, writer, currentPrimariesCount, currentSecondariesCount, store;
// "neo4j",  "primary", TRUE, 1, 0, "record-aligned-1.1"
// "system", "primary", TRUE, 1, 0, "record-aligned-1.1"
```

Remember: one writer per database. More primaries raise fault tolerance and commit latency, not write throughput. Reads scale with secondaries; writes scale with the writer's hardware. The scaling post in this series covers what comes after that.

## 4. Routing belongs to the driver

**Only the `neo4j://` scheme routes: the driver fetches a routing table and sends writes to the writer and reads elsewhere, so every server must be reachable at its advertised address.**

With `bolt://` the driver talks to the host you gave it and nothing else. With `neo4j://` it asks a router for the table of routers, writers and readers for a database, and picks a server per transaction. Follow a write and the read that must see it:

```mermaid
sequenceDiagram
    autonumber
    participant A as Graph API
    participant R as Router
    participant W as Writer
    participant S as Secondary
    A->>R: routing table for kestrel
    R-->>A: routers, writer, readers
    A->>W: write transaction
    W-->>A: committed, bookmark b1
    A->>S: read with bookmark b1
    note over S: waits until it has b1
    S-->>A: result includes the write
```

Step 2 returns the addresses each server advertises, and the driver connects to them directly. Step 5 is causal consistency: the bookmark makes the secondary wait until it has applied the write. Drivers chain bookmarks within a session.

That is why a generic load balancer in front of a cluster breaks things. It can answer the first request, but the routing table points past it, and if the advertised addresses are unreachable the driver fails. The fixes: advertise an address per server that clients can reach, or use `bolt://` to one server and give up routing. Server side routing (`dbms.routing.enabled=true`) forwards a write that lands on a non writer, and `dbms.routing.default_router=SERVER` hands clients a one entry table; the default is `CLIENT`.

**On GCP.** Clients inside the GKE cluster reach the servers' internal addresses directly. Clients outside need one internal address per server, advertised by that server. An internal load balancer is fine for the first contact, never as the only path.

## 5. Where Neo4j sits in a hub and spoke

**With Aura VDC the database lives in Neo4j's project and enters the bank's network as a Private Service Connect endpoint; Apigee guards the API that uses the graph, not Bolt.**

What follows is my own design on top of GCP and Neo4j documentation, not a Neo4j reference architecture. The request path, from an internal app to the graph:

```mermaid
architecture-beta
    group spoke(cloud)[App spoke VPC]

    service apps(internet)[Bank apps]
    service apigee(server)[Apigee]
    service api(server)[Graph API] in spoke
    service dns(disk)[DNS policy] in spoke
    service psc(server)[PSC endpoint] in spoke
    service df(server)[Dataflow] in spoke
    service aura(database)[Aura VDC]
    service bq(database)[BigQuery]

    apps:R --> L:apigee
    apigee:R --> L:api
    api:R --> L:psc
    api:B --> T:dns
    psc:R --> L:aura
    bq:B --> T:df
    df:R --> T:psc
```

The documented steps, from Neo4j's guide: read the service attachment and the instance FQDN in the Aura console; reserve an internal IP with purpose `GCE_ENDPOINT`; create a forwarding rule from that IP to the service attachment; add a Cloud DNS response policy that resolves the Aura FQDN to the IP. Instance and VPC must share a region, with one connection per region.

Three choices are mine, to check against your network team's standards:

- **The endpoint lives where the clients are.** Other spokes reach it only if the response policy is attached to their VPCs (or reached through DNS peering) and routing reaches the endpoint's subnet. Neo4j's pages do not cover this.
- **Cloud Run needs a way into the VPC.** Direct VPC egress (or a connector) is what lets the Graph API reach the endpoint IP.
- **Apigee fronts the API, or the MCP server, not Bolt.** Bolt is a binary protocol with its own routing; the gateway's quotas and keys belong on the HTTP surface. The [MCP architecture post](/blog/enterprise-graph-mcp-architecture-gcp) shows that surface on Cloud Run.

Put the instance in the region of the BigQuery datasets it loads from. PSC and keys already force one region; co-locating with BigQuery removes egress and latency from the loads of [the ingestion post](/blog/neo4j-ingestion-and-curation-gcp).

**Self managed.** The cluster goes in a data spoke with private subnets and no internet egress. Apps in other spokes reach it through the per server internal addresses of idea 4, published to them however your hub already connects spokes (Private Service Connect or peering). The same Apigee rule applies.

## 6. Backups, DR, and the absence of downgrade

**Self managed, you own a chain of full and differential backups in Cloud Storage and, if the RTO is short, a replica cluster in another region; on Aura the backups are managed. Either way, rollback means restore.**

The backup tool is **Enterprise**, not available on Aura. It writes straight to `gs://`:

```bash
neo4j-admin database backup --from=kestrel-secondary:6362 \
  --to-path=gs://kestrel-neo4j-backups/kestrel/ \
  --type=DIFF --prefer-diff-as-parent \
  --temp-path=/backups/tmp kestrel
```

The temporary directory must hold the entire backup, so the `backups` mount needs the database's size free; without `--temp-path` it lands in the working directory. Back up from a secondary, as the manual recommends; `--remote-address-resolution` (since 2025.09) picks secondaries first, then primary followers, then the writer. And `--prefer-diff-as-parent` (since 2025.04) chains differentials so a restore can stop at any of them. Full backups set your RTO, differentials your RPO; schedule them separately.

For a regional outage, CCDR (GA in 2026.08, **Enterprise**, not on Aura) keeps a read only replica of a database in another cluster. Over the network the RPO is near zero, subject to lag; pulling differential backups from object storage, it is as old as the last backup. From the manual:

```cypher
// Enterprise Edition, run on the DR cluster. Not run on the course server.
CREATE REPLICA DATABASE `kestrel-dr`
TOPOLOGY 3 PRIMARIES
OPTIONS {replicaConfig: {
  remote: "kestrel",
  addresses: ["server01.example.com:6000", "server02.example.com:6000", "server03.example.com:6000"]
}};

// During the outage: one way, the replica becomes a normal database.
CALL dbms.promoteReplicaDatabase('kestrel-dr', {});
```

Read the limits first. The downstream must run 2026.08 or later, the upstream no newer. Roles and privileges are not copied and `system` is not replicated, so the DR cluster needs its own security setup. Composite and sharded property databases cannot be sources. Promotion is one way: failback means a new replica in the other direction.

On **Aura**, Business Critical and VDC back up for you, with point in time restore (30 and 60 days of retention).

There is no downgrade. Clusters take rolling upgrades, a standalone server needs downtime, and an upgrade may have to pass through each LTS in between. If the new version misbehaves, the way back is the backup taken before it, so that backup is part of the upgrade plan.

## 7. Versions: monthly or LTS

**Neo4j ships calendar versions every month and supports each only until the next; 5.26 LTS is the only long term line, so a bank picks LTS unless it needs something newer.**

Versions are named by date since 2025.01; the long term line is 5.26:

```mermaid
timeline TD
    section Long term
      Dec 2024 : 5.26 LTS
      Nov 2025 : 4.4 LTS ends
    section Calendar releases
      2025.01 : calendar versions begin
      2025.06 : Cypher 25
      2026.08 : CCDR GA : 2026.08.0, do not use
      2026.10 : current line
    section Ahead
      Announced : 2026.LTS, no number or date
      Jun 2028 : 5.26 hotfixes end
```

The 2026.08 row is the lesson. Its release notes say "Please do not use the 2026.08.0 release", because some queries could fail; 2026.08.1 fixed it. Upgrading monthly needs a pipeline that reads release notes and tests before promoting.

The 2026.10.0 notes announce a "2026.LTS" with no number or date, the last version that will open the `high_limit` store format.

The rule is short: run 5.26 LTS unless you need something only 2026.x has, such as CCDR, property sharding or graph types. Kestrel's DR design uses CCDR, so it runs the monthly line behind a test pipeline and moves to the next LTS when it has a number.

## 8. Small defaults a bank changes on day one

**Out of the box Neo4j reports usage, broadcasts for Fleet discovery, leaves Bolt unencrypted and sizes memory itself; a bank decides each of those explicitly.**

The course server, read with `SHOW SETTINGS` (Community, run locally):

```cypher
SHOW SETTINGS YIELD name, value
WHERE name IN ['dbms.usage_report.enabled', 'server.fleet_discovery.enabled',
  'dbms.fleet_manager.enabled', 'server.bolt.tls_level', 'db.format',
  'server.memory.heap.max_size', 'server.memory.pagecache.size']
RETURN name, value ORDER BY name;
// db.format                       aligned
// dbms.fleet_manager.enabled      true
// dbms.usage_report.enabled       false    (set in neo4j.conf)
// server.bolt.tls_level           DISABLED
// server.fleet_discovery.enabled  true
// server.memory.heap.max_size     NULL     (computed at startup)
// server.memory.pagecache.size    NULL     (computed at startup)
```

The usage report is the one setting changed on this server: by default Neo4j sends usage data home. Fleet discovery broadcasts on the local network, and Fleet Manager is for monitoring from Aura; if you do not register instances there, turn both off. `aligned` is Community's format; the setting's own description says `block` is the Enterprise default, so on Enterprise the job is to confirm no database is still on `high_limit`.

The `neo4j.conf` fragment Kestrel would start from on Enterprise:

```properties
dbms.usage_report.enabled=false
server.fleet_discovery.enabled=false
dbms.fleet_manager.enabled=false

server.bolt.tls_level=REQUIRED
dbms.ssl.policy.bolt.enabled=true
dbms.ssl.policy.bolt.base_directory=certificates/bolt

# Illustrative sizes; start from neo4j-admin server memory-recommendation
server.memory.heap.initial_size=16g
server.memory.heap.max_size=16g
server.memory.pagecache.size=24g
db.memory.transaction.max=1g
```

Memory has three buckets: heap (initial equal to max, so it never resizes), page cache (the manual's starting point is data plus native indexes, times 1.2) and transaction memory, where a transaction that exceeds its limit is killed and the server survives. Vector and full-text indexes live outside all three, in operating system memory. On GKE the pod's memory limit must cover all of it, or the kernel kills the pod.

## Traps

| Looks right | Why it is not | Do this instead |
|---|---|---|
| A load balancer in front of `neo4j://` | The routing table points past it to advertised addresses | Advertise a reachable address per server |
| More primaries to write faster | One writer; more primaries slow commits | Bigger writer; secondaries for reads |
| Customer managed keys "later" | Chosen at creation; changing means cloning | Decide keys before the first instance |
| Backup to `gs://` with a small disk | The temp path must hold the whole backup | Size the `backups` mount to the database |
| Backing up from the writer | Load on the server that commits | `--from` a secondary, or address resolution |
| Upgrading without a way back | No downgrade exists | Backup before every upgrade; restore is the rollback |
| Taking a monthly release blind | 2026.08.0 came with "do not use" | Read notes, test, then promote |
| Default or small persistent disks | Latency and IOPS limit everything | `pd-ssd`, dedicated class, `Retain` |
| Pod limit equal to heap plus page cache | Vector and Lucene indexes live outside | Leave headroom; size the pod limit above both |
| Community in production | Single instance, no online backup | Enterprise or Aura |

## Decisions

| Decision | Option | When |
|---|---|---|
| Where it runs | Aura | You do not need CCDR, composite, Infinigraph or memory control, and do not want to operate |
| | Enterprise on GKE | You need those, or full control of network, memory and backups |
| Aura plan | Professional | Development and tests |
| | Business Critical | Production with SLA, public or AWS private access |
| | VDC | PSC on GCP, customer managed keys, dedicated infrastructure |
| Disaster recovery | CCDR replica | RTO in minutes; Enterprise 2026.08 or later |
| | Restore from bucket | Hours of RTO are acceptable |
| Version | 5.26 LTS | No need for 2026.x features |
| | Monthly | You need CCDR, sharding or graph types and can test every release |
| Edition | Community | Learning and local work only |
| | Enterprise | Anything with a cluster, backups or RBAC |

## Going Deeper

From this blog: [Thinking in Graphs](/blog/neo4j-thinking-in-graphs), [Modeling for Production](/blog/neo4j-modeling-for-production) and [Getting Data into Neo4j](/blog/neo4j-ingestion-and-curation-gcp) for the case, [Choosing a Graph Engine](/blog/choosing-a-graph-engine-2026) for when Neo4j is not the answer, [Enterprise Graph MCP Architecture](/blog/enterprise-graph-mcp-architecture-gcp) for the API on Cloud Run, and [the production graph stack](/blog/production-graph-stack-agents-mcp-ontologies) for what sits above. Next in this series: the governance post (roles and audit) and the scaling post.

**Books:**
- Kleppmann, M. (2017). *Designing Data-Intensive Applications.* O'Reilly.
  - Chapters 5 and 9: leader based replication, consensus and the read your writes guarantee that bookmarks implement.

**Online Resources:**
- [Clustering introduction](https://neo4j.com/docs/operations-manual/current/clustering/introduction/): servers, primaries, secondaries and Raft.
- [Cross-cluster database replication](https://neo4j.com/docs/operations-manual/current/clustering/replicating-databases-across-clusters/): replicas, promotion, limits.
- [Online backup](https://neo4j.com/docs/operations-manual/current/backup-restore/online-backup/): types, cloud targets, temp path and backup sources.
- [Neo4j on Kubernetes](https://neo4j.com/docs/operations-manual/current/kubernetes/): Helm charts, quickstarts and persistent volumes.
- [A private network path to Aura](https://neo4j.com/blog/developer/build-a-private-network-path-to-aura/): PSC and Cloud DNS steps with Terraform.

**Questions to Explore:**
- If the DR cluster has its own `system` database, how do you keep roles identical in both regions without copying them by hand?
- With one writer per database, at what write rate does Kestrel's `kestrel` database need a domain split rather than a bigger machine?
