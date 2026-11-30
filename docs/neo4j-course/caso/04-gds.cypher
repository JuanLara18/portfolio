// Kestrel Bank: graph analytics with GDS (Community Edition plugin).
// Customers become linked when they share a phone, email, address or device: the bipartite
// customer-identifier graph is projected as a customer-customer graph, then WCC groups it.

// 1. Estimate before projecting.
CALL gds.graph.project.estimate(['Customer', 'Phone', 'Email', 'Address', 'Device'], '*')
YIELD requiredMemory
RETURN requiredMemory;

// 2. Cypher projection (aggregation function): customer pairs that share an identifier.
MATCH (c1:Customer)-[:HAS_PHONE|HAS_EMAIL|HAS_ADDRESS|USES]->(id)<-[:HAS_PHONE|HAS_EMAIL|HAS_ADDRESS|USES]-(c2:Customer)
WHERE c1.customerId < c2.customerId
WITH c1, c2, count(id) AS shared
WITH gds.graph.project('sharedIds', c1, c2,
       { relationshipProperties: { shared: shared } },
       { undirectedRelationshipTypes: ['*'] }) AS g
RETURN g.graphName, g.nodeCount, g.relationshipCount;

// 3. Weakly connected components: duplicate pairs and the fraud ring fall out as small groups.
CALL gds.wcc.stream('sharedIds') YIELD nodeId, componentId
WITH componentId, collect(gds.util.asNode(nodeId).customerId) AS members
WHERE size(members) > 1
RETURN size(members) AS groupSize, count(*) AS groups, collect(members)[0] AS example
ORDER BY groupSize DESC;

// 4. Clean up: projections live on the heap until dropped.
CALL gds.graph.drop('sharedIds') YIELD graphName RETURN graphName;
