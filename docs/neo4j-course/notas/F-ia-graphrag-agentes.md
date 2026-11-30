# Frente F. IA sobre el grafo: capa semántica, ontologías, GraphRAG, agentes

Fecha de la investigación: 2026-11-28. Todo lo que sigue sale de páginas leídas ese día.
Advertencia general sobre fechas: varias páginas de neo4j.com muestran en el metadato una fecha
distinta de la que dice la firma (por ejemplo, el post de Aura Agent firma 3 feb 2026 y el
metadato dice 25 nov 2026). En estas notas se usa la fecha de la firma y se marca la duda.

## 1. Fuentes revisadas

| URL | Qué es | Versión o fecha de lo que describe |
|---|---|---|
| https://graphacademy.neo4j.com/courses/ | Catálogo de GraphAcademy (19 cursos entre AI, MCP, memoria y talleres) | leído 2026-11-28 |
| https://graphacademy.neo4j.com/courses/genai-fundamentals | Curso "Neo4j & GenerativeAI Fundamentals" (el antiguo "LLM Fundamentals"), 120 min | vigente |
| https://graphacademy.neo4j.com/courses/llm-knowledge-graph-construction | "Building Knowledge Graphs with LLMs", 60 min, usa LLM Graph Builder | vigente |
| https://graphacademy.neo4j.com/courses/genai-graphrag-python | "Constructing Knowledge Graphs with Neo4j GraphRAG for Python", 120 min, avanzado | vigente |
| https://graphacademy.neo4j.com/courses/genai-mcp-neo4j-tools | "Developing with the Neo4j MCP Server", 120 min | vigente |
| https://graphacademy.neo4j.com/courses/aura-agents | "Building Agents in Neo4j Aura", 120 min | vigente |
| https://graphacademy.neo4j.com/courses/genai-context-graphs | "Context Graphs: Agent Memory with Neo4j", 150 min | vigente |
| https://neo4j.com/docs/neo4j-graphrag-python/current/ | Docs de `neo4j-graphrag` | PyPI 1.24.0 subida 2026-11-10 (https://pypi.org/pypi/neo4j-graphrag/json) |
| https://neo4j.com/docs/neo4j-graphrag-python/current/user_guide_rag.html | Guía de retrievers | idem |
| https://neo4j.com/docs/neo4j-graphrag-python/current/user_guide_kg_builder.html | Guía de `SimpleKGPipeline` | idem |
| https://neo4j.com/docs/cypher-manual/25/clauses/search | Cláusula `SEARCH` | Neo4j 2026.01 en adelante |
| https://neo4j.com/blog/genai/vector-search-with-filters-in-neo4j-v2026-01-preview/ | Filtros dentro del índice vectorial | preview en 2026.01, GA en 2026.02 |
| https://neo4j.com/docs/cypher-manual/current/values-and-types/vector/ | Tipo `VECTOR` | manual actual |
| https://neo4j.com/blog/agentic-ai/neo4j-launches-aura-agent/ | Aura Agent GA | firma 2026-02-03 |
| https://neo4j.com/docs/aura/aura-agent/ | Docs de Aura Agent | vigente |
| https://github.com/neo4j/mcp y https://github.com/neo4j/mcp/releases | Servidor MCP oficial | v2.1.2 del 23 nov 2026 |
| https://github.com/neo4j-contrib/mcp-neo4j | Servidores MCP de Labs (cypher, memory, aura, data-modeling) | sin versión en la página |
| https://neo4j.com/blog/news/knowledge-layer-agentic-systems-google-cloud/ | Neo4j y Gemini Enterprise, ADK, memory | firma 2026-04-15 |
| https://neo4j.com/blog/graph-database/from-agents-to-analytics-whats-new-from-neo4j-on-google-cloud/ | Resumen de anuncios en Google Cloud Next | firma 2026-04-22 |
| https://neo4j.com/blog/developer/building-a-neo4j-graph-agent-for-gemini-enterprise/ | Arquitectura Cloud Run + ADK + A2A | firma 2026-04-15 |
| https://github.com/neo4j-labs/agent-memory | `neo4j-agent-memory` | Python 0.8.0, TS 0.6.0 (Labs, Beta) |
| https://github.com/neo4j-labs/llm-graph-builder | LLM Knowledge Graph Builder | Labs, sin versión |
| https://neo4j.com/blog/news/neo4j-context-engine/ y https://neo4j.com/press-releases/neo4j-context-engine/ | Context Engine | 2026-10-19 y 2026-10-20 (hay dudas de fecha), private preview |
| https://neo4j.com/blog/agentic-ai/enterprise-knowledge-layer/ | Posición de Neo4j sobre "knowledge layer" | firma 2026-07-20 |
| https://neo4j.com/blog/genai/build-a-semantic-layer-from-gcp-with-neocarta/ | Neocarta sobre BigQuery y Knowledge Catalog | firma 2026-06-11, Neocarta v0.7.0 |
| https://neo4j.com/blog/genai/the-payload-the-semantic-layer-memory-and-the-loop-that-fills-it/ | "Authored vs earned", Meta Knowledge Graph | firma 2026-08-10 |
| https://neo4j.com/blog/agentic-ai/how-a-neo4j-semantic-layer-makes-your-text-to-sql-agent-smarter-and-cheaper/ | Demo text-to-SQL con grafo | firma 2026-05-06 |
| https://neo4j.com/labs/neosemantics/ | n10s | Labs |
| https://microsoft.github.io/graphrag/ | Microsoft GraphRAG | docs vigentes |
| https://arxiv.org/abs/2502.11371 | Han et al., "RAG vs. GraphRAG: A Systematic Evaluation and Key Insights" | v1 feb 2025, v4 7 nov 2026 |
| https://arxiv.org/html/2506.05690v3 | Xiang et al., "When to use Graphs in RAG" (GraphRAG-Bench), ICLR 2026 | solo vía resultado de búsqueda |
| https://neo4j.com/blog/genai/graphrag-manifesto/ | Posición de Neo4j sobre GraphRAG | firma 2024-07-11 |
| https://github.com/getzep/graphiti y https://arxiv.org/abs/2501.13956v1 | Graphiti y el paper de Zep | paper ene 2025 |
| https://docs.mem0.ai/open-source/features/graph-memory | Graph memory de mem0 | vía búsqueda |
| https://docs.cloud.google.com/knowledge-catalog/docs/transition-dataplex-universal-catalog | Transición Dataplex a Knowledge Catalog | 2026-04-10 según resultado de búsqueda |
| https://www.alation.com/blog/living-ontologies-enterprise-ai/ , https://atlan.com/know/ai-agent/ontology/ontology-ai-grounding.md | Críticas y matices sobre ontologías (de proveedores) | solo vía búsqueda |

