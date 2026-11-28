# Frente B. Ingesta, integración y curación desde GCP

Fecha de la investigación: 2026-11-28. Última versión de Neo4j vista en las páginas citadas: 2026.10 (Cypher 25). Abreviaturas: EE = Enterprise Edition, VG = Virtual Graph, CDC = Change Data Capture.

## 1. Fuentes revisadas

| URL | Qué es | Versión o fecha |
|---|---|---|
| https://graphacademy.neo4j.com/courses/ | Catálogo de GraphAcademy (solo títulos y duración) | consultado 2026-11-28 |
| https://graphacademy.neo4j.com/courses/importing-fundamentals | Importing Data Fundamentals (2 h, Data Importer, constraints) | vigente |
| https://neo4j.com/docs/operations-manual/current/tools/neo4j-admin/neo4j-admin-import/ | `neo4j-admin database import` (full) | 2026.08 |
| https://neo4j.com/docs/operations-manual/current/import/incremental-import/ | Import incremental, etapas y flags | 2026.09 |
| https://neo4j.com/docs/cypher-manual/current/subqueries/subqueries-in-transactions/ | `CALL {} IN TRANSACTIONS`, ON ERROR, CONCURRENT, DISJOINT BY | 2026.10 |
| https://neo4j.com/docs/cypher-manual/current/clauses/merge/ | Semántica de MERGE, locks, nulls | 2026.x |
| https://neo4j.com/docs/cypher-manual/current/schema/constraints/create-constraints/ | Sintaxis de constraints Cypher 25 | 2026.x |
| https://neo4j.com/docs/data-ingestion-guide/best-practices/transactional-and-concurrent-cypher-ingestion/ | Guía oficial de ingesta transaccional y concurrente | vigente |
| https://neo4j.com/docs/apoc/current/overview/apoc.periodic/apoc.periodic.iterate/ | `apoc.periodic.iterate` | deprecado desde 2026.04 |
| https://docs.cloud.google.com/dataflow/docs/guides/templates/provided/google-cloud-to-neo4j | Plantilla Dataflow Google Cloud to Neo4j | preview |
| https://neo4j.com/docs/dataflow-bigquery/current/job-specification/ | Job spec de la plantilla BigQuery a Neo4j | vigente |
| https://neo4j.com/blog/developer/streamline-data-ingestion-aura-import-api/ | Aura Import API (v2beta1) | oct 2025 |
| https://neo4j.com/blog/auradb/auradb-direct-import/ y https://feedback.neo4j.com/changelog/import-from-bigquery-and-vdc-support | Aura Import Service con BigQuery | 2025 |
| https://neo4j.com/blog/news/neo4j-virtual-graph-is-now-generally-available/ | Virtual Graph GA | 23 nov 2026 |
| https://neo4j.com/docs/virtual-graph/aura/data-sources/ | Fuentes de VG (BigQuery roles) | vigente |
| https://neo4j.com/docs/cdc/current/ y `/get-started/self-managed/` | CDC: modos, retención, procedimientos | desde 5.13 |
| https://neo4j.com/docs/kafka/current/ | Kafka connector 6.x | 6.1 actual |
| https://neo4j.com/blog/graph-database/seamless-data-pipeline-neo4j-and-google-cloud-pub-sub/ | CDC a Pub/Sub vía Kafka Connect | 27 ene 2026 |
| https://neo4j.com/docs/spark/current/ y `/writing/` | Spark connector 6.x, modos de escritura | 6.2 |
| https://neo4j.com/docs/gds-bigquery/current/ | GDS en BigQuery (conector experimental) | Early Access |
| https://neo4j.com/blog/graph-database/from-agents-to-analytics-whats-new-from-neo4j-on-google-cloud/ | Novedades Neo4j en Google Cloud | 22 abr 2026 |
| https://neo4j.com/blog/graph-data-science/graph-data-science-use-cases-entity-resolution/ | ER con GDS (WCC, Node Similarity), caso Meredith | vigente |
| https://neo4j.com/blog/developer/entity-resolved-knowledge-graphs/ | Tutorial Senzing + Neo4j | 2024 |
| https://hop.apache.org/manual/next/pipeline/transforms/neo4j-graphoutput.html | Transforms Neo4j de Apache Hop | next |
| https://neo4j.com/blog/neo4j-fabric-scalable-fraud-detection-graphs, https://neo4j.com/case-studies/fortune-500-financial-services/, https://neo4j.com/case-studies/iuvity/ | Casos financieros con cifras | marketing del proveedor |

