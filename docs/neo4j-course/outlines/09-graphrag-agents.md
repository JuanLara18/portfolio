# Post 9: GraphRAG and Agents on Neo4j

- **Slug**: `neo4j-graphrag-and-agents`
- **Archivo**: `front/public/blog/posts/field-notes/neo4j-graphrag-and-agents.md`
- **Fecha**: 2029-05-31
- **Título**: "GraphRAG and Agents on Neo4j: What Works, What Is Announced"
- **Tags**: `["Neo4j", "GraphRAG", "RAG", "Agents", "MCP", "Vector Databases", "Knowledge Graphs", "GCP", "Google ADK", "Enterprise AI", "Banking"]`
- **Notas**: F (ideas 1, 4 a 6, 10 a 12; trampas), D (10), G (4, 8, 9).
- **Lugar en la serie**: noveno. Enlaza 1 a 8.
- **Verificación**: en local, el índice vectorial y la cláusula `SEARCH` del caso (vectores de
  juguete de 16 dimensiones: decirlo, sirven para la sintaxis, no para juzgar calidad), el puente
  `Chunk`-`MENTIONS`-`Product`-cuentas (recuperar por vector y luego recorrer: el patrón
  VectorCypher en Cypher puro), y una plantilla Cypher parametrizada como herramienta segura. El
  paquete `neo4j-graphrag`, Aura Agent y el servidor MCP no corren aquí: código de la
  documentación, marcado.

## Lo que el lector podrá decidir

1. Qué retriever usar para cada tipo de pregunta.
2. Por qué puerta exponer el grafo a agentes (Aura Agent, MCP oficial, herramientas propias).
3. Cómo asegurar el acceso de un agente y cómo medir si GraphRAG ayuda.

## Ideas

1. **One map: two retriever families and an agent that chooses.** Los `*Cypher` (buscar por
   significado, luego recorrer) y Text2Cypher (traducir la pregunta a consulta); `ToolsRetriever`
   deja que un LLM elija. Versión del paquete según la nota (1.24.0). Dibujo: árbol de decisión
   del retriever.
2. **The lexical graph and the domain graph.** `Document`, `Chunk`, `NEXT_CHUNK` frente a las
   entidades; el chunk permite volver del dato a la evidencia. En el caso: `Chunk`-`MENTIONS`-
   `Product`. Consulta probada: buscar el chunk más cercano y recorrer a productos y cuántas
   cuentas los tienen. Dibujo: los dos grafos y el puente.
3. **Vector search is a Cypher clause.** `SEARCH ... IN (VECTOR INDEX ... FOR ... WHERE ...
   LIMIT k) SCORE AS s`, Cypher 25, GA en 2026.02 (preview en 2026.01); el `WHERE` filtra dentro
   del índice (k resultados reales); las propiedades filtrables se declaran en el índice; el
   `WHERE` interno es restringido. Mostrar la consulta del caso con su resultado real. Dibujo:
   filtro dentro frente a filtro después.
4. **Building the graph with LLMs.** `SimpleKGPipeline`: modos de esquema, la resolución de
   entidades exacta por label y `name` (punto de partida, no solución para un banco; enlazar el
   post 3 para resolución seria). Enlazar `/blog/populating-knowledge-graph-llms-banking`.
5. **Three doors for agents.** Aura Agent (GA; herramientas Cypher Template, Similarity Search y
   Text2Cypher, todas de solo lectura; REST y MCP; los agentes corren en `europe-west1` sin
   opción de región; agentes externos cobrados por hora, internos gratis; no en VDC), el servidor
   MCP oficial `neo4j/mcp` (v2.x, cambios incompatibles en 2.0.0; `get-schema`, `read-cypher`,
   `write-cypher`, `list-gds-procedures`; HTTP con credenciales por petición), y herramientas
   propias con plantillas Cypher detrás de tu gateway. Integraciones Google confirmadas por
   Google: Gemini Enterprise y Gemini CLI; ADK y Agent Engine solo en material de Neo4j: decirlo.
   Dibujo: `architecture-beta` del mismo agente con tres puertas.
6. **The database role is the boundary.** `read-cypher` se apoya en `EXPLAIN` y procedimientos
   mal clasificados pueden saltarlo; Text2Cypher es último recurso en producción; plantillas
   parametrizadas y un usuario con rol de solo lectura sobre el subgrafo (post 5). Lo oculto
   desaparece en silencio: un agente puede concluir "no existe".
7. **Agent memory in a graph.** Corto plazo, largo plazo y razonamiento; bitemporalidad en
   Graphiti (los hechos se invalidan, no se borran); `neo4j-agent-memory` es Labs beta. Enlazar
   `/blog/graph-memory-temporal-agents-graphiti-cognee`.
8. **GraphRAG does not win by default.** Han et al. (arXiv 2502.11371): complementarios; Xiang
   et al. (arXiv 2506.05690): a menudo peor que RAG simple, mejor en multi salto y resumen global.
   Local frente a global (comunidades). Medir con un conjunto propio de preguntas. Las cifras de
   proveedor se dicen como tales.

## Diagramas (cinco a siete)

1. The map. 2. Árbol del retriever. 3. Grafo léxico, grafo de dominio y puente. 4. Filtro dentro
del índice. 5. Tres puertas (`architecture-beta`). 6. Local y global (opcional).

## Traps

"GraphRAG siempre gana"; esquema libre en la extracción; resolución por nombre exacto; filtrar
permisos después del vector; `read-cypher` como frontera; Text2Cypher sin red; MCP de Labs o de
Graphiti expuesto; Aura Agent ignorando la región de cómputo; memoria que aprende cosas falsas;
cifras de proveedor como evidencia.

## Decisions

Retriever por pregunta; puerta para agentes; dónde viven los permisos; cómo evaluar.

## Ya en el blog

`ontology-grounded-rag-chunks-in-nodes`, `ontology-to-agent-toolbox`,
`graph-memory-temporal-agents-graphiti-cognee`, `graph-layer-in-production-mcp-build-vs-buy`,
`enterprise-graph-mcp-architecture-gcp`, `populating-knowledge-graph-llms-banking`,
`rag-advanced-patterns`.