## 2. Ideas esenciales

1. **Hay un solo mapa de la IA sobre el grafo: dos retrievers y un agente que elige.**
   En `neo4j-graphrag` los retrievers son `VectorRetriever`, `VectorCypherRetriever`,
   `HybridRetriever`, `HybridCypherRetriever`, `Text2CypherRetriever` y `ToolsRetriever`
   (un LLM escoge qué herramienta ejecutar, y puede ser varias o ninguna). La distinción útil:
   los `*Cypher` hacen "buscar por significado, luego recorrer el grafo"; Text2Cypher hace
   "traducir la pregunta a una consulta". Fuente: user_guide_rag.

2. **El grafo léxico y el grafo de dominio son dos cosas.** `SimpleKGPipeline` produce
   `Document` y `Chunk` (con `NEXT_CHUNK` y `FROM_DOCUMENT`) más las entidades extraídas.
   El chunk es lo que permite volver del dato a la evidencia. El curso de LLM Graph Builder
   enseña a trazar una entidad hasta el chunk de origen para auditar la extracción.
   Fuentes: user_guide_kg_builder, curso llm-knowledge-graph-construction.

3. **El esquema decide la calidad de la extracción.** Modos de `SimpleKGPipeline`: `EXTRACTED`
   (por defecto: el LLM propone el esquema una vez y se aplica a todos los chunks) o `FREE`
   (sin esquema). Con esquema explícito hay `node_types`, `relationship_types` y `patterns`
   (tripletas), más reglas de poda (`additional_*`) y restricciones `EXISTENCE`. La
   resolución de entidades viene activada y solo une nodos con la misma etiqueta y el mismo
   `name`, o sea exacta. Para un banco eso es un punto de partida, no una solución.
   Fuente: user_guide_kg_builder.

4. **La búsqueda vectorial ya es parte de Cypher.** Desde Neo4j 2026.01 la forma preferida es
   la cláusula `SEARCH ... IN (VECTOR INDEX ... FOR ... WHERE ... LIMIT k) SCORE AS s`, solo
   en Cypher 25. El `WHERE` interno filtra dentro del índice, no después, así que se obtienen
   k resultados reales y no menos. Las propiedades filtrables se declaran al crear el índice.
   El `WHERE` interno es una versión restringida (hay `AND`, no `OR`). Esto es lo que habilita
   permisos, tenant o fecha como filtro de recuperación. Fuentes: manual `SEARCH` y blog de
   filtros.

