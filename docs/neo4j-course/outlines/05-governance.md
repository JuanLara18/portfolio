# Post 5: Governing the Graph

- **Slug**: `neo4j-graph-governance`
- **Archivo**: `front/public/blog/posts/field-notes/neo4j-graph-governance.md`
- **Fecha**: 2029-05-03
- **Título**: "Governing the Graph: Access, Audit, and Schema as Contract"
- **Tags**: `["Neo4j", "Data Governance", "Security", "AI Governance", "Knowledge Graphs", "GCP", "Banking", "Enterprise Data", "Best Practices", "MCP"]`
- **Notas**: D entera, A (7, 8), G (5).
- **Lugar en la serie**: quinto. Enlaza 1 a 4.
- **Verificación**: RBAC fino, ABAC, PBAC y graph types son Enterprise o Aura (BC y VDC para ABAC);
  no corren en Community local. Se toma la sintaxis de la documentación oficial y se marca. Lo que
  sí se prueba en local: que en Community no existe `CREATE ROLE` (el error es útil para el texto),
  `SHOW CURRENT USER`, las restricciones de unicidad del caso, la configuración de `query.log`.

## Lo que el lector podrá decidir

1. Cómo dar acceso a un subgrafo por rol, por atributo del usuario o por valor de propiedad.
2. Qué auditar y cómo sacarlo a Cloud Logging sin filtrar PII.
3. Cómo versionar el esquema como contrato y cómo tratar la PII y el borrado.

## Ideas

1. **Three layers: authenticate, assign roles, grant on the subgraph.** Roles incluidos
   (`PUBLIC`, `reader`, `editor`, `publisher`, `architect`, `admin`), todo en la base `system`.
   Dibujo: capas de acceso (persona o agente, IdP, regla o mapeo, rol, privilegio, subgrafo).
2. **TRAVERSE, READ, MATCH on a subgraph.** Por base, label, tipo de relación y propiedad.
   Ejemplo con Kestrel Bank: el rol `fraud_analyst` recorre clientes, cuentas, transferencias y
   dispositivos pero no lee los nodos `Phone`, `Email`, `Address` (por eso la PII es nodo aparte en
   el caso). `GRANT` y `DENY` de la documentación adaptados al caso. Dibujo: el mismo grafo visto por
   dos roles.
3. **DENY wins, and a hidden read is silent.** El acceso exige un GRANT y ningún DENY. Lo prohibido
   para leer desaparece sin error ("el grafo parece más pequeño"); lo prohibido para escribir da
   error. Consecuencia para agentes: concluir "no existe" cuando es "no lo ves". Dibujo: matriz
   GRANT y DENY.
4. **SSO, ABAC and PBAC are different tools.** OIDC con proveedor por usuario; ABAC (GA desde
   2026.03.1; en Aura solo BC y VDC) asigna roles por claims del token con `CREATE AUTH RULE`; PBAC
   filtra por valor de propiedad (`FOR (n) WHERE ...`), sin estado GA explícito en la documentación,
   no funciona en bases con property sharding, y falla abierto si la propiedad falta. Tabla.
5. **Aura has two planes.** Consola (organización, proyecto) y base (roles RBAC) no se cruzan.
   Dibujo: planos de gestión y de datos.
6. **Audit: two logs and a router.** `security.log` y `query.log`; en Aura BC y VDC se reenvían a
   Cloud Logging; de ahí Log Router a BigQuery o al SIEM. Por defecto `query.log` guarda literales
   y parámetros: PII en los logs. Retención la pones tú. Dibujo: flujo de auditoría
   (`architecture-beta`).
7. **Schema as contract, in git.** Restricciones y graph types versionados, migraciones por
   ambiente (herramientas como neo4j-migrations o Liquibase para Neo4j; no afirmar versiones que no
   estén verificadas), revisión y verificación. Dibujo: esquema como contrato (gitGraph o
   flowchart).
8. **PII and erasure in a graph.** Separar la PII en nodos propios (como el caso), propagar el
   borrado por relaciones, cuidar lo derivado (embeddings, proyecciones, logs). Sin guía oficial de
   Neo4j: diseño propio, decirlo.
9. **Multi tenancy and AI access.** Base por inquilino, labels con RBAC, o instancias; límites.
   Para agentes: el rol de la base es la frontera; el servidor MCP oficial en HTTP pasa las
   credenciales del usuario por petición y Neo4j aplica su RBAC. `read-cypher` y Text2Cypher no son
   fronteras. Detalle en el post 9.

## Diagramas (cinco a siete)

1. The map.
2. Capas de acceso.
3. Mismo grafo, dos roles.
4. Matriz GRANT y DENY (puede ser tabla en vez de diagrama).
5. Planos de Aura.
6. Flujo de auditoría (`architecture-beta`).
7. Esquema como contrato.

## Traps

DENY que se cree deshacer con un GRANT; "no lo vi" leído como "no existe"; PBAC con una propiedad
que el usuario puede cambiar; PBAC que falla abierto; ABAC por ausencia de etiqueta; ABAC que no
quita roles dados por RBAC; `query.log` con PII; retención de logs en Aura dada por hecha; CMK
elegida después; granularidad fina sin medir su costo.

## Decisions

Roles por RBAC o por ABAC; PII en nodos aparte o propiedades con PBAC; base por inquilino o labels;
auditoría a Cloud Logging o al SIEM directo.

## Ya en el blog

`dama-dmbok-data-governance`, `knowledge-catalog-vs-ontologies`,
`enterprise-graph-mcp-architecture-gcp`, `bank-grade-agent-security-iam-gateways` (verificar que
exista con `ls`).
