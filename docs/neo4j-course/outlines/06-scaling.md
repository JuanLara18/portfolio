# Post 6: How Neo4j Scales, and Where It Stops

- **Slug**: `neo4j-scaling-and-limits`
- **Archivo**: `front/public/blog/posts/field-notes/neo4j-scaling-and-limits.md`
- **Fecha**: 2029-05-10
- **Título**: "How Neo4j Scales, and Where It Stops"
- **Tags**: `["Neo4j", "Performance", "Scalability", "Graph Databases", "Data Architecture", "Infrastructure", "Best Practices", "Banking", "GCP"]`
- **Notas**: C (ideas 2, 4, 6, 8, 10; trampas), G (6).
- **Lugar en la serie**: sexto, cierra la parte "empresa". Enlaza 1 a 5.
- **Verificación**: buena parte corre en local. `PROFILE` y `EXPLAIN` sobre el caso: la consulta
  del anillo con caminos cuantificados, la de la cuenta densa `A900000`, un `MERGE` de relación entre
  nodos recién creados que provoque `Eager`, un producto cartesiano accidental. Los runtimes:
  Community trae slotted por defecto; probar si `CYPHER runtime=pipelined` o `parallel` están
  disponibles en Community y decir lo que pase. Memoria: leer la configuración del servidor local.

## Lo que el lector podrá decidir

1. Por qué una consulta es lenta, leyendo el plan.
2. Cuánta memoria y de qué tipo necesita el servidor.
3. Qué peldaño de escala sube cuando una máquina no basta, y cuándo Neo4j no es la respuesta.

## Ideas

1. **Read the plan before tuning anything.** `PROFILE` ejecuta y muestra filas estimadas contra
   reales, db hits y memoria; `EXPLAIN` no ejecuta. Señales: `CartesianProduct`, `Eager`,
   `NodeByLabelScan` donde debería haber un `NodeIndexSeek`, estimaciones muy lejos de lo real.
   Mostrar un plan real del caso (recortado) y qué cambiar. Dibujo: un plan pequeño con las dos
   señales marcadas.
2. **Start from the selective side.** La consulta que empieza en `A900000` recorre 33.000
   transferencias; la que empieza en un cliente recorre unas pocas. Medir con `PROFILE` en local y
   dar los números (db hits) como lo que son: un portátil, no un benchmark.
3. **Eager is a symptom, not a sin.** Importa con presión de memoria, sobre todo en cargas con
   `MERGE` de relación entre nodos recién creados; arreglo: `MATCH` de los extremos ya cargados, o
   separar la carga de nodos y relaciones. No perseguirlo por reflejo.
4. **Memory in three buckets, plus what lives outside.** Heap (inicial igual a máximo), page cache,
   memoria de transacciones; índices vectoriales y Lucene fuera del page cache; en GKE el límite del
   pod cubre todo. Dibujo: la RAM del servidor como barra apilada (`block-beta` o `xychart`).
5. **Runtimes.** Slotted (default en Community), pipelined (default en Enterprise y Aura),
   parallel (solo lectura, para consultas analíticas largas; peor en consultas cortas y bajo
   concurrencia).
6. **The scaling ladder.** Un servidor; secundarios (escala lectura); CCDR (lectura cerca y DR);
   bases compuestas (federación por dominio, sin relaciones entre grafos); Infinigraph (reparte
   propiedades en shards; la estructura vive entera en un solo shard; solo autogestionado, edición
   aparte, GA anunciado en enero de 2026 sobre la función de 2025.12; sin caso público de producción
   ni benchmark independiente). Dibujo: escalera de escala con lo que escala cada peldaño. Dibujo
   aparte: Infinigraph (un graph shard, N property shards).
7. **Where it stops.** Las escrituras van a un escritor por base: el techo de escritura es una
   máquina. La estructura en Infinigraph también. Cifras como "100 TB y más" son del comunicado.
   Cuándo mirar otra cosa: BigQuery Graph para análisis sobre el lago, Spanner Graph para
   transaccional distribuido, GDS en sesiones efímeras para cómputo (post 7). Tabla.

## Diagramas (cinco a siete)

1. The map.
2. Plan leído con `Eager` y `CartesianProduct` (flowchart TD del plan).
3. Memoria en cubos.
4. Escalera de escala.
5. Infinigraph.
6. Opcional: lado selectivo frente a lado denso.

## Traps

Bases compuestas como sharding transparente; Infinigraph como solución a estructura enorme; más
primarios para escribir; parallel runtime por defecto; perseguir `Eager` por reflejo; memoria fuera
del heap ignorada en el pod; empezar el recorrido en el nodo denso; confiar en cifras de comunicado.

## Decisions

Qué peldaño subir; runtime; dónde correr análisis pesado; Neo4j, BigQuery Graph o Spanner Graph
cuando el techo es la escritura.

## Ya en el blog

`graph-engine-internals-index-free-adjacency`, `choosing-a-graph-engine-2026`,
`spanner-graph-for-knowledge-and-agents`, `graph-analytics-gds-execution-model`.