5. **Aura Agent es el camino corto de "grafo a agente" y tiene tres herramientas.** Cypher
   Template (consulta parametrizada, para preguntas predecibles), Similarity Search (vector
   y opcionalmente un Cypher de recorrido) y Text2Cypher (último recurso; los propios docs
   piden cautela en producción). Todas de solo lectura. Se publica como REST o como servidor
   MCP con OAuth. Fuentes: docs de Aura Agent, curso aura-agents. Para un banco, dato
   duro: los agentes corren en Bélgica (`europe-west1`) y no se puede cambiar.

6. **MCP es la forma de exponer el grafo a cualquier agente.** Hay dos familias. El servidor
   oficial `neo4j/mcp` (Go, herramientas `get-schema`, `read-cypher`, `write-cypher`,
   `list-gds-procedures`, modo solo lectura, v2.1.2 el 23 nov 2026, HTTP con credenciales por
   petición desde la v2.0.0). Y los de Labs `mcp-neo4j-*` (cypher, memory, aura, data-modeling),
   "no soportados por el equipo de producto", sin SLA. Los cursos aún usan `mcp-neo4j-cypher`.
   Fuentes: repos y página de releases.

7. **Capa semántica tiene dos significados que hay que separar.** Neo4j lo dice así:
   una capa semántica de BI (Looker, dbt, Power BI) define cómo se calculan las métricas, y
   una métrica es "un átomo" sin relaciones entre entidades ni reglas de negocio. La
   "knowledge layer" de Neo4j son tres partes: ontología, datos de grounding y memoria con
   trazas de decisión. Fuente: enterprise-knowledge-layer. Es posición de proveedor; el post
   de Forrester citado por búsqueda dice que los términos se volvieron casi intercambiables.

8. **Para datos analíticos, la capa semántica en el grafo es metadatos, no copias.** Neocarta
   (Labs) construye un grafo Database, Schema, Table, Column, más Glossary, Category,
   BusinessTerm (etiquetados con `TAGGED_WITH`), a partir de BigQuery, del glosario de
   Knowledge Catalog (ex Dataplex) y de los query logs. El agente busca por significado en el
   grafo y luego ejecuta SQL en BigQuery: "find first, then fetch". Fuentes: post de Neocarta
   y "The payload".

9. **"Authored vs earned".** La capa semántica la escriben personas y cambia cuando cambia la
   plataforma de datos; la memoria la escriben los agentes y debe pasar controles antes de
   volverse durable. El control automático detecta contradicciones y duplicados, no verdad.
   Fuente: "The payload". Es la frontera de propiedad más limpia que encontré entre
   ontología/capa semántica (humanos) y memoria (agentes).

10. **La memoria de agente tiene tres tipos y todos caben en un grafo.** Corto plazo
    (cadena `FIRST_MESSAGE`, `NEXT_MESSAGE`), largo plazo (entidades y hechos, modelo POLE+O)
    y razonamiento (trazas de decisión y llamadas a herramientas, auditables).
    `neo4j-agent-memory` (Labs, Beta) trae integración con ADK (`Neo4jMemoryService`).
    Graphiti añade modelo bitemporal: los hechos se invalidan, no se borran. Fuentes: curso
    context-graphs, repo agent-memory, repo Graphiti.

11. **GraphRAG no es superior por defecto.** El estudio sistemático de Han et al. concluye
    que RAG y GraphRAG son complementarios, cada uno mejor en tareas distintas, y propone
    selección e integración. El paper de Xiang et al. dice que GraphRAG con frecuencia rinde
    peor que RAG simple en tareas reales, y que ayuda en razonamiento multi-salto y en
    resumen global. La posición de Neo4j (2024) es que GraphRAG "reemplazará" a RAG
    vectorial; la evidencia que cita es mayormente de terceros ligados a Neo4j.
    Fuentes: arXiv 2502.11371, arXiv 2506.05690, graphrag-manifesto.

12. **Local y global son dos modos con costos distintos.** En Microsoft GraphRAG: se extraen
    entidades, relaciones y claims por TextUnit, se agrupa con Leiden y se resumen las
    comunidades de abajo hacia arriba. Global Search responde preguntas de todo el corpus con
    esos resúmenes; Local Search abre el vecindario de una entidad; DRIFT mezcla ambos. El
    costo está en el indexado (LLM sobre todo el corpus). Fuente: docs de GraphRAG.
    El LLM Graph Builder de Neo4j ofrece modos de chat "global vector" y "entity vector".

## 3. Lo nuevo y lo anunciado

