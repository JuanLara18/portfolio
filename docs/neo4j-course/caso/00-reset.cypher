// Kestrel Bank: wipe the data (Community Edition has no CREATE OR REPLACE DATABASE).
// Schema objects stay; 01-schema.cypher is idempotent anyway.
MATCH (n) CALL (n) { DETACH DELETE n } IN TRANSACTIONS OF 10000 ROWS;
