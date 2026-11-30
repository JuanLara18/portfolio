// Kestrel Bank: checks. Each block proves that a planted pattern is findable and that the
// Cypher a post relies on runs on the current server. Expected results in README.md.

// 1. Shape of the graph.
MATCH (n) RETURN labels(n) AS labels, count(*) AS n ORDER BY n DESC;

// 2. Fraud ring: devices shared by more than two customers.
MATCH (d:Device)<-[:USES]-(c:Customer)
WITH d, collect(c.customerId) AS customers
WHERE size(customers) > 2
RETURN d.deviceId, customers;

// 3. Fraud ring: money moving in a cycle among recently opened accounts (quantified path, Cypher 25).
MATCH (a:Account WHERE a.openedAt >= date('2026-09-01'))
MATCH p = (a) ((:Account)-[:SENT]->(t:Transfer)-[:TO]->(:Account)){3,8} (a)
WHERE all(x IN t WHERE x.amount > 5000000)
RETURN DISTINCT a.accountId, length(p) / 2 AS hops;

// 4. Beneficial ownership: a politically exposed person behind large incoming transfers.
MATCH path = (pep:Person {pep: true})-[:OWNS]->{1,3}(co:Company)-[:HOLDS]->(acc:Account)<-[:TO]-(t:Transfer)
WHERE t.amount > 100000000
WITH pep, path, reduce(s = 1.0, r IN relationships(path) | CASE WHEN type(r) = 'OWNS' THEN s * r.share ELSE s END) AS effectiveShare, t
RETURN pep.name, [n IN nodes(path) WHERE n:Company | n.name] AS chain, effectiveShare, count(t) AS bigTransfers;

// 5. Dense node: the treasury account.
MATCH (a:Account)
RETURN a.accountId, COUNT { (a)-[:SENT]->() } AS sent ORDER BY sent DESC LIMIT 2;

// 6. Entity resolution candidates: different customer records sharing phone and email.
MATCH (c1:Customer)-[:HAS_PHONE]->(:Phone)<-[:HAS_PHONE]-(c2:Customer)
WHERE c1.customerId < c2.customerId
MATCH (c1)-[:HAS_EMAIL]->(:Email)<-[:HAS_EMAIL]-(c2)
RETURN count(*) AS duplicatePairs;

// 7. Versioned state: the risk rating a customer had on a given day.
MATCH (c:Customer)-[:HAS_RISK_STATE]->(s:RiskState)
WHERE s.validFrom <= date('2025-06-30') AND (s.validTo IS NULL OR s.validTo > date('2025-06-30'))
RETURN count(DISTINCT c) AS customersWithStateOnDate;

// 8. Vector search as a Cypher clause (Cypher 25): chunks closest to the term deposit chunk.
MATCH (q:Chunk {chunkId: 'D01-1'})
WITH q.embedding AS v
MATCH (c:Chunk)
SEARCH c IN (VECTOR INDEX chunk_embedding FOR v LIMIT 3) SCORE AS score
RETURN c.chunkId, round(score, 3) AS score;

// 9. From lexical graph to domain graph: products a procedure talks about, and who holds them.
MATCH (d:Document {docId: 'D01'})<-[:PART_OF]-(:Chunk)-[:MENTIONS]->(p:Product)
WITH DISTINCT p
RETURN p.name, COUNT { (p)<-[:OF_PRODUCT]-(:Account) } AS accounts ORDER BY accounts DESC;

// 10. Full-text search for fuzzy names (accents and a missing surname).
CALL db.index.fulltext.queryNodes('customer_name_ft', 'Maria~ Torres~') YIELD node, score
RETURN node.customerId, node.name, round(score, 2) AS score LIMIT 3;