Etiquetas: GA, preview (público o privado), anunciado.

| Elemento | Estado | Fecha y versión | Fuente |
|---|---|---|---|
| Aura Agent | GA, gratis febrero 2026, luego 0,35 USD por hora de agente para agentes públicos | firma 2026-02-03; Free, Professional y Business Critical | blog Aura Agent |
| Aura Agent: LLM y embeddings | Gemini Flash 2.5 como LLM de ejecución, Gemini Flash afinado para text-to-query, embeddings de Vertex AI (`gemini-embedding-001`, `text-embedding-005`, `text-multi-lingual-embedding-002`) | feb 2026 | blog Aura Agent |
| Aura Agent evaluación | Datasets de hasta 50 preguntas; métricas Accuracy, Relevance, Grounding, Tool trajectory, Latency | docs vigentes | docs Aura Agent |
| `SEARCH` para índices vectoriales | GA: preview en 2026.01, GA en 2026.02 | Cypher 25 | blog filtros |
| `SEARCH` para índices full-text | Documentado desde 2026.09 | Cypher 25 | manual `SEARCH` |
| `IN` en el `WHERE` de `SEARCH` | desde 2026.06 | | manual `SEARCH` |
| Procedimientos `db.index.vector.queryNodes` y `queryRelationships` | Deprecados en 2026.04 a favor de `SEARCH` (según un resultado de búsqueda, no leído en la fuente) | | búsqueda sobre notas de versión |
| Tipo `VECTOR` | Disponible; dimensión máxima 4096; requiere formato block (por defecto en Aura); no se puede almacenar en Community Edition; drivers 6.0 o posteriores | manual actual | manual del tipo |
| Servidor MCP oficial `neo4j/mcp` | v2.0.0 (28 oct 2026) con cambios incompatibles: endpoint `/db/{databaseName}/mcp`, `NEO4J_MCP_HTTP_ALLOWED_URIS` obligatorio. La página no dice "GA" | v2.1.2 (23 nov 2026) | releases |
| Neo4j AI Agent en la consola de Gemini Enterprise | "Now available" | firma 2026-04-22 | post de Google Cloud |
| Extensión de Gemini CLI, integración Pub/Sub, Application Design Center | Disponibles | abr 2026 | idem |
| Aura Graph Analytics en notebooks de BigQuery | Descrito, sin estado de lanzamiento | abr 2026 | idem |
| `neo4j-agent-memory` | Labs, Beta; Python 0.8.0, TS 0.6.0; sin garantías | | repo |
| Neocarta | Labs, "desarrollo rápido"; demo con v0.7.0; las partes de feedback y memoria de la arquitectura de referencia no estaban implementadas | jun 2026 | post Neocarta |
| Meta Knowledge Graph | Descrito en un post; consolidación de orden superior y olvido "aún no implementados" | ago 2026 | "The payload" |
| Context Engine | **Private preview**, sin fecha de GA, sin clientes nombrados. Seis capas de ontología de negocio, Context Studio, Memory and Learning | 2026-10-19/20 | blog y press release |
| NODES 2026 | Conferencia virtual del 12 nov 2026, tema "Engineering better intelligence". No logré leer qué se anunció | | resultado de búsqueda |
| n10s (neosemantics) | Labs. Solo Neo4j autogestionado CE y EE; no está en Aura | | página de Labs |
| Graph memory de mem0 con Neo4j | Según los docs oficiales, retirado del SDK open source y pasado a la Platform; páginas viejas aún muestran la configuración con Neo4j | | docs de mem0 (vía búsqueda) |
| Dataplex Universal Catalog renombrado Knowledge Catalog | 10 abr 2026; APIs, CLI e IAM conservan el prefijo `dataplex` | | docs Google (vía búsqueda) |

Nota para el curso: la capa de "ontología y agentes" de Neo4j (Context Engine) es hoy
anuncio y preview privado. Lo que se puede usar y operar hoy: `neo4j-graphrag`, `SEARCH`,
Aura Agent, MCP oficial, Labs (Neocarta, agent-memory, LLM Graph Builder, n10s).

## 4. Decisiones y trade-offs

