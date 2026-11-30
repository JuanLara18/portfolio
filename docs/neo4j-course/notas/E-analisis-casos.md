# E. Análisis (GDS) y casos de uso

Nota de investigación del frente E. Fecha de consulta: 2026-11-28. Versión de referencia: GDS 2026.10.x (última release vista: 2026.10.2, 6 nov), Python client `graphdatascience` 2.4 (2.5 en preview), Cypher 25.

## 1. Fuentes revisadas

| Fuente | Qué es | Versión o fecha |
|---|---|---|
| https://graphacademy.neo4j.com/courses/ | Catálogo: 71 cursos. Los de análisis: `gds-fundamentals` (180 min), `workshop-gds` (240), `workshop-gds-python-aga` (240), `aga-fundamentals` (60), `aga-centrality` (120), `gds-shortest-paths` (60), `gds-certification` (60), `virtual-graph-snowflake` y `virtual-graph-databricks` (35), `bloom-fundamentals` (120), `aura-dashboards` (120), `aura-no-code-project` (90). No hay curso de BigQuery ni de fraude | consulta 2026-11-28 |
| https://graphacademy.neo4j.com/courses/gds-fundamentals/ | Project, Run, Write; cinco modos; proyecciones monopartitas y bipartitas; agregación de relaciones | consulta 2026-11-28 |
| https://graphacademy.neo4j.com/courses/aga-fundamentals/ | AGA desde Cypher en Aura Workspace (sesiones implícitas), desde el cliente Python y desde cualquier driver | consulta 2026-11-28 |
| https://graphacademy.neo4j.com/courses/workshop-gds-python-aga/ | Citation network (2.708 papers) y logística (Cargo 2000); Dijkstra y Yen en AGA | consulta 2026-11-28 |
| https://graphacademy.neo4j.com/courses/virtual-graph-snowflake/ | Virtual Graph sobre Snowflake con anillos de fraude sintéticos; limitaciones de patrones de hops fijos | consulta 2026-11-28 |
| https://neo4j.com/docs/graph-data-science/current/ | Manual GDS 2026.10 | 2026.10 |
| https://neo4j.com/docs/graph-data-science/current/introduction/ | Tiers y ediciones | 2026.10 |
| https://neo4j.com/docs/graph-data-science/current/common-usage/running-algos/ | Modos de ejecución | 2026.10 |
| https://neo4j.com/docs/graph-data-science/current/common-usage/memory-estimation/ | `.estimate` | 2026.10 |
| https://neo4j.com/docs/graph-data-science/current/management-ops/graph-creation/graph-project-cypher-projection/ | Cypher projection como función de agregación | 2026.10 |
| https://neo4j.com/docs/graph-data-science/current/production-deployment/neo4j-cluster/ | GDS en cluster: instancia Secondary | 2026.10 |
| https://github.com/neo4j/graph-data-science/releases | Releases 2026.03 a 2026.10.2 | 2026.10.2 |
| https://neo4j.com/docs/aura/graph-analytics/ | Aura Graph Analytics (AGA): sesiones, planes, límites | consulta 2026-11-28 |
| https://neo4j.com/docs/aura/graph-analytics/migrate-to-aga/ | Cambios de código al pasar a AGA, sesiones implícitas | consulta 2026-11-28 |
| https://neo4j.com/docs/aura/graph-analytics/alternative-deployments/ | Plugin en AuraDB Professional y AuraDS | consulta 2026-11-28 |
| https://neo4j.com/docs/graph-data-science-client/current/graph-analytics-serverless/ | Sesiones attached y standalone desde Python | client 2.4 |
| https://neo4j.com/pricing/ | Precios publicados | consulta 2026-11-28 |
| https://neo4j.com/press-releases/aura-graph-analytics/ | Lanzamiento de AGA | comunicado de 7 may 2025 (la metadata de la página dice otra fecha) |
| https://neo4j.com/blog/aura-graph-analytics/discover-rich-graph-powered-insights-in-your-bigquery-data/ | Flujo BigQuery a AGA con pandas | consulta 2026-11-28 |
| https://neo4j.com/blog/graph-database/from-agents-to-analytics-whats-new-from-neo4j-on-google-cloud/ | Novedades Neo4j en Google Cloud | 22 abr 2026 |
| https://neo4j.com/docs/gds-bigquery/current/ | Conector GDS para BigQuery | experimental |
| https://neo4j.com/blog/news/neo4j-virtual-graph-is-now-generally-available/ | Virtual Graph GA | 16 nov 2026, actualizado 23 nov |
| https://docs.cloud.google.com/bigquery/docs/graph-overview y https://cloud.google.com/blog/products/data-analytics/bigquery-graph-connecting-data-and-ai-at-scale/ | BigQuery Graph | GA anunciado el 1 sep 2026 |
| https://neo4j.com/docs/aura/dashboards/, https://neo4j.com/docs/aura/visual-tour/, docs de Bloom/Explore en https://neo4j.com/docs/aura/explore/ | Herramientas para analistas | consulta 2026-11-28 |
| Casos: https://neo4j.com/customer-stories/iuvity, https://neo4j.com/?p=435908 (banco europeo), https://neo4j.com/customer-stories/fortune-500-financial-services-company, https://neo4j.com/customer-stories/ubs/, https://www.casestudies.com/company/neo4j/case-study/global-500-financial-services-company-customer-case-study, https://neo4j.com/blog/cypher-and-gql/icij-neo4j-unravel-panama-papers, https://neo4j.com/blog/graph-data-science/graph-data-science-use-cases-entity-resolution/ | Historias de cliente y fuentes primarias | ver tabla de casos |