## 2. Ideas esenciales

1. **Hay tres formas de tener los datos de BigQuery en un grafo, y la elección es la decisión central.** Copiar (bulk o incremental), sincronizar (CDC, streaming) o no copiar (Virtual Graph). Cada una compra algo distinto: velocidad de carga, frescura, o cero ETL a cambio de solo lectura y latencia de segundos. Dibujar las tres como un eje.

2. **Constraints primero, siempre.** Un `MERGE` sin constraint garantiza que el patrón existe, no que sea único: dos ejecuciones concurrentes pueden crear duplicados (https://neo4j.com/docs/cypher-manual/current/clauses/merge/). La constraint crea el índice que hace el MERGE rápido y convierte la carga en idempotente. El importador incremental incluso se niega a correr sin uniqueness constraints (https://neo4j.com/docs/operations-manual/current/import/incremental-import/).

3. **Carga por lotes con `CALL {} IN TRANSACTIONS`, no con una transacción gigante.** El tamaño por defecto es 1000 filas por transacción, y la guía oficial sugiere "empezar en 1000 y duplicar hasta que haya problemas". Los errores se gobiernan con `ON ERROR` (FAIL por defecto, CONTINUE, BREAK, RETRY) y se auditan con `REPORT STATUS` (https://neo4j.com/docs/cypher-manual/current/subqueries/subqueries-in-transactions/).

4. **Paralelismo solo si los lotes no se tocan.** `IN CONCURRENT TRANSACTIONS` sube el rendimiento, pero los nodos densos (Country, Currency) provocan deadlocks. Receta oficial: crear antes los nodos densos, ordenar el CSV por esa columna, `ON ERROR RETRY ... THEN CONTINUE`, y en Cypher 25 `DISJOINT BY AUTO` (https://neo4j.com/docs/data-ingestion-guide/best-practices/transactional-and-concurrent-cypher-ingestion/).

5. **Para la carga inicial grande, `neo4j-admin database import` y no Cypher.** Es offline, exige base vacía (modo full) y no pasa por el transaction log, así que CDC no ve lo que carga (https://neo4j.com/docs/operations-manual/current/tools/neo4j-admin/neo4j-admin-import/). Para añadir volumen después existe el modo incremental (EE, con etapas prepare, build, merge para reducir el downtime).

6. **En GCP el camino administrado es Dataflow o el Import Service; el camino de streaming es CDC + Kafka Connect.** Dataflow lee BigQuery o CSV en GCS con un job spec JSON. CDC emite cambios que el Kafka Connect source lleva a Kafka y de ahí a Pub/Sub. El Spark connector cubre Dataproc.

7. **El grafo es casi siempre un store derivado.** La fuente de verdad sigue siendo BigQuery o AlloyDB. Eso obliga a diseñar cada carga como re-ejecutable, con identidad estable y procedencia, y a tratar los borrados como evento explícito (sección 5).

8. **Entity resolution es curación, no un paso de carga.** Reglas deterministas en Cypher para lo claro, WCC para colapsar enlaces, Node Similarity o Link Prediction para lo difuso, Senzing como motor externo. Un solo puente falso une dos entidades en WCC.

## 3. Lo nuevo y lo anunciado

| Pieza | Estado | Versión y fecha | Fuente |
|---|---|---|---|
| Virtual Graph (BigQuery, Snowflake, Databricks, Iceberg en S3) | GA en Aura (GCP, AWS, Azure) | 23 nov 2026; antes private preview mayo y public preview julio 2026 | https://neo4j.com/blog/news/neo4j-virtual-graph-is-now-generally-available/ |
| Virtual Graph en EE autogestionado | Preview, GA esperado Q1 2027 | nov 2026 | misma |
| Documentación de VG | Aún dice "Public Preview" en `/docs/aura/virtual-graph/` (desfase con el GA) | consultada | resultado de búsqueda |
| Plantilla Dataflow Google Cloud to Neo4j | Preview (anotación `preview = true` según Google) | vigente | https://docs.cloud.google.com/dataflow/docs/guides/templates/provided/google-cloud-to-neo4j |
| Aura Import Service con BigQuery y GCS | Disponible; changelog de BigQuery ca. jun 2025 y de object storage ago 2025. No se verificó una etiqueta GA | 2025 | feedback.neo4j.com changelog |
| Aura Import API | Beta (v2beta1; CLI exige `beta-enabled`) | oct 2025 | blog Aura Import API |
| GDS for BigQuery (procedures SQL) | Experimental, Early Access Program, no producción | vigente | https://neo4j.com/docs/gds-bigquery/current/ |
| Aura Graph Analytics sobre BigQuery ("sin ETL") | Anunciado en el blog de abril 2026 sin etiqueta de estado | 22 abr 2026 | blog Google Cloud |
| CDC | GA, EE y Aura Business Critical o VDC, desde 5.13 | vigente | https://neo4j.com/docs/cdc/current/ |
| Kafka connector 6.x | GA, 6.1 actual; Kafka Connect 4.4+, Java 17+ | vigente | https://neo4j.com/docs/kafka/current/ |
| Spark connector 6.x | GA, 6.2 con Spark 4.x, Scala 2.13 | vigente | https://neo4j.com/docs/spark/current/ |
| `neo4j-admin import`: `--schema` (constraints en la carga) | 2025.02, solo formato `block`, EE | | página de import |
| Incremental import: update y delete de propiedades, labels y entidades | 2025.01, solo `block` | | página incremental |
| Incremental import: `--dry-run` | 2026.02 | | página incremental |
| `DISJOINT BY` | 2026.06, solo Cypher 25 | | Cypher manual |
| `PROFILE` con estadísticas de concurrencia | 2026.10 | | Cypher manual |
| `apoc.periodic.iterate` | Deprecado desde 2026.04; la doc recomienda `CALL {} IN CONCURRENT TRANSACTIONS` | | doc APOC |

## 4. Decisiones y trade-offs

| Decisión | Opciones | Cuándo cada una |
|---|---|---|
| Cómo llegan los datos | Copiar en batch; sincronizar por CDC o eventos; Virtual Graph | Batch si el grafo se consulta mucho y con baja latencia. Eventos si la frescura importa. VG si el uso es analítico, de lectura y tolera segundos o minutos (la regla del propio GA post). VG no sirve para escrituras ni milisegundos. |
| Carga inicial | `neo4j-admin import` (offline, base vacía); `LOAD CSV` por lotes; Dataflow; Spark | Admin import para cientos de millones de nodos y relaciones. Cypher por lotes para millones. Dataflow si ya hay BigQuery y se quiere sin servidor propio. |
| Cargas posteriores | Admin incremental (EE, con etapas); MERGE por lotes; CDC sink | Incremental para volúmenes grandes con ventana de mantenimiento. MERGE por lotes para el flujo diario. |
| MERGE vs CREATE | `MERGE` con constraint; `CREATE` sobre datos garantizados nuevos | CREATE solo en la primera carga controlada. En Spark, Append usa CREATE y Overwrite usa MERGE (https://neo4j.com/docs/spark/current/writing/). |
| Paralelismo | Secuencial; `IN CONCURRENT TRANSACTIONS`; `DISJOINT BY AUTO` | Concurrente solo tras pre-crear nodos densos y con retry. |
| Dataflow vs Import Service | Plantilla con job spec versionado en GCS; Import Service con UI y API | Dataflow para pipelines versionados en CI (el job spec es JSON). Import Service para modelar visualmente y disparar jobs por API (sin soporte de private connection en la fuente BigQuery según el changelog). |
| Resolución de entidades | Cypher determinista; WCC; Node Similarity o Link Prediction; Senzing | Determinista para llaves compartidas confiables (mismo documento). WCC para consolidar. Probabilístico solo con revisión humana en la zona gris. |
| Grafo como derivado o como sistema de registro | Derivado reconstruible; sistema de registro | Derivado por defecto en banca: se puede reconstruir y auditar contra la fuente. Sistema de registro solo si hay escrituras propias que ninguna otra fuente tiene. |

## 5. Trampas

- **MERGE sobre el patrón completo.** `MERGE (a:Cuenta {id:$a})-[:TRANSFIERE]->(b:Cuenta {id:$b})` crea nodos nuevos si el patrón completo no existe, aunque las cuentas ya existan (https://neo4j.com/docs/cypher-manual/current/clauses/merge/). Alternativa: MERGE de cada nodo por su llave, luego MERGE de la relación.
- **MERGE con propiedades de más.** Si el patrón incluye propiedades que cambian, se crea un duplicado. MERGE solo por la llave y el resto en `SET` o `ON CREATE`/`ON MATCH`.
- **MERGE con null.** Falla con error 22N31 (misma fuente). Hay que filtrar o limpiar antes. No se puede pasar un mapa de parámetros como mapa de propiedades.
- **Sin constraint no hay unicidad, y Spark lo muestra bien.** Particiones concurrentes con MERGE sin constraint pueden crear duplicados en silencio (https://neo4j.com/docs/spark/current/writing/). Alternativa: constraint primero.
- **Una constraint no basta en paralelo.** Neo4j bloquea la llave mezclada, así que lotes que tocan las mismas llaves se serializan o fallan con deadlock. Alternativa: pre-crear nodos densos, ordenar o particionar por la llave caliente, retry (https://neo4j.com/docs/data-ingestion-guide/best-practices/transactional-and-concurrent-cypher-ingestion/).
- **Lotes que no son atómicos.** Con `IN TRANSACTIONS`, los lotes ya confirmados se quedan aunque falle otro. Con Spark, igual: una escritura fallida deja lotes commit. Por eso la carga debe ser idempotente y re-ejecutable, no "todo o nada".
- **`ON ERROR CONTINUE` esconde datos malos.** Salta el lote entero y el outer queda en éxito. Usar con `REPORT STATUS` y alertar sobre `errorMessage` no nulo. Un RETRY no arregla un problema de datos.
- **`REPORT STATUS` no se permite con `ON ERROR FAIL`** (error). Y el `MATCH` dentro del subquery rompe el batching: todo corre en una sola transacción.
- **Admin import no pasa por CDC.** Lo cargado con `neo4j-admin database import` o `load` no aparece en CDC. Si hay consumidores de CDC, hay que re-sincronizarlos tras una carga masiva (https://neo4j.com/docs/cdc/current/get-started/self-managed/).
- **CDC no es una copia exacta.** No replica metadatos como fecha de creación o IDs internos; para réplica exacta se usa clustering o backup. Además `db.cdc.query` expone todos los cambios, no solo lo que un usuario puede leer: restringirlo.
- **Retención del transaction log y CDC.** Si el consumidor está caído más tiempo que la retención (`db.tx_log.rotation.retention_policy`), pierde el hilo. Regla de la doc: igualar o superar la tolerancia de caída del consumidor. Costo de disco: aproximadamente 50% más de log en DIFF y 75% en FULL.
- **Cambiar entre DIFF y FULL cambia el formato de los eventos al instante**, y apagar CDC invalida los identificadores de cambio emitidos.
- **Kafka 6.x no lee eventos de un source 5.x.** Antes de migrar, el sink debe haber procesado todo lo producido por sources 5.x (https://neo4j.com/docs/kafka/current/migration/6.0/). El CDC sink con semántica exactly-once exige una node key sobre las propiedades de offset (strategy, topic, partition).
- **Fronteras de la plantilla Dataflow.** No soporta columnas BIGNUMERIC, GEOGRAPHY, JSON, INTERVAL ni STRUCT. Las key constraints requieren EE. `latest` puede traer cambios incompatibles; fijar una carpeta fechada (https://docs.cloud.google.com/dataflow/docs/guides/templates/provided/google-cloud-to-neo4j). El nombre del campo en el job spec aparece como `target_field` y `target_property` en la misma página: validar con la versión usada.
- **Virtual Graph no es Cypher completo.** No hay `OPTIONAL MATCH`, subqueries `EXISTS`, shortest path, patrones de longitud variable no acotados, vector ni full-text. Lo no soportado devuelve el error GQL 42NG1. Es de solo lectura. No lo uses para el caso de baja latencia.
- **WCC y el puente falso.** Un solo enlace erróneo une dos grupos. Mitigar con umbrales, con un tope de tamaño de componente y con una cola de revisión. Node Similarity es costoso (el propio post lo dice) y la afirmación del foro de complejidad O(n3) no está verificada.
- **Constraints que fallan al crearse.** Si los datos existentes las violan, la creación falla y solo informa la primera violación. Hay que localizar todas con `MATCH` antes.
- **Constraints de existencia, tipo y llave son solo EE** (uniqueness no). En Community, la validación de calidad se hace en la capa de carga.
- **`apoc.periodic.iterate` con `parallel: true`** afecta a todas las bases del servidor y puede dar deadlocks; está deprecado desde 2026.04.

## 6. En GCP

Diagrama base de la nota: BigQuery (datalake) y GCS alimentan Neo4j por tres vías, y Neo4j devuelve resultados por dos.

**Entrada, copia (batch o incremental).**
- **Dataflow Flex Template `Google_Cloud_to_Neo4j`** en `gs://dataflow-templates/VERSION/flex/Google_Cloud_to_Neo4j`. Parámetros: `jobSpecUri` (obligatorio), `neo4jConnectionUri` o `neo4jConnectionSecretId` (credenciales en Secret Manager), `optionsJson` para tokens, `readQuery` para sustituir la consulta. Preview. El job spec tiene cuatro secciones: `config`, `sources`, `targets` (nodos, relaciones, queries) y `actions`. Los nodos usan `write_mode` `create` o `merge`; las relaciones, `node_match_mode` `match` o `merge`. Defaults: lotes de 5000 para nodos y 1000 para relaciones; paralelismo 10 para nodos y 1 para relaciones, que ya refleja el problema de locks en relaciones (https://neo4j.com/docs/dataflow-bigquery/current/job-specification/).
- **Existe una página hermana para BigQuery** (`dataflow-bigquery`) con `sources` de tipo `bigquery` y una SQL por fuente. La página de Google documenta CSV en GCS como fuente principal y solo menciona BigQuery en comentarios del código, así que hay que confirmar con cuál de las dos documentaciones se trabaja (Huecos).
- **Aura Import Service y API.** Fuentes listadas en el post de la API: PostgreSQL, MySQL, SQL Server, Oracle, Snowflake, Databricks, Synapse, Redshift, S3, Blob, Data Lake y GCS. BigQuery aparece en un changelog de 2025 y en un ejemplo del post con Google Cloud Workflows. `POST import/jobs` con el ID del modelo y el `dbId`. El job es idempotente (hace match y actualiza). Free y VDC piden usuario y contraseña en la petición.
- **Spark connector en Dataproc.** Spark 4.x y Scala 2.13 con la 6.x. Escritura Append (CREATE) u Overwrite (MERGE con `node.keys`). Un commit por `batch.size` por partición, sin atomicidad global. Para relaciones, la advertencia de deadlocks aplica (verificar cómo repartir en la página de transacciones, que no pudo leerse).
- **neo4j-admin import** para cargas iniciales en autogestionado (GKE o VM): exportar de BigQuery a CSV o Parquet en GCS, luego importar. Parquet se menciona pero sin detalle en la página (Huecos).
- **Apache Hop** (orquestador visual): transforms `Neo4j Output` y `Neo4j Graph Output` (genera el Cypher desde un modelo) y `Neo4j Generate CSVs` + acción `Neo4j Import` para pasar por admin import. Útil si el banco ya usa Hop. No hay evidencia de un "Data Importer" propio de Hop.

**Entrada, sin copia.** Virtual Graph sobre BigQuery. Una cuenta de servicio de solo lectura con `bigquery.dataViewer`, `readSessionUser`, `jobUser` y `user`. Los permisos, filtros por fila y enmascaramiento del warehouse siguen aplicando, y el aviso de la doc: empezar con datos pequeños porque consultas pesadas generan costo de BigQuery.

**Salida, sincronización continua.**
- CDC (EE, Aura BC y VDC) a Kafka Connect source, a Kafka, a Pub/Sub Sink connector (`com.google.pubsub.kafka.sink.PubSubSinkConnector`). El post de Neo4j (27 ene 2026) muestra también el camino inverso: Pub/Sub Source connector, Kafka, Neo4j sink con MERGE por `id`. Ese post omite converters, manejo de errores y autenticación a Pub/Sub, y no documenta Managed Service for Apache Kafka de Google como plataforma soportada (Huecos).
- De Pub/Sub a BigQuery se usa la suscripción nativa de BigQuery de Pub/Sub o Dataflow. Esta parte es conocimiento general de GCP, no está en las fuentes de Neo4j.

**Salida, resultados a BigQuery.**
- `gds-bigquery` (procedures SQL que proyectan tablas a Aura y devuelven resultados a tablas): experimental, Early Access.
- Aura Graph Analytics (sesiones serverless) desde un notebook de BigQuery, con escritura de vuelta opcional: el blog lo describe, la doc no detalla un procedimiento específico a BigQuery.
- Alternativa verificada y simple: consulta de Neo4j con Spark o con el driver desde Dataflow y escritura a BigQuery. No hay un conector oficial documentado de Neo4j como fuente de BigQuery (Huecos).

**Seguridad y red.** Ver nota C para Private Service Connect. El changelog de Import de BigQuery dice que las instancias con private connection habilitado no están soportadas.

## 7. Dibujos candidatos

1. **Tres vías de datos (eje copia, sincronización, sin copia).** Cajas: BigQuery/GCS/AlloyDB a la izquierda, Neo4j en el centro, tres flechas rotuladas con latencia y escritura permitida.
2. **Pipeline de carga completo en GCP.** BigQuery a GCS (Parquet/CSV), luego Dataflow o Import Service, luego Neo4j, y a la derecha CDC, Kafka Connect, Pub/Sub, BigQuery. Una sola figura para los dos sentidos.
3. **Anatomía de un lote.** Filas, `CALL {} IN TRANSACTIONS OF n ROWS`, commit por lote, un lote que falla con `ON ERROR` y su registro en `REPORT STATUS`.
4. **Deadlock en dos hilos.** Dos lotes que quieren el nodo `Country`; solución en tres paneles: pre-crear, ordenar, `DISJOINT BY`.
5. **Ruta de entity resolution.** Registros, llaves compartidas (aristas a nodos Identificador), WCC, entidad canónica, con una puerta de revisión humana para similitud baja.
6. **Modelo de procedencia.** `(:Fuente)<-[:DE]-(:CargaRun)-[:CARGO]->(:Entidad)` con `fuente`, `run_id`, `cargado_en`, `hash` en cada nodo.
7. **Retención de CDC.** Línea de tiempo del transaction log con la ventana de retención y el consumidor caído: lo que se pierde si la caída supera la retención.

## 8. Ejemplos y casos

**Constraints primero, luego carga por lotes (Cypher 25).**

```cypher
CREATE CONSTRAINT cuenta_id IF NOT EXISTS
FOR (c:Cuenta) REQUIRE c.id IS UNIQUE;

LOAD CSV WITH HEADERS FROM 'file:///cuentas.csv' AS row
WITH row WHERE row.id IS NOT NULL
CALL (row) {
  MERGE (c:Cuenta {id: row.id})
  ON CREATE SET c.creado_en = datetime()
  SET c.estado = row.estado,
      c.run_id = $run_id
} IN TRANSACTIONS OF 1000 ROWS
  ON ERROR CONTINUE
  REPORT STATUS AS s
RETURN s.committed AS ok, s.errorMessage AS error;
```

Notas: el filtro va fuera del subquery, solo escrituras dentro (recomendación de la guía de ingesta). `LOAD CSV` lee todo como string, de ahí `toInteger()`, `toFloat()` y `date()` cuando haga falta (https://neo4j.com/docs/getting-started/data-import/csv-import/).

**Relaciones: MERGE de nodos por llave y luego de la relación, concurrente con retry.**

```cypher
UNWIND $filas AS f
CALL (f) {
  MATCH (a:Cuenta {id: f.origen})
  MATCH (b:Cuenta {id: f.destino})
  MERGE (a)-[t:TRANSFIERE {tx_id: f.tx_id}]->(b)
  SET t.monto = f.monto
} IN CONCURRENT TRANSACTIONS OF 500 ROWS
  ON ERROR RETRY FOR 10 SECONDS THEN CONTINUE
```

Aquí `UNWIND $filas` aparece como patrón de driver. La guía oficial no describe `UNWIND` desde drivers directamente; el ejemplo usa `LOAD CSV`. El patrón es equivalente y el tamaño de lote lo fija el cliente (Huecos para una referencia citable).

**Constraints de calidad (EE).**

```cypher
CREATE CONSTRAINT cuenta_estado_tipo IF NOT EXISTS
FOR (c:Cuenta) REQUIRE c.estado IS :: STRING;
CREATE CONSTRAINT cuenta_existe IF NOT EXISTS
FOR (c:Cuenta) REQUIRE c.id IS NOT NULL;
```

Existencia y tipo no pueden ser compuestas; la unicidad y la llave sí (sintaxis de la página de create-constraints).

**CDC: activar y consumir.**

```cypher
ALTER DATABASE neo4j SET OPTION txLogEnrichment "FULL";
CALL db.cdc.current() YIELD id RETURN id;
```

`db.cdc.query` requiere privilegios de ejecución específicos y no puede darse a cualquiera. Modo FULL guarda antes y después de cada cambio; DIFF solo las diferencias.

**Entity resolution con WCC (GDS), forma general.**

```cypher
MATCH (p:Persona)-[:TIENE]->(i:Identificador)
RETURN gds.graph.project('er', p, i);
CALL gds.wcc.write('er', {writeProperty: 'componente'});
```

La llamada exacta depende de la versión de GDS (la firma de `gds.graph.project` cambió entre versiones). Tratar como esquema y validar en la doc de GDS antes de publicar (Huecos).

**Procedencia y borrados (diseño, sin fuente directa).** Cada nodo carga `fuente`, `run_id`, `cargado_en` y `visto_en`. Una carga completa marca `visto_en = $run_id`; después, lo que no se vio en la última carga completa se marca `inactivo` o se borra. Un borrado se propaga como evento (tombstone) y no como ausencia, salvo en cargas completas. Esto es práctica de ingeniería, no una afirmación del proveedor. Para borrados masivos, el importador incremental con `:ACTION` = DELETE (2025.01, formato `block`) borra nodos y sus relaciones.

**Casos con cifras (todos del proveedor, no verificados de forma independiente, ninguno detalla la carga).**
- Banco europeo: grafo de transacciones de cerca de 250 mil millones de relaciones, repartido con Fabric en cinco grafos de 50 mil millones, partido por ventanas de tiempo según la retención (https://neo4j.com/blog/neo4j-fabric-scalable-fraud-detection-graphs).
- Fortune 500 de servicios financieros (AWS): más de 4,8 mil millones de nodos y 14,2 mil millones de relaciones, crecimiento anual de 20% (https://neo4j.com/case-studies/fortune-500-financial-services/).
- iuvity (banca digital en Latinoamérica, Azure): 250 millones de nodos, 2,2 mil millones de relaciones, 500 transacciones por segundo (https://neo4j.com/case-studies/iuvity/).
- Meredith (no es banca): WCC redujo 14 mil millones de usuarios anónimos a 163 millones de perfiles, con un grafo de 40 mil millones de nodos y decenas de millones de datos nuevos por día (https://neo4j.com/blog/graph-data-science/graph-data-science-use-cases-entity-resolution/). Sin metodología.
- Senzing + Neo4j: el tutorial usa unos 85 mil registros con cerca de 2% de duplicados, y el repo es DerwenAI/erkg (https://neo4j.com/blog/developer/entity-resolved-knowledge-graphs/). Es un ejemplo de juguete, no de escala.

## 9. Ya en el blog

Ruta base `front/public/blog/posts/field-notes/`. Enlazar, no repetir.
- `populating-knowledge-graph-llms-banking.md`: etapas de extracción, SHACL gate, **Entity Resolution** (etapa 4) y **MERGE idempotente** (etapa 5). Cubre ER y MERGE desde la óptica de LLM; este frente cubre la carga estructurada y la operación.
- `ontology-production-pipeline-gcp.md`: pipeline de CI con gates, versionado semántico, separación de entornos. Útil para versionar el job spec y las constraints.
- `knowledge-base-curation.md`: deduplicación, frescura, calidad (para chunks de RAG, no para grafos de entidades).
- `enterprise-graph-mcp-architecture-gcp.md`: arquitectura transversal con Spanner Graph; no cubre ingesta a Neo4j.
- `graph-fraud-detection-rings-synthetic-identity.md`: modelado, supernodos, pipeline de fraude; el tema de supernodos enlaza con la trampa de nodos densos de este frente.

No cubierto en el blog: Dataflow y Import Service, CDC, Virtual Graph, carga por lotes en Cypher, procedencia y borrados.

## 10. Huecos

- Catálogo de GraphAcademy: no hay curso por nombre de BigQuery, Aura import ni entity resolution; solo cursos de CSV (`importing-cypher`, `importing-load-csv`, `importing-fundamentals`, `workshop-importing`) y Virtual Graph con Databricks y Snowflake. No se confirmó ningún curso de VG con BigQuery. `importing-fundamentals` no cubre batching.
- Si la plantilla de Google documenta BigQuery como fuente: la página de Google solo lo menciona de pasada y la plantilla BigQuery tiene su propia doc en neo4j.com. Verificar cuál es la plantilla vigente para BigQuery y cuál es su estado.
- Estado GA del Aura Import Service con BigQuery: no verificado.
- Rendimiento medido de cualquier ruta (filas por segundo): ninguna fuente lo da. No inventar cifras en el blog; medir en el entorno.
- Formato Parquet en `neo4j-admin import`: la página lo menciona sin detalle.
- Guía de cuándo usar admin import vs Cypher (umbrales de tamaño): la página del Data Importer solo dice que para archivos grandes se use admin import.
- Etapas incrementales confirmadas en la doc: prepare, build, merge; no se verificó el comportamiento exacto en un clúster más allá de "una sola instancia primaria".
- Neo4j Kafka sink 6.x: la semántica de entrega exacta y los parámetros del CDC sink no se leyeron en la doc actual, solo la guía de migración y el changelog 5.3.
- Kafka Connect en Google Managed Service for Apache Kafka con el conector de Neo4j: no hay doc que lo avale.
- Conector oficial Neo4j a BigQuery (sentido salida): no hay. Las opciones son el experimental `gds-bigquery`, Aura Graph Analytics y Spark o Dataflow propios.
- Spark: página de transacciones y reintentos no cargó (404); falta el detalle de retry y de partición para relaciones.
- `UNWIND` desde drivers como patrón oficial: solo se vio como ejemplo en la guía de ingesta; el patrón es estándar pero la nota no tiene una cita directa.
- Entity resolution: no se verificó la firma actual de GDS (`gds.wcc`, `gds.nodeSimilarity`) ni límites de memoria; la cita del foro de O(n3) es anecdótica. No hay integración oficial de Senzing posterior a 2024 con Neo4j; GraphAware Hume (ahora parte de Neo4j según la web de GraphAware) integra Senzing, pero no se encontró roadmap.
- Procedencia, borrados y datos tardíos: no hay guía oficial de Neo4j leída; el patrón de la sección 8 es diseño propio y debe presentarse como tal.
- Casos bancarios: ninguno explica cómo se cargaron los datos (herramienta, tiempos, incrementales). Todas las cifras son del proveedor.
- Fecha exacta del post de Virtual Graph GA: el post da "23 de noviembre" (2026 inferido por el contexto de la búsqueda); la doc de VG aún marca preview.