| Decisión | Opciones | Cuándo cada una |
|---|---|---|
| Cómo recuperar | Vector solo; `VectorCypher`; `Hybrid` (vector más full-text); Text2Cypher | Vector para búsqueda semántica pura; `VectorCypher` cuando la respuesta vive a un salto del chunk; Hybrid cuando hay identificadores o términos exactos (nota: los retrievers híbridos no admiten filtros, según la guía); Text2Cypher para preguntas analíticas abiertas |
| Cómo exponer el grafo a un agente | Aura Agent; MCP oficial; MCP propio con `ToolsRetriever` o FastMCP; Toolbox for Databases | Aura Agent si el grafo está en Aura y vale la región Bélgica; MCP oficial para exploración y consultas; herramientas propias, con plantillas Cypher, cuando hay datos regulados y se necesita control fino de permisos |
| Esquema de extracción | `FREE`; `EXTRACTED`; esquema explícito con patrones | Explícito en producción (el curso muestra que la primera extracción libre es ruidosa); `EXTRACTED` para explorar |
| Dónde viven las ontologías | n10s sobre Neo4j autogestionado; esquema propio en el grafo; ontología fuera del grafo (OWL en repositorio) más proyección | n10s si se necesita importar OWL/RDF y validar con SHACL y se acepta no usar Aura; el resto si el grafo es de propiedades y la ontología es contrato de modelado |
| Memoria de agente | `neo4j-agent-memory`; Graphiti sobre Neo4j; memoria vectorial simple; la que da el framework | Simple si el agente solo necesita recordar preferencias; temporal (Graphiti) si los hechos cambian y se audita su validez; ambas son piezas de comunidad o Labs |
| GraphRAG global (comunidades) | Microsoft GraphRAG; modo global del LLM Graph Builder; no hacerlo | Solo si hay preguntas de síntesis de todo el corpus; el costo de indexar es alto y los números de win rate de resumen vienen de LLM-as-judge con sesgos documentados |
| Dónde corre el LLM | Gemini vía Vertex (Aura Agent y neo4j-graphrag con extra `google`); otro | En GCP, Vertex AI. `VertexAILLM` tiene salida estructurada en `SimpleKGPipeline` |

## 5. Trampas

1. **"GraphRAG siempre gana".** No: depende de la tarea (idea 11). Alternativa: medir con un
   conjunto propio de preguntas, partiendo de vector RAG como línea base y añadiendo grafo
   donde fallen las preguntas multi-salto. Aura Agent ya trae un módulo de evaluación para
   esto (50 preguntas, trayectoria de herramientas).
2. **Dejar el esquema libre.** El curso de Graph Builder lo dice: la primera extracción es
   ruidosa. Alternativa: patrones de tripletas, poda y `EXISTENCE`.
3. **Resolución de entidades por nombre exacto.** La que trae `SimpleKGPipeline` por defecto
   une solo mismo label y mismo `name`. Alternativa: estrategias propias (el curso de GraphRAG
   Python dedica un tema), y el post del blog de banca con SHACL y resolución.
4. **Text2Cypher en producción sin red.** Los docs de Aura Agent lo dejan como último recurso.
   El benchmark de Neo4j usa BLEU y `ExactMatch`, métrica que los propios autores llaman
   muy sensible; el modelo afinado se presenta como investigación, no como listo para
   producción (blog de benchmark, vía búsqueda). Alternativa: Cypher Templates para lo
   predecible.
5. **Filtrar permisos después de la búsqueda vectorial.** Puede devolver menos de k. Alternativa:
   `SEARCH ... WHERE` con la propiedad declarada en el índice, o sobre-pedir y filtrar.
6. **Creer que el servidor `read-cypher` es una frontera de seguridad.** El README avisa que
   procedimientos o funciones personalizados mal clasificados como solo lectura pueden
   saltarse la comprobación. Alternativa: usuario de base de datos con rol de solo lectura
   (ver frente D) además del modo de solo lectura del servidor.
7. **Exponer el MCP de Graphiti o el de Labs a una red no confiable.** El `mcp_server` de
   Graphiti es referencia, sin autenticación ni defensa contra prompt injection. Los de
   `mcp-neo4j` no tienen SLA. Alternativa: servidor propio detrás de IAP/OAuth en Cloud Run
   (ver "Ya en el blog").
8. **Confundir capa semántica de BI con capa de conocimiento.** Un diagrama de métricas no
   contiene relaciones ni reglas. Alternativa: usar LookML/dbt para métricas y el grafo para
   entidades, relaciones y políticas, y enlazarlos (idea 7).
9. **Ontología como proyecto que nunca termina.** Crítica de Alation (proveedor): sirven en
   dominios que cambian despacio y en empresas dinámicas son un pasivo sin mantenimiento
   continuo. Alternativa: ontología pequeña, versionada, con dueño de dominio (Neo4j propone
   propiedad federada: dominios dueños del significado, plataforma dueña del sustrato).
