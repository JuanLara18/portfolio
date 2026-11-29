// Kestrel Bank: load. Re-runnable: MERGE on keys backed by constraints, SET for the rest,
// batches with CALL { } IN TRANSACTIONS. Every node records the load run that last touched it.
// Run with:  :param runId => 'run-001'   (cypher-shell: --param "runId => 'run-001'")

MERGE (r:LoadRun {runId: $runId})
  ON CREATE SET r.startedAt = datetime(), r.source = 'generate.py CSV export';

LOAD CSV WITH HEADERS FROM 'file:///products.csv' AS row
MERGE (p:Product {productId: row.productId})
SET p.name = row.name, p.family = row.family, p.loadRunId = $runId;

LOAD CSV WITH HEADERS FROM 'file:///branches.csv' AS row
MERGE (b:Branch {branchId: row.branchId})
SET b.city = row.city, b.loadRunId = $runId;

LOAD CSV WITH HEADERS FROM 'file:///employees.csv' AS row
MERGE (e:Employee {employeeId: row.employeeId})
SET e.name = row.name, e.role = row.role, e.loadRunId = $runId
WITH e, row
MATCH (b:Branch {branchId: row.branchId})
MERGE (e)-[:WORKS_AT]->(b);

LOAD CSV WITH HEADERS FROM 'file:///employees.csv' AS row
WITH row WHERE row.managerId IS NOT NULL
MATCH (e:Employee {employeeId: row.employeeId}), (m:Employee {employeeId: row.managerId})
MERGE (e)-[:REPORTS_TO]->(m);

// Customers: one node, two possible labels. Label from data with dynamic labels (Cypher 25).
LOAD CSV WITH HEADERS FROM 'file:///customers.csv' AS row
CALL (row) {
  MERGE (c:Customer {customerId: row.customerId})
  SET c:$(row.kind),
      c.name = row.name, c.segment = row.segment, c.riskRating = row.riskRating,
      c.pep = toBoolean(row.pep), c.country = row.country,
      c.createdAt = date(row.createdAt), c.loadRunId = $runId
  WITH c, row
  MATCH (e:Employee {employeeId: row.rmId})
  MERGE (c)-[:MANAGED_BY]->(e)
} IN TRANSACTIONS OF 1000 ROWS;

// Contact data as their own nodes: shared values become shared nodes (entity resolution,
// fraud rings) and PII lives apart from the customer node (governance).
LOAD CSV WITH HEADERS FROM 'file:///contacts.csv' AS row
CALL (row) {
  MATCH (c:Customer {customerId: row.customerId})
  CALL (c, row) {
    WITH c, row WHERE row.kind = 'phone'
    MERGE (p:Phone {value: row.value}) MERGE (c)-[:HAS_PHONE]->(p)
  }
  CALL (c, row) {
    WITH c, row WHERE row.kind = 'email'
    MERGE (e:Email {value: row.value}) MERGE (c)-[:HAS_EMAIL]->(e)
  }
  CALL (c, row) {
    WITH c, row WHERE row.kind = 'address'
    MERGE (a:Address {value: row.value}) MERGE (c)-[:HAS_ADDRESS]->(a)
  }
} IN TRANSACTIONS OF 1000 ROWS;

LOAD CSV WITH HEADERS FROM 'file:///devices.csv' AS row
CALL (row) {
  MATCH (c:Customer {customerId: row.customerId})
  MERGE (d:Device {deviceId: row.deviceId})
  MERGE (c)-[u:USES]->(d)
  SET u.firstSeen = date(row.firstSeen)
} IN TRANSACTIONS OF 1000 ROWS;

LOAD CSV WITH HEADERS FROM 'file:///ownership.csv' AS row
MATCH (o:Customer {customerId: row.ownerId}), (co:Company {customerId: row.companyId})
MERGE (o)-[r:OWNS]->(co)
SET r.share = toFloat(row.share);

LOAD CSV WITH HEADERS FROM 'file:///accounts.csv' AS row
CALL (row) {
  MATCH (c:Customer {customerId: row.customerId})
  MATCH (p:Product {productId: row.productId})
  MERGE (a:Account {accountId: row.accountId})
  SET a.openedAt = date(row.openedAt), a.status = row.status, a.currency = row.currency,
      a.loadRunId = $runId
  MERGE (c)-[:HOLDS]->(a)
  MERGE (a)-[:OF_PRODUCT]->(p)
} IN TRANSACTIONS OF 1000 ROWS;

// Transfers as intermediate nodes: a transfer has its own identity, time, amount and channel,
// and later gets linked to cases and alerts. Endpoints are matched first, then merged by key.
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

// Versioned customer state: one node per period, CURRENT_RISK points at the open one.
LOAD CSV WITH HEADERS FROM 'file:///risk_history.csv' AS row
MATCH (c:Customer {customerId: row.customerId})
MERGE (c)-[:HAS_RISK_STATE]->(s:RiskState {customerId: row.customerId, validFrom: date(row.validFrom)})
SET s.rating = row.riskRating,
    s.validTo = CASE WHEN row.validTo IS NULL THEN null ELSE date(row.validTo) END;

MATCH (c:Customer)-[:HAS_RISK_STATE]->(s:RiskState) WHERE s.validTo IS NULL
MERGE (c)-[:CURRENT_RISK]->(s);

// Lexical graph: documents, ordered chunks, links from chunks to the products they mention.
LOAD CSV WITH HEADERS FROM 'file:///documents.csv' AS row
MERGE (d:Document {docId: row.docId})
SET d.title = row.title, d.kind = row.kind, d.owner = row.owner, d.loadRunId = $runId;

LOAD CSV WITH HEADERS FROM 'file:///chunks.csv' AS row
MATCH (d:Document {docId: row.docId})
MERGE (ch:Chunk {chunkId: row.chunkId})
SET ch.seq = toInteger(row.seq), ch.text = row.text,
    ch.embedding = [x IN split(row.embedding, ';') | toFloat(x)], ch.loadRunId = $runId
MERGE (ch)-[:PART_OF]->(d)
WITH ch, row WHERE row.mentions IS NOT NULL
UNWIND split(row.mentions, ';') AS pid
MATCH (p:Product {productId: pid})
MERGE (ch)-[:MENTIONS]->(p);

MATCH (d:Document)<-[:PART_OF]-(ch:Chunk)
WITH d, ch ORDER BY ch.seq
WITH d, collect(ch) AS chunks
UNWIND range(0, size(chunks) - 2) AS i
WITH chunks[i] AS a, chunks[i + 1] AS b
MERGE (a)-[:NEXT_CHUNK]->(b);

MATCH (r:LoadRun {runId: $runId}) SET r.finishedAt = datetime();