## 2. Ideas esenciales

1. **GDS no consulta el grafo, lo copia a memoria y lo calcula allí.** El flujo es Project, Run, Write. La proyección vive en el heap (la librería corre "entirely on the heap") hasta que se hace `gds.graph.drop` o se reinicia. Todo lo demás (modos, estimaciones, sesiones) es consecuencia de eso. https://neo4j.com/docs/graph-data-science/current/common-usage/memory-estimation/
2. **Cuatro modos que importan: stream, stats, mutate, write.** `stream` devuelve filas, `stats` un resumen de una fila, `mutate` escribe en el grafo en memoria (la propiedad no debe existir antes), `write` es el único que modifica la base. Encadenar `mutate` evita escribir resultados intermedios. https://neo4j.com/docs/graph-data-science/current/common-usage/running-algos/
3. **La proyección es la decisión de modelado analítico.** Qué es nodo, qué es relación, dirección, pesos y agregación de paralelas cambian el resultado más que el algoritmo. La Cypher projection actual es una función de agregación: `gds.graph.project(graphName, source, target, dataConfig, config)` dentro de un `WITH` tras un `MATCH`. Permite proyectar relaciones derivadas (por ejemplo, cuentas que comparten un dispositivo). https://neo4j.com/docs/graph-data-science/current/management-ops/graph-creation/graph-project-cypher-projection/
4. **Estimar antes de proyectar.** `gds.graph.project.estimate` y `gds.<algo>.<modo>.estimate` devuelven `bytesMin`, `bytesMax` y porcentaje del heap. Sin estimar, el procedimiento aborta solo si ya sabe que no cabe. El heap para GDS se dimensiona aparte del de las transacciones.
5. **Los algoritmos tienen tier explícito.** Production-quality (probado en estabilidad y escala), Beta (candidato a producción), Alpha (puede cambiar o desaparecer). En las páginas de centralidad, comunidades y path finding de 2026.10 todo aparece como production-quality. https://neo4j.com/docs/graph-data-science/current/introduction/
6. **Aura Graph Analytics (AGA) es el camino recomendado en la nube: cómputo efímero, aislado de la base.** Se crea una sesión con memoria y TTL, se proyecta, se corre y se borra. Se factura por minuto de sesión. Funciona con datos de AuraDB, Neo4j autogestionado o DataFrames de pandas sin base Neo4j (sesión standalone). https://neo4j.com/docs/aura/graph-analytics/
7. **La puerta de BigQuery a AGA es pandas.** El patrón publicado por Neo4j: SQL en BigQuery a DataFrames de nodos y relaciones, `gds.graph.construct(...)` en una sesión standalone, algoritmo, resultado a DataFrame, y de vuelta a BigQuery por tu propio código. https://neo4j.com/blog/aura-graph-analytics/discover-rich-graph-powered-insights-in-your-bigquery-data/
8. **Hay tres formas nuevas de "grafo sin ETL" en GCP y conviene no mezclarlas.** AGA (cálculo, copia efímera), Virtual Graph (consulta Cypher traducida a SQL sobre el warehouse, sin algoritmos) y BigQuery Graph de Google (GQL nativo sobre tablas BigQuery). Cada una responde una pregunta distinta (sección 4).
9. **El analista de negocio no escribe Cypher.** Usa Explore (Bloom) con Perspectives y search phrases, y Dashboards con tarjetas generadas por IA o por Cypher. El banco europeo del caso de crimen financiero reporta uso diario de Bloom por el equipo antifraude. https://neo4j.com/?p=435908
10. **El valor de un caso viene de la señal de red, no del algoritmo.** Los casos con fuente pública describen consultas multi-hop, resolución de entidades y visualización para investigadores. Muy pocos nombran algoritmos GDS y casi todas las cifras son declaraciones del cliente publicadas por el vendedor.