10. **Tomar las cifras de los posts de Neo4j como evidencia.** El demo text-to-SQL: tres
    preguntas, un dataset, 10 corridas cada una, firma del propio proveedor; la mejora de
    exactitud de la tabla es de unos 8 a 9 puntos aunque el texto dice 10. La cifra de
    "3x" de data.world en el manifiesto convive con una imagen que dice 54,2 %. Úsense como
    ilustración, no como prueba.
11. **Memoria que aprende cosas falsas.** El filtro de "The payload" detecta conflictos, no
    verdad. Alternativa: revisión humana para hechos de usuario, y no consolidar errores
    transitorios.
12. **Depender de Labs en el camino crítico.** n10s, Neocarta, agent-memory, LLM Graph
    Builder, `mcp-neo4j-*` son Labs: sin soporte de producto, sin compatibilidad garantizada.
    Alternativa: usarlos como andamio y aislar detrás de una interfaz propia.

## 6. En GCP

- **Modelos.** `neo4j-graphrag` soporta Vertex AI vía el extra `google` (LLM) y salida
  estructurada con `VertexAILLM`; la página no confirma un embedder de Vertex (Aura Agent sí
  usa embeddings de Vertex). Graphiti soporta Gemini para LLM, embeddings y reranking, y
  avisa que modelos pequeños suelen fallar en producir esquemas válidos.
