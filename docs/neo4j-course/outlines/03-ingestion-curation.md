# Post 3: Getting Data In and Keeping It True

- **Slug**: `neo4j-ingestion-and-curation-gcp`
- **Archivo**: `front/public/blog/posts/field-notes/neo4j-ingestion-and-curation-gcp.md`
- **Fecha**: 2029-04-19
- **Título**: "Getting Data into Neo4j and Keeping It True"
- **Tags**: `["Neo4j", "Data Pipelines", "Data Engineering", "GCP", "BigQuery", "Entity Resolution", "Data Quality", "Data Curation", "Knowledge Graphs", "Banking", "ETL"]`
- **Notas**: B entera, G (2: Virtual Graph), E (7: vuelta a BigQuery).
- **Lugar en la serie**: tercero. Enlaza los posts 1 y 2 (`/blog/neo4j-thinking-in-graphs`,
  `/blog/neo4j-modeling-for-production`).

## Lo que el lector podrá decidir

1. Qué camino de carga usar desde GCP para cada caso (inicial, incremental, continuo).
2. Cómo hacer que una carga se pueda repetir sin duplicar ni perder.
3. Cómo curar: resolución de entidades, procedencia, borrados.

## Ideas

1. **Constraints first, then MERGE by key.** `MERGE` garantiza que el patrón existe, no que sea
   único; la restricción de unicidad crea el índice y bloquea la llave. `MERGE` del nodo por llave,
   luego la relación; el resto en `SET` u `ON CREATE`/`ON MATCH`. Mostrar el bloque de transferencias
   de `02-load.cypher` (probado). Trampas aquí: `MERGE` del patrón completo, propiedades de más en
   el `MERGE`, `null` en la llave (error 22N31).
2. **Batches, not one giant transaction.** `CALL (row) { } IN TRANSACTIONS OF n ROWS`, empezar en
   1000 y duplicar; `ON ERROR CONTINUE | BREAK | FAIL | RETRY`; `REPORT STATUS`. Los lotes no son
   atómicos: por eso la carga debe ser re-ejecutable. `ON ERROR CONTINUE` esconde datos malos si no
   se mira el reporte. Dibujo: anatomía de un lote (sequence o flowchart).
3. **Parallel only when batches do not touch.** `IN CONCURRENT TRANSACTIONS` y los deadlocks en
   nodos densos; receta: pre-crear los densos, ordenar la entrada, `ON ERROR RETRY ... THEN
   CONTINUE`, `DISJOINT BY` (Cypher 25, desde 2026.06; verificar sintaxis en la nota B antes de
   usarla, y probarla si es posible). Dibujo: deadlock en dos hilos y la salida.
4. **The initial load is offline.** `neo4j-admin database import` para el volumen inicial (base
   vacía en modo full; incremental en Enterprise desde block format). No pasa por el log de
   transacciones: CDC no lo ve. Medida propia del caso: la carga Cypher de unas 75.000 entidades y
   130.000 relaciones toma menos de un minuto en un portátil; no es benchmark, es escala.
5. **Three ways in from GCP.** Tabla: Dataflow template `Google_Cloud_to_Neo4j` (preview, job spec
   JSON, tipos no soportados), Aura Import Service (API v2beta1), Spark Connector en Dataproc
   (Overwrite sin restricción duplica en silencio), y el camino continuo: CDC (Enterprise y Aura)
   con Kafka Connect hacia Pub/Sub. Virtual Graph como cuarto camino: no cargar. De vuelta a
   BigQuery no hay conector oficial: `gds-bigquery` es experimental; lo normal es exportar con
   código propio. Dibujo: pipeline completo en GCP (`architecture-beta`): BigQuery, GCS, Dataflow o
   Dataproc, Neo4j, CDC, Pub/Sub, BigQuery.
6. **CDC is a stream, not a replica.** Modos FULL y DIFF, qué no copia (metadatos, IDs internos),
   la retención del log de transacciones (si el consumidor cae más que la retención, pierde el
   hilo), conector de Kafka 6.x no lee eventos de fuentes 5.x. Dibujo: retención de CDC en una
   línea de tiempo.
7. **Provenance makes the graph auditable.** Cada nodo con `loadRunId` y un nodo `LoadRun` (como
   el caso), más fuente y hash si hace falta. Borrados como evento explícito: el grafo derivado no
   se entera solo de que algo se borró en la fuente. Linaje, borrados y datos tardíos no tienen
   guía oficial de Neo4j: lo que se propone es diseño propio, y decirlo.
8. **Entity resolution is curation, not a load step.** Reglas deterministas en Cypher para lo
   claro (teléfono y correo compartidos: 15 pares en el caso, probado); full-text con analizador
   que pliega tildes para candidatos difusos (trampa real encontrada: el analizador estándar no
   encuentra "María" con "Maria"); WCC sobre identificadores compartidos (en el caso agrupa el
   anillo de seis y los quince pares, probado con `04-gds.cypher`); revisión humana para lo
   dudoso. Un solo enlace falso une dos grupos en WCC. Dibujo: ruta de resolución de entidades.

## Diagramas (cinco a ocho)

1. The map.
2. Anatomía de un lote.
3. Deadlock y la salida.
4. Pipeline en GCP (`architecture-beta`).
5. Retención de CDC (timeline o flowchart).
6. Ruta de resolución de entidades.
7. Opcional: modelo de procedencia.

## Traps (de la nota B)

`MERGE` del patrón completo; `ON ERROR CONTINUE` sin mirar el reporte; lotes no atómicos tratados
como atómicos; admin import invisible para CDC; consumidor de CDC caído más que la retención;
Spark Overwrite sin restricción; `apoc.periodic.iterate` con `parallel: true` (deprecado desde
2026.04); el puente falso de WCC; restricciones que fallan al crearse sobre datos sucios.

## Decisions

Carga inicial: admin import o Cypher por lotes; continuo: CDC, eventos propios o recarga
programada; copiar o Virtual Graph; resolución de entidades: reglas, WCC, similitud o motor externo.

## Ya en el blog

`ontology-production-pipeline-gcp`, `populating-knowledge-graph-llms-banking`,
`knowledge-base-curation`, `graph-fraud-detection-rings-synthetic-identity`.
