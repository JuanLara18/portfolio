// Kestrel Bank: schema. Constraints first, so every MERGE in the load is idempotent.
// Runs on Community Edition (uniqueness constraints only); Enterprise adds existence,
// type and key constraints and graph types, kept in 05-enterprise-schema.cypher.

CREATE CONSTRAINT customer_id IF NOT EXISTS FOR (c:Customer) REQUIRE c.customerId IS UNIQUE;
CREATE CONSTRAINT account_id  IF NOT EXISTS FOR (a:Account)  REQUIRE a.accountId  IS UNIQUE;
CREATE CONSTRAINT transfer_id IF NOT EXISTS FOR (t:Transfer) REQUIRE t.txId       IS UNIQUE;
CREATE CONSTRAINT product_id  IF NOT EXISTS FOR (p:Product)  REQUIRE p.productId  IS UNIQUE;
CREATE CONSTRAINT employee_id IF NOT EXISTS FOR (e:Employee) REQUIRE e.employeeId IS UNIQUE;
CREATE CONSTRAINT branch_id   IF NOT EXISTS FOR (b:Branch)   REQUIRE b.branchId   IS UNIQUE;
CREATE CONSTRAINT device_id   IF NOT EXISTS FOR (d:Device)   REQUIRE d.deviceId   IS UNIQUE;
CREATE CONSTRAINT phone_value IF NOT EXISTS FOR (p:Phone)    REQUIRE p.value      IS UNIQUE;
CREATE CONSTRAINT email_value IF NOT EXISTS FOR (e:Email)    REQUIRE e.value      IS UNIQUE;
CREATE CONSTRAINT address_val IF NOT EXISTS FOR (a:Address)  REQUIRE a.value      IS UNIQUE;
CREATE CONSTRAINT document_id IF NOT EXISTS FOR (d:Document) REQUIRE d.docId      IS UNIQUE;
CREATE CONSTRAINT chunk_id    IF NOT EXISTS FOR (c:Chunk)    REQUIRE c.chunkId    IS UNIQUE;
CREATE CONSTRAINT load_run_id IF NOT EXISTS FOR (r:LoadRun)  REQUIRE r.runId      IS UNIQUE;

// Range index for time windows on transfers, text index for name lookups.
CREATE INDEX transfer_at   IF NOT EXISTS FOR (t:Transfer) ON (t.at);
CREATE TEXT INDEX customer_name IF NOT EXISTS FOR (c:Customer) ON (c.name);

// Full-text index for fuzzy name search (entity resolution candidates, analyst search).
// 'standard-folding' folds accents: with the default analyzer, 'Maria' does not find 'María'.
CREATE FULLTEXT INDEX customer_name_ft IF NOT EXISTS FOR (c:Customer) ON EACH [c.name]
OPTIONS { indexConfig: { `fulltext.analyzer`: 'standard-folding' } };

// Vector index on document chunks (toy 16-dimension embeddings from generate.py).
CREATE VECTOR INDEX chunk_embedding IF NOT EXISTS
FOR (c:Chunk) ON (c.embedding)
OPTIONS { indexConfig: { `vector.dimensions`: 16, `vector.similarity_function`: 'cosine' } };