## 3. Lo nuevo y lo anunciado

| Elemento | Estado | Versión o fecha | Fuente |
|---|---|---|---|
| GDS 2026.10.x (calendar versioning) | GA | 2026.10.2, 6 nov 2026 | https://github.com/neo4j/graph-data-science/releases |
| `gds.userLog` eliminado | Cambio incompatible | GDS 2026.07.0 | mismo enlace |
| Propiedades tipo vector en proyecciones y reintroducción de L1Norm/L2Norm | GA | GDS 2026.05.0 | mismo enlace |
| Aura Graph Analytics, serverless por sesión | GA | comunicado 7 may 2025 | https://neo4j.com/press-releases/aura-graph-analytics/ |
| AGA desde Cypher con sesión implícita (clave `memory` en la config de `gds.graph.project`) | Documentado como disponible | consulta 2026-11-28; versión no indicada | https://neo4j.com/docs/aura/graph-analytics/migrate-to-aga/ |
| Graph Analytics plugin en AuraDB Professional | GA, sin costo extra, comparte recursos con la base | consulta 2026-11-28 | https://neo4j.com/pricing/ y https://neo4j.com/docs/aura/graph-analytics/alternative-deployments/ |
| AuraDS | Sigue documentado, precio a consultar; sin fecha de retiro encontrada | consulta 2026-11-28 | mismas páginas |
| Neo4j Graph Analytics for Snowflake | Disponible en Snowflake Marketplace; fecha exacta de GA no encontrada | consulta 2026-11-28 | https://neo4j.com/neo4j-graph-analytics-snowflake/ |
| Conector GDS para BigQuery (SQL procedures + Colab) | Experimental, Early Access, "not ready for use in production" | consulta 2026-11-28 | https://neo4j.com/docs/gds-bigquery/current/ |
| Virtual Graph en Aura, con BigQuery entre fuentes (Snowflake, Databricks, BigQuery, Iceberg en S3) | GA en GCP, AWS y Azure (actualización del 23 nov 2026); solo lectura | post del 16 nov 2026 | https://neo4j.com/blog/news/neo4j-virtual-graph-is-now-generally-available/ |
| Virtual Graph en Neo4j Enterprise Edition | Preview, GA esperado en Q1 2027 | mismo post | mismo enlace |
| BigQuery Graph (Google, GQL e ISO SQL/PGQ) | GA anunciado el 1 sep 2026; el blog dice que parte de las funciones sigue en preview | 1 sep 2026 | https://cloud.google.com/blog/products/data-analytics/bigquery-graph-connecting-data-and-ai-at-scale/ |
| Neo4j Community Edition y Enterprise (Terraform) en Google Cloud Marketplace | Disponible | 22 abr 2026 | https://neo4j.com/blog/graph-database/from-agents-to-analytics-whats-new-from-neo4j-on-google-cloud/ |