- **Agentes.** Patrón documentado por Neo4j (firma 2026-04-15): dos servicios de Cloud Run,
  uno con el binario del MCP oficial en HTTP (credenciales en Secret Manager) y otro con un
  agente ADK servido por A2A; la Agent Card se pega en Gemini Enterprise ("Custom agent via
  A2A"). Autenticación con Bearer de Google verificado contra tokeninfo; un contador de
  tokens por usuario en una base Neo4j aparte. Las advertencias del propio post: sesiones en
  memoria que no persisten, guardarraíles con regex frágiles, inconsistencias en el
  código. Existe también un codelab de Google, "Building GraphRAG Agents with ADK"
  (https://codelabs.developers.google.com/neo4j-adk-graphrag-agents), y soporte de Neo4j en
  MCP Toolbox for Databases.
- **ADK memory.** `neo4j-agent-memory[google-adk]` ofrece `Neo4jMemoryService`.
- **BigQuery y catálogo.** Neocarta lee metadatos de esquema de BigQuery, el
  glosario de Knowledge Catalog y los query logs de BigQuery, y expone un MCP; el agente usa
  además el MCP remoto de BigQuery para ejecutar el SQL. Aura Graph Analytics en notebooks
  de BigQuery se describe para modelar en sitio sin ETL, sin estado de lanzamiento.
- **Pub/Sub.** Integración listada en la consola de Google Cloud (abr 2026).
- **Residencia.** Aura Agent: siempre `europe-west1` (Bélgica). Un banco con requisitos de
  residencia debe revisarlo antes de recomendarlo. Para Vertex y Gemini Enterprise, el LLM
  de Aura Agent es Gemini en esa región (el post no dice más).
- **Qué no encontré.** Ningún anuncio de Google (no de Neo4j) que confirme estas
  integraciones; todo viene de Neo4j. Ver Huecos.

## 7. Dibujos candidatos

1. **La pila en capas** (la de "Mapa de capas"): fuentes, catálogo, ontología/esquema, grafo,
   recuperación, agentes, con flechas de "quién escribe" y "quién lee".
2. **Los dos grafos de GraphRAG:** grafo léxico (Document, Chunk, `NEXT_CHUNK`) a la
   izquierda y grafo de dominio a la derecha, unidos por una relación de extracción (nombre a definir); la flecha de
   auditoría de entidad a chunk.
3. **Árbol de decisión del retriever:** pregunta con identificador exacto, semántica,
   multi-salto, analítica abierta, global; cada hoja con su retriever.
4. **Un `SEARCH` con filtro dibujado:** índice como rejilla de vectores, la máscara del
   `WHERE` aplicada dentro frente a post-filtro que pierde resultados.
5. **Mismo agente, tres puertas:** Aura Agent (REST y MCP), MCP oficial, herramientas
   propias; qué lleva cada puerta (solo lectura, auth, región).
6. **Authored vs earned:** dos carriles sobre el mismo grafo, con el filtro de contradicción
   entre el carril de memoria y el durable.
7. **Local vs global en Microsoft GraphRAG:** pirámide de comunidades de Leiden con
   resúmenes; local entra por una entidad, global por la cima.

## 8. Ejemplos y casos

Cypher verificado contra el manual (cláusula `SEARCH`, Neo4j 2026.01 o posterior, Cypher 25):

```cypher
CYPHER 25
MATCH (d)
SEARCH d IN (
  VECTOR INDEX documentIndex
  FOR $query_vec
  WHERE d.author = 'Alice'
  LIMIT $top_k
) SCORE AS score
RETURN d, score
```

El `WHERE` interno solo admite un subconjunto de predicados, y `author` debe haberse
declarado como propiedad filtrable al crear el índice. Fuente: blog de filtros y manual.

Esbozo de recuperación con grafo (Python, `neo4j-graphrag`): `VectorCypherRetriever` con un
`retrieval_query` que, desde el chunk encontrado, sube al `Document` y baja a las entidades.
La forma general viene de la guía de retrievers; el Cypher concreto depende del modelo y
no lo he verificado aquí.

Casos con fuente:

- Neo4j afirma que sobre datos de HR en PostgreSQL (44 KB de YAML, unas 50 tablas), el
  agente con grafo usó unos 1.800 a 7.300 tokens frente a unos 18.000 del agente con YAML y
  tuvo exactitud de ~98 % y ~94 % frente a ~90 % y ~85 % en las dos preguntas complejas.
  Tres preguntas, 10 corridas, un dataset, vendor. Fuente: post text-to-SQL.
- Zep reporta 94,8 % frente a 93,4 % de MemGPT en Deep Memory Retrieval y mejoras de hasta
  18,5 % con 90 % menos latencia en LongMemEval; cifras de los autores. Evaluaciones
  independientes posteriores se describen como menos favorables en algunos escenarios (solo
  vía resumen de búsqueda, sin leer). Fuente: arXiv 2501.13956.
- LinkedIn, según el manifiesto de Neo4j: reducción de 28,6 % en el tiempo mediano de
  resolución de incidencias. Cifra de tercero citada por proveedor.

## 9. Ya en el blog

Posts existentes en `front/public/blog/posts/` (solo encabezados leídos). El curso enlaza,
no repite.

- `research/ontology-grounded-rag-chunks-in-nodes`: comparación de seis variantes de
  recuperación, el "acantilado" de los chunks, nodo con chunks incrustados, recuperador de
  árbol de Steiner con premios, cuándo falla. Cubre el argumento "los chunks en nodos pesan
  más que la ontología".
- `field-notes/ontology-to-agent-toolbox`: la ontología como plano de las herramientas del
  agente: tres niveles (herramienta monolítica, por dominio, Cypher con guardarraíles),
  ciclo de vida y acceso diferenciado.
- `field-notes/populating-knowledge-graph-llms-banking`: pipeline de extracción con LLM en
  un caso hipotecario: prompt, parseo y reparación, compuerta SHACL, resolución de entidades,
  `MERGE` idempotente, tres modos de falla, métricas.
- `field-notes/graph-memory-temporal-agents-graphiti-cognee`: memoria vs contexto vs RAG,
  grafos temporales, Graphiti, Cognee, cuándo la memoria en grafo justifica su costo.
- `field-notes/graph-layer-in-production-mcp-build-vs-buy`: MCP como capa de servicio,
  local vs hospedado, frescura, modelo de costos, build vs buy, servidor MCP mínimo.
- `field-notes/enterprise-graph-mcp-architecture-gcp`: Cloud Spanner Graph, Dataplex y
  servidores MCP transversales en Cloud Run: transporte, sesiones, costos y modos de falla.
  Ojo: usa Spanner Graph, no Neo4j; el curso debe aclarar la diferencia de motor.
- `field-notes/knowledge-catalog-vs-ontologies`: Knowledge Catalog frente a ontologías,
  comparación, híbrido de referencia, antipatrones y árbol de decisión.
- `field-notes/lookml-semantic-layer-data-modeling`: qué es una capa semántica de BI, LookML,
  panorama de herramientas.
- `field-notes/apache-ossie-open-semantic-stack`: ontología, modelo semántico y contratos de
  datos como pila abierta, con cómo la usa un agente.

Consecuencia para el curso: lo nuevo que aportaría este frente es la parte específica de
Neo4j (retrievers de `neo4j-graphrag`, `SEARCH`, Aura Agent, MCP oficial, Context Engine y
Neocarta como posición de Neo4j) y el mapa de capas, no la teoría de ontologías ni de memoria.

## 10. Huecos

- No leí los lessons individuales de GraphAcademy, solo las páginas de curso con módulos y
  lecciones; las ideas clave salen de esos resúmenes.
- No confirmé qué se anunció en NODES 2026 (12 nov 2026) ni el estado actual del Context
  Engine más allá de private preview. Hay un PDF de la "Neo4j AI Product Keynote July 2026"
  (https://go.neo4j.com/rs/710-RRC-335/images/Neo4j%20AI%20Product%20Keynote%20July%202026.pdf)
  que no abrí.
- Sin fuente de Google que confirme la integración de Neo4j en la consola de Gemini
  Enterprise, ni cuál es el estado (GA o preview) del agente de Neo4j allí. El post de
  Neo4j dice "now available" y no más.
- No verifiqué en notas de versión oficiales la deprecación de `db.index.vector.queryNodes`
  en 2026.04 ni la afirmación de que `SEARCH` es GA en 2026.03; vienen de resúmenes de
  búsqueda. El blog de filtros sí confirma GA en 2026.02 para filtros en índice.
- No encontré versión ni estado "GA" del servidor MCP oficial en sus docs; solo versiones de
  releases. La página de docs de MCP no pude leer más allá de la introducción (la subpágina
  de uso dio 404).
- La página de n10s no declara compatibilidad con Neo4j 5, 2025 ni 2026. Hay que verificar
  en las releases antes de recomendarlo; y no corre en Aura.
- No verifiqué Gartner (agosto 2026 "AI context platforms", ni la predicción de capas
  semánticas universales a 2030): solo vía Neo4j y Atlan. Tampoco leí el arXiv
  2604.00555 ni el 2603.29875 ("UnWeaving the knots of GraphRAG").
- No leí el contenido de arXiv 2506.05690 (solo el resultado de búsqueda); la cifra de
  13,4 % de pérdida en Natural Questions sale de ahí.
- Sin crítica independiente (no de proveedor) del costo de mantener ontologías; las
  críticas encontradas son de Alation, Atlan y Forrester vía búsqueda.
- Estado de mem0 con Neo4j: docs contradictorios; se tomó el aviso de retirada de los docs
  oficiales vía búsqueda, sin leerlo directamente.
- Evaluación comparativa de recuperación en un banco: ninguna fuente pública.

## Mapa de capas

Pregunta: "capa semántica, ontologías, GraphRAG: dónde va cada una".

```
 6. Agentes          ADK / Gemini Enterprise / Aura Agent / otros por MCP o A2A
    dueño: equipos de producto de IA. Planifican y actúan; no guardan significado.
 5. Recuperación     neo4j-graphrag (Vector, VectorCypher, Hybrid, Text2Cypher, Tools),
                     SEARCH con filtro, Cypher Templates, servidores MCP
    dueño: ingeniería de datos e IA. Aquí vive GraphRAG: es una forma de leer, no un almacén.
 4. Grafo de conocimiento  Neo4j: dominio, léxico (Document/Chunk), memoria (corto, largo, razonamiento)
    dueño: plataforma de grafos. Guarda entidades, relaciones y trazas con permisos.
 3. Ontología/esquema      conceptos, relaciones y reglas; SHACL o restricciones; esquema de extracción
    dueño: dominios de negocio (significado) con la plataforma (formato y versión).
 2. Catálogo y capa semántica de BI   Knowledge Catalog (ex Dataplex): glosario y linaje;
                     LookML o dbt: métricas
    dueño: gobierno de datos y analítica. Definen términos y cómo se calcula cada métrica.
 1. Fuentes          BigQuery, GCS, AlloyDB, Pub/Sub, documentos
    dueño: los productos de datos.
```

Lectura:

- **Capa semántica de BI (capa 2)** responde "cómo se calcula X". **Ontología (capa 3)**
  responde "qué es X, con qué se relaciona y qué reglas aplican". **Catálogo (capa 2)**
  responde "dónde está X y quién lo gobierna". Neo4j declara que su knowledge layer ocupa
  3 y 4 y que no es un catálogo ("no es definicional; es ejecutable") ni una capa de
  métricas. Fuente: enterprise-knowledge-layer.
- **Neocarta es el puente:** copia metadatos de las capas 1 y 2 al grafo (capa 4) como
  punteros, no copias de datos, para que los agentes busquen por significado y luego
  consulten la fuente.
- **GraphRAG** es la capa 5 y puede leer dos tipos de grafo en la capa 4: léxico (para
  citar evidencia) y de dominio (para razonar entre entidades).
- **Memoria** se ubica en la capa 4 pero con otro dueño: la escriben los agentes. Regla de
  Neo4j: "la capa semántica se escribe, la memoria se gana".
- **Línea roja de gobierno:** la ontología se versiona y se aprueba por personas; los
  agentes proponen, no ratifican. El Context Engine (preview privado) intenta ofrecer esto
  como producto, con una ontología de seis capas, pero hoy no es algo que se pueda operar.