Tiers de ML en GDS (https://neo4j.com/docs/graph-data-science/current/machine-learning/machine-learning/): node classification Beta, link prediction Beta, node regression Alpha. Embeddings: FastRP production-quality; GraphSAGE, Node2Vec y HashGNN Beta (https://neo4j.com/docs/graph-data-science/current/machine-learning/node-embeddings/). Los pipelines siguen sin pasar a production-quality.

Número de algoritmos: Neo4j comunica "65 ready-to-use" para AGA (https://neo4j.com/neo4j-for-google-cloud/). El recuento no está en la documentación de GDS; tratarlo como cifra de marketing.

## 4. Decisiones y trade-offs

| Decisión | Opciones | Cuándo cada una |
|---|---|---|
| Dónde correr algoritmos | (a) AGA sesión attached o standalone; (b) plugin en AuraDB Professional; (c) GDS EE en una instancia Secondary dedicada; (d) AuraDS; (e) GDS Community | (a) trabajo por lotes, datos fuera de Neo4j o sin tocar producción, factura por minuto. (b) exploración ligera: comparte recursos con la base, "can disrupt transactional queries", pierde grafos y modelos al reiniciar. (c) autogestionado: la documentación recomienda una instancia que no sirva carga transaccional ni vote en elecciones. (d) entorno persistente y colaborativo. (e) pruebas: tope de 4 cores y 3 modelos |
| Origen de los datos | Proyección nativa o Cypher desde Neo4j; `gds.graph.construct` desde pandas; Virtual Graph | Si los datos canónicos están en BigQuery y solo se necesita un algoritmo puntual, DataFrames a sesión standalone. Si hay que consultar patrones sin copiar, Virtual Graph (sin algoritmos). Si el grafo ya se mantiene en Neo4j, proyección desde ahí |
| Grafo para consulta en el warehouse | Virtual Graph, BigQuery Graph (GQL), Neo4j materializado | Virtual Graph y BigQuery Graph evitan la copia; BigQuery Graph usa GQL, Virtual Graph usa Cypher traducido a SQL, con latencia de "seconds and minutes". Neo4j materializado cuando se necesitan milisegundos, algoritmos o escrituras |
| Modo de ejecución | stream, stats, mutate, write | `stats` para calibrar parámetros, `mutate` para encadenar, `write` solo para lo que se consumirá de la base, `stream` para llevar a DataFrame o a BigQuery |
| Modelo de uso de sesión AGA | Sesión corta por job; sesión larga | Corta por defecto. Tope de 7 días por sesión y TTL por defecto de 1 hora |
| Herramienta del usuario final | Explore (Bloom), Dashboards, Query | Explore para investigadores sin Cypher; Dashboards para métricas compartibles; Query para quien sabe Cypher |

## 5. Trampas

1. **Correr GDS en el cluster de producción.** Compite por heap y CPU con las transacciones. Alternativa: Secondary dedicada, sesión AGA o un plugin solo para exploración. https://neo4j.com/docs/graph-data-science/current/production-deployment/neo4j-cluster/
2. **Proyectar todo.** El tamaño de la proyección en memoria, no el de la base, determina el costo. Alternativa: estimar con `.estimate` y proyectar solo etiquetas y tipos necesarios.
3. **Cypher projection como "Cypher normal".** Todos los nodos reciben el mismo conjunto de propiedades, la primera aparición de un nodo define sus etiquetas y propiedades, y solo se soportan ciertos tipos. Alternativa: transformar antes de proyectar. https://neo4j.com/docs/graph-data-science/current/management-ops/graph-creation/graph-project-cypher-projection/
4. **Sesiones AGA con TTL por defecto o memoria fija mal elegida.** La memoria es fija por sesión (riesgo de OOM), hay tope duro de 168 horas y el provisionamiento tarda "seconds to minutes". Alternativa: estimar con `sessions.estimate(...)` y no crear sesiones en rutas sensibles a latencia. Una transferencia entre regiones puede generar costos de egress. https://neo4j.com/docs/aura/graph-analytics/migrate-to-aga/
5. **Solo propiedades numéricas en la sesión.** En sesiones AGA solo se proyectan propiedades numéricas; las de texto se traen con `db_node_properties` al hacer stream. https://neo4j.com/docs/graph-data-science-client/current/graph-analytics-serverless/
6. **Esperar algoritmos en Virtual Graph.** Es solo lectura, sin `OPTIONAL MATCH`, subconsultas `EXISTS`, shortest path ni patrones variables sin cota; no hay algoritmos GDS dentro (se corren en AGA). https://neo4j.com/blog/news/neo4j-virtual-graph-is-now-generally-available/
7. **Confiar en el conector GDS para BigQuery.** Está experimental y por programa de acceso temprano. Para producción, el camino documentado en un blog de Neo4j es pandas más AGA.
8. **Pipelines de ML en GDS como si fueran estables.** Node classification y link prediction son Beta, node regression Alpha. Para casos críticos, extraer embeddings (FastRP es production-quality) y entrenar el modelo fuera (Vertex AI), cuidando la fuga temporal descrita en el post de embeddings.
9. **Citar cifras de comunicados como resultados.** "Up to 80% more accurate", "2x faster", "75% less code" aparecen con nota al pie "customer benchmark data" y sin metodología. https://neo4j.com/press-releases/aura-graph-analytics/
10. **Tomar los nombres de herramientas de visualización como estables.** El changelog de Aura dice que Bloom pasó a "Explore" y Browser a "Query" en la consola; Bloom sigue siendo el nombre del producto independiente y la documentación de Aura aún usa "Bloom" en títulos. Verificar el nombre antes de escribir capturas.

## 6. En GCP

- **Datos en BigQuery, un algoritmo puntual (PageRank, WCC, Louvain, FastRP).** Camino documentado: SQL a pandas, sesión standalone en `cloud_location` de GCP (la propia documentación usa `europe-west1`), `gds.graph.construct`, stream o write a DataFrame, y de vuelta a BigQuery con un job de carga. El post de Neo4j admite que el write-back "se menciona pero no se muestra" y que el dataset del ejemplo es pequeño. El volumen pasa por la memoria del cliente Python. Fuente: https://neo4j.com/blog/aura-graph-analytics/discover-rich-graph-powered-insights-in-your-bigquery-data/
- **Datos en BigQuery, consultas de patrón sin copiar.** Virtual Graph con BigQuery (cuenta de servicio y clave JSON según el quickstart: https://neo4j.com/docs/virtual-graph/aura/getting-started-bigquery/) o BigQuery Graph con `CREATE PROPERTY GRAPH` sobre tablas existentes y GQL. BigQuery Graph respeta seguridad por fila y columna y requiere precios on demand o reservas Enterprise o Enterprise Plus. https://docs.cloud.google.com/bigquery/docs/graph-overview
- **Operacional en Neo4j, análisis en BigQuery.** Google posiciona Spanner Graph para tiempo real y BigQuery Graph para análisis profundo con el mismo esquema, y movimiento por Dataflow, `EXPORT DATA` o change streams. No compara con Neo4j.
- **Vertex AI.** Neo4j lista BigQuery, Dataflow y Vertex AI como integraciones para ML y GenAI (https://neo4j.com/neo4j-for-google-cloud/), sin detalle técnico en esa página. El caso útil y consistente con la nota de embeddings: FastRP en una sesión, embeddings a BigQuery, entrenamiento en Vertex. No encontré una arquitectura de referencia publicada por Neo4j para ese flujo (ver Huecos).
- **Despliegue.** Aura está en Marketplace con créditos de Google Cloud aplicables a AuraDB. Enterprise y Community como VM tienen listado en Marketplace y Terraform de ejemplo. AGA no tiene listado propio en Marketplace según lo que encontré.
- **Tentación a evitar.** Mover toda una tabla de transacciones a pandas para proyectar. Primero filtrar y agregar en SQL a la forma de grafo (aristas deduplicadas con peso) y proyectar eso.

## 7. Dibujos candidatos

1. **Project, Run, Write como tubería**: tres cajas con la base a la izquierda, el heap en el centro y los cuatro modos como flechas de salida (rows, resumen, de vuelta a la proyección, de vuelta a la base).
2. **Sesión AGA como ciclo de vida**: línea de tiempo con crear (memoria, TTL), proyectar, algoritmos, escribir o stream, borrar, y el reloj de facturación con el mínimo de 10 minutos.
3. **Tres lugares para correr análisis**: base OLTP compartida (plugin), Secondary dedicada, sesión efímera. Eje: aislamiento contra costo fijo.
4. **BigQuery a grafo, tres caminos**: tabla central de BigQuery; tres flechas hacia Virtual Graph (consulta sin copia), BigQuery Graph (GQL nativo) y AGA vía pandas (algoritmos), con etiqueta de lo que cada uno no hace.
5. **Proyección bipartita a monopartita**: Account y Device se proyectan a Account conectada con Account por dispositivo compartido, antes de WCC.
6. **Árbol de decisión "¿necesito GDS?"** (sección 8).
7. **Mapa de uso de herramientas**: investigador (Explore con Perspective), directivo (Dashboard), ingeniero (Query, Python client).

## 8. Ejemplos y casos

### Código verificado contra la documentación

Cypher projection actual (forma de la documentación, `WITH ... gds.graph.project(...)`):

```cypher
MATCH (a:Account)-[t:TRANSFERRED]->(b:Account)
WITH gds.graph.project('transfers', a, b) AS g
RETURN g.graphName, g.nodeCount, g.relationshipCount;
```

Estimar y correr, en modos `stats` y `write`:

```cypher
CALL gds.wcc.stats.estimate('transfers', {}) YIELD requiredMemory;
CALL gds.wcc.write('transfers', {writeProperty: 'componentId'});
```

AGA desde Cypher con sesión implícita (clave `memory` en la config; `drop` borra la sesión):

```cypher
MATCH (a:Account)-[:TRANSFERRED]->(b:Account)
RETURN gds.graph.project('transfers', a, b, {}, {memory: '8GB', ttl: duration({hours: 1})});
CALL gds.pageRank.stream('transfers') YIELD nodeId, score;
CALL gds.graph.drop('transfers');
```

BigQuery a sesión standalone (patrón del post de Neo4j; `nodes` y `relationships` son DataFrames):

```python
from graphdatascience.session import GdsSessions, AuraAPICredentials, CloudLocation, SessionMemory
sessions = GdsSessions(api_credentials=AuraAPICredentials(CLIENT_ID, CLIENT_SECRET))
gds = sessions.get_or_create(
    session_name="bq-analysis", memory=SessionMemory.m_4GB,
    ttl=timedelta(hours=2), cloud_location=CloudLocation("gcp", "europe-west1"))
G = gds.graph.construct("g", nodes, relationships)
df = gds.pageRank.stream(G, maxIterations=20, dampingFactor=0.85)
gds.delete()
```

Nota: el nombre exacto de los módulos de importación no está en las páginas leídas; los nombres de clases (`GdsSessions`, `AuraAPICredentials`, `CloudLocation`, `SessionMemory`) sí lo están. Revisar imports contra el client 2.4 antes de publicar.

### Banco de casos

Convención: "Vendor claim = sí" cuando la cifra la publica Neo4j o el cliente en material de Neo4j sin metodología independiente.

| Caso de uso | Problema | Patrón de grafo | Algoritmo o consulta | Fuente | Vendor claim |
|---|---|---|---|---|---|
| Fraude transaccional en tiempo real (iuvity, procesador de pagos de Latinoamérica) | Decidir en unos 0,5 s por transacción; los joins relacionales no alcanzaban | Perfil de riesgo como grafo con 250 millones de nodos y 2.200 millones de relaciones | Consultas Cypher, no se nombra GDS | https://neo4j.com/customer-stories/iuvity | Sí. Declara 200% más detección a igual tasa de falsos positivos frente a una herramienta comercial, más de US$40 millones/año evitados, 500 TPS |
| Revisión de fraude con link analysis (empresa Fortune 500 de servicios financieros, sin nombre) | Consultas SQL con 4 o más JOINs tardaban 5 minutos o más; revisión de hasta 10.000 transacciones al día | Clientes conectados hasta 10 grados; features de grafo a un modelo en SageMaker; 4.800 millones de nodos y 14.200 millones de relaciones | Travesías multi-hop y clústeres; no se nombra GDS | https://neo4j.com/customer-stories/fortune-500-financial-services-company | Sí. Tiempo de revisión manual a la mitad |
| Crimen financiero y AML (banco europeo sin nombre) | Los modelos puntúan transacciones, no ven conexiones entre partes | Contrapartes unidas por transacciones, clientes y cuentas; entity resolution | GDS para embeddings y algoritmos; Bloom diario para investigadores; features a ML planeados | https://neo4j.com/?p=435908 | Sí, y es cualitativo: no da porcentajes |
| Beneficial ownership y periodismo (ICIJ, Panama Papers) | Conectar personas y sociedades en 11,5 millones de archivos | Personas, entidades, direcciones, intermediarios; base de unos 950.000 nodos y 1,2 millones de aristas | Shortest path con un clic, búsqueda difusa, Cypher para técnicos; Linkurious como interfaz | https://neo4j.com/blog/cypher-and-gql/icij-neo4j-unravel-panama-papers (Mar Cabra, ICIJ, 12 may 2016) | Fuente primaria de ICIJ publicada en el blog de Neo4j. Las cifras de volumen son de ICIJ; el efecto de la herramienta es declaración suya ("encontraron muchas conexiones que habían pasado por alto") |
| Resolución de entidades y customer 360 (Meredith) | Unificar usuarios anónimos en perfiles | Usuarios conectados a identificadores compartidos | Node Similarity y luego WCC; umbral de negocio | https://neo4j.com/blog/graph-data-science/graph-data-science-use-cases-entity-resolution/ (feb 2022) | Sí. 14.000 millones de usuarios anónimos a 163 millones de perfiles; "612%" más visitas por perfil sin metodología. No es un banco |
| Customer 360 (Orita) | Unir registros de 6 fuentes | Registros a identidades | No confirmé algoritmos | Fragmento de búsqueda de https://neo4j.com/?p=185693 (la página no abrió con ese contenido) | Sí, no verificado en la fuente: 3 millones de registros a 1,5 millones de identidades y 500x frente a NetworkX. Va a Huecos |
| Linaje de datos y BCBS 239 (UBS) | Linaje sobre Oracle limitado por JOINs | Metadatos de sistemas, campos y flujos; sincronización inicial más incremental desde Oracle | Travesías Cypher; salida GraphJSON y visor D3 | https://neo4j.com/customer-stories/ubs/ (metadata 2025) | Sí, sin cifras |
| Análisis de impacto de cambios de datos (National Mortgage Association) | Saber qué consume un elemento que cambia | Metadatos con más de 5 millones de nodos y 12 millones de relaciones | Consultas multi-hop | https://neo4j.com/customer-stories/national-mortgage-association/ (según resumen de búsqueda; no abrí la página) | Sí |
| IAM y derechos heredados (Global 500 de servicios financieros) | Creep de permisos por grupos anidados | Usuarios, grupos, roles y activos; más de 1 millón de nodos y 6 millones de relaciones | Auditoría de derechos y herencia con Cypher | https://www.casestudies.com/company/neo4j/case-study/global-500-financial-services-company-customer-case-study | Sí, "no performance issues"; sin cifra de riesgo |
| Rutas de ataque (ciberseguridad) | Un laptop comprometido que llega a datos sensibles por una identidad de desarrollador | Activos, identidades y permisos | Camino más corto o reachability | https://neo4j.com/customer-stories/jupiterone/ (por resumen de búsqueda) | Sí. Alternativa en GCP: Thales usa BigQuery Graph para travesías de rutas de ataque en segundos (blog de Google, 1 sep 2026) |
| Anillos de fraude sobre el warehouse | Patrones cíclicos de transacciones en Snowflake | Cuentas y transacciones | Virtual Graph, patrones de hops fijos | https://graphacademy.neo4j.com/courses/virtual-graph-snowflake/ | Es material didáctico con datos sintéticos, no un resultado de cliente |
| Telecom, cadena de suministro, recomendación | Inventario de red, dependencias, afinidad | Topología, bill of materials, cliente a producto | Path finding, centralidad, node similarity | https://neo4j.com/use-cases/supply-chain/ y https://neo4j.com/case-studies/bt/ | Sí. Solo encontré resúmenes de búsqueda; no abrí los detalles |

Casos con nombre y fuente pública de la propia empresa (no de Neo4j): ICIJ (Mar Cabra) y UBS (declaraciones de un ingeniero en conferencia, citadas por Neo4j). Otros nombres de clientes solo aparecen como logos o en comunicados.

Evidencia independiente de resultados: no encontré estudios de terceros que midan el aporte de Neo4j o de GDS en fraude o AML. Todo el cuadro es material del vendedor o de sus clientes.

### Cuándo GDS es excesivo

Árbol de decisión propuesto, apoyado en las fuentes de abajo:

1. **Una consulta de 2 a 3 hops sobre claves compartidas** (cuentas con mismo teléfono): SQL con self joins en BigQuery basta. Neo4j gana cuando la profundidad es variable o la consulta se repite con latencia baja.
2. **Componentes conexos o PageRank puntuales sobre un grafo que cabe en memoria**: NetworkX en un notebook. El propio blog de Neo4j usa un subgrafo pequeño y admite que NetworkX "struggles at scale".
3. **Escala grande sin querer una base de grafos**: cuGraph. NVIDIA publica 70x frente a NetworkX en PageRank con 4 millones de nodos y 16 millones de aristas (A100 contra CPU), y una prueba independiente de 2022 mide 45x; requiere GPU y tiene menos algoritmos. https://developer.nvidia.com/blog/networkx-introduces-zero-code-change-acceleration-using-nvidia-cugraph. No verifiqué Spark GraphFrames (ver Huecos).
4. **Patrón y búsqueda sobre datos que ya viven en BigQuery**: BigQuery Graph con GQL antes de copiar nada.
5. **Necesito GDS** cuando: son varios algoritmos encadenados (similitud, comunidades, embeddings), el grafo ya vive en Neo4j, o el equipo ya necesita Cypher y visualización para investigadores.

Costos: AGA cuesta US$0,40 por GB por hora (hasta 512 GB de RAM), según https://neo4j.com/pricing/. Con 4 GB y mínimo de 10 minutos, una corrida corta cuesta del orden de 4 × 0,40 × 10/60 = US$0,27, aritmética propia a partir de ese precio. GDS Enterprise se licencia anualmente sin precio público, GDS Community es gratis con tope de 4 cores. El plugin de AuraDB Professional no tiene costo extra pero consume recursos de producción.

### Herramientas para analistas

- **Explore (Bloom).** Se organiza en Perspectives (categorías, estilos, visibilidad) y search phrases parametrizables, que pueden llamar algoritmos. Límite de 10.000 registros por visualización salvo que la consulta ponga uno menor. Links profundos preseleccionan Perspective y búsqueda, útiles para compartir una pregunta de negocio. https://neo4j.com/docs/aura/explore/introduction/
- **Dashboards.** Páginas con tabs, tablas y gráficos; tarjetas con Cypher o generadas por IA a partir de lenguaje natural; límites por plan: 3 en Free, 25 en Professional, ilimitados en Business Critical y VDC. La documentación de Aura no menciona NeoDash. https://neo4j.com/docs/aura/dashboards/
- **Query.** Cypher con historial y vista de grafo, tabla o crudo. https://neo4j.com/docs/aura/visual-tour/
- **Qué usan realmente los usuarios de negocio.** La única evidencia que encontré es el banco europeo (Bloom diario en antifraude) e ICIJ (reporteros sin perfil técnico con búsqueda tipo Google más expansión de nodos, sobre Linkurious). No hay estadística general de uso.

## 9. Ya en el blog

Posts en `front/public/blog/posts/field-notes/` (solo encabezados leídos):

| Post | Qué cubre |
|---|---|
| `graph-analytics-gds-execution-model.md` | Por qué la base no es la forma del cálculo; CSR; proyección; los cinco modos; ocho familias; presupuesto de memoria; sección sobre Serverless Graph Analytics y fin del ETL; flujo de producción |
| `centrality-communities-in-practice.md` | Elegir medida por pregunta; betweenness y escala; PageRank; modularidad y límite de resolución; Louvain, Leiden, LPA, componentes; estabilidad; validación sin ground truth; ejemplo completo |
| `node-embeddings-fastrp-node2vec-graphsage.md` | Qué preserva un embedding; FastRP; Node2Vec; GraphSAGE; elegir; dimensionalidad; evaluación y fuga temporal; uso en modelos; deriva |
| `graph-fraud-detection-rings-synthetic-identity.md` | Cuatro tipologías; por qué la tabla plana no ve; modelado; supernodos; pipeline; cuándo un GNN; precisión al presupuesto de alertas; subgrafo como explicación; adaptación adversaria |
| `organizational-network-analysis-company-graph.md` | ONA: estructura formal y emergente; construir con metadatos; pesos; medidas; malas lecturas; privacidad; base legal; usos legítimos |
| `graph-neural-networks-learning-structured-data.md` | Message passing, GCN, GAT, GraphSAGE, tareas de grafo, PyG, cuándo no usar GNN |

El curso debe enlazar y no repetir: modos, CSR, memoria, familias de algoritmos, centralidad y comunidades, embeddings, mecánica del fraude. Lo que el blog no cubre y esta nota aporta: AGA con precios y ciclo de vida, el viaje BigQuery a sesión y de vuelta, Virtual Graph y BigQuery Graph como alternativas, tiers de algoritmos y de ML pipelines, catálogo de casos con atribución, herramientas de analista, y los límites honestos (cuándo basta SQL, NetworkX o cuGraph).

## 10. Huecos

1. **Rutas de importación y firmas exactas del client 2.4** para sesiones y `construct`. Las páginas del manual leídas no incluyen `from_pandas` ni `construct`; el nombre `gds.graph.construct` viene del blog de BigQuery y de la guía de migración, y las clases de la documentación de sesiones. Verificar ejecutando.
2. **Fecha y versión exactas de GA de AGA** (el comunicado dice GA, pero su fecha en la metadata de la página es dudosa) y de las sesiones implícitas por Cypher.
3. **Tamaños de sesión disponibles** (solo vi `m_4GB`, `m_16GB` y topes por plan: 128 GB en Pro y BC, 512 GB en VDC) y el modelo exacto de facturación de AGA más allá de US$0,40 por GB por hora y el mínimo de 10 minutos. Un sitio de terceros (usagepricing.com) coincide con la tarifa; no lo usé como fuente.
4. **Estado de Neo4j Graph Analytics for Snowflake**: sin fecha de GA ni tarifa en créditos. Un fragmento de búsqueda sugiere disponibilidad.
5. **Conector GDS para BigQuery**: la documentación lo marca experimental; no encontré anuncio de GA ni de retiro. El comunicado de 2023 hablaba de GA en agosto de 2023, que evidentemente no se cumplió en esa forma.
6. **AuraDS**: sin aviso de fin de vida en lo que leí, pero AGA figura como "Recommended". Preguntar a Neo4j si se planea retirarlo.
7. **Qué algoritmos de GDS están disponibles dentro de AGA y qué pasa con los pipelines de ML** en sesiones (el curso `aga-fundamentals` menciona entrenar y publicar modelos en el Workspace, pero no vi la lista).
8. **Tiers**: la página de similitud no muestra tier por algoritmo; no abrí las de link prediction topológico, DAG ni Pregel. La pestaña "production-quality" de centralidad, comunidades y path finding se leyó, la afirmación no cubre el resto.
9. **Casos no abiertos**: BforBank (el PDF no se pudo leer; solo hay el resumen de búsqueda con "20% más intentos de fraude evitados"), Orita (la página abierta era la portada), National Mortgage Association, JupiterOne, BT, supply chain, telecom. Sus cifras no deben usarse sin abrir la fuente.
10. **Ninguna fuente independiente** mide el efecto de Neo4j en fraude, AML o credit risk. No encontré caso público de credit risk networks con cifras.
11. **Spark GraphFrames**: no encontré fuente; la comparación queda sin sustento. Tampoco evalué a fondo el costo de BigQuery SQL recursivo frente a grafos.
12. **BigQuery Graph**: no hay algoritmos nativos documentados en las páginas leídas (Thales dice esperar "native BigQuery Graph algorithms"). GA con partes en preview: cuáles, no se indica. La fecha de GA proviene del blog de Google.
13. **Lakehouse a Neo4j en Microsoft Fabric** ("Graph Intelligence for Microsoft Fabric") apareció en búsquedas y no se investigó; no es relevante para GCP.
14. **Nombres Bloom, Explore, Query, Browser**: los changelogs son contradictorios (Desktop 2.2.0 contra consola de Aura). Revisar la consola actual antes de capturar pantallas.
