# Post 7: Graph Analytics That Pay Their Way

- **Slug**: `neo4j-graph-analytics-gds`
- **Archivo**: `front/public/blog/posts/field-notes/neo4j-graph-analytics-gds.md`
- **Fecha**: 2029-05-17
- **Título**: "Graph Analytics That Pay Their Way"
- **Tags**: `["Neo4j", "Graph Theory", "Fraud Detection", "Entity Resolution", "BigQuery", "GCP", "Data Science", "Banking", "Knowledge Graphs", "Best Practices"]`
- **Notas**: E entera (incluido el "Banco de casos"), B (8), G (2).
- **Lugar en la serie**: séptimo; abre la parte "uso". Enlaza 1 a 6 (los 4 a 6 existirán al publicarse).
- **Verificación**: GDS 2026.10.2 corre en el servidor local. Probar: `gds.graph.project.estimate`,
  proyección Cypher con la función de agregación, WCC (ya en `caso/04-gds.cypher`), PageRank o
  betweenness sobre la red de propiedad (`OWNS`) o de transferencias, Louvain o Leiden sobre
  la proyección de identificadores compartidos, FastRP (embeddings) con `mutate` y `stream`, y
  `gds.graph.drop`. Los modos `write` modifican datos: usar `stream`, `stats` o `mutate` (que
  escriben solo en la proyección), y si se usa `write`, reconstruir al final con
  `caso/verify.sh`. Aura Graph Analytics y el cliente Python con sesiones no corren en local:
  vienen de la documentación y se marcan.

## Lo que el lector podrá decidir

1. Si su pregunta necesita GDS o le basta Cypher, SQL o un dataframe.
2. Dónde correr el cómputo: plugin en la base, secundario dedicado o sesión efímera.
3. Cómo llevar el resultado de vuelta a BigQuery y a los analistas.

## Ideas

1. **GDS copies the graph into memory and computes there.** Project, Run, Write; la proyección
   vive en el heap hasta `gds.graph.drop`. Cuatro modos: `stream`, `stats`, `mutate`, `write`.
   Dibujo: la tubería Project, Run, Write con los cuatro modos como salidas.
2. **The projection is the analytical decision.** Qué es nodo, qué es relación, dirección,
   pesos, agregación de paralelas. La proyección Cypher actual es una función de agregación
   (`WITH gds.graph.project(...) AS g`). Ejemplo probado: clientes y sus identificadores
   (bipartito) proyectados como clientes conectados por identificador compartido (monopartito),
   como en el caso. Dibujo: bipartito a monopartito. Trampa de la proyección Cypher: todos los
   nodos reciben el mismo conjunto de propiedades.
3. **Estimate before you project.** `.estimate` devuelve memoria mínima y máxima. Mostrar la
   salida real del caso.
4. **Algorithm families, in one table.** Centralidad, comunidades, similitud, caminos,
   embeddings, predicción de enlaces; tier (production, beta, alpha); qué pregunta del banco
   responde cada familia; un resultado real del caso por familia donde se pueda (WCC: anillo y
   duplicados; centralidad sobre la red de propiedad; comunidades sobre identificadores;
   FastRP). Los pipelines de ML de GDS son beta o alpha.
5. **Where to run it.** Plugin en la base productiva (compite por heap y CPU), secundario
   dedicado, o Aura Graph Analytics (sesiones efímeras, aisladas, por minuto, con memoria fija y
   TTL, pueden alimentarse desde pandas sin base Neo4j; precio público como orden de magnitud,
   con fuente). Dibujo: tres lugares para correr, en un eje de aislamiento frente a costo fijo.
6. **The BigQuery round trip.** SQL a DataFrames, sesión standalone, `gds.graph.construct`,
   algoritmo, resultado a DataFrame, carga a BigQuery con código propio; `gds-bigquery` es
   experimental. Fragmento Python del cliente `graphdatascience` tomado de la documentación,
   marcado como no ejecutado aquí. Dibujo: `architecture-beta` del viaje de ida y vuelta.
7. **Analysts do not write Cypher.** Explore (Bloom) con perspectivas y frases de búsqueda,
   Dashboards; los nombres cambiaron en la consola de Aura (Bloom pasó a Explore, Browser a
   Query): decirlo sin afirmar más de lo verificado.
8. **The value is the network signal, not the algorithm.** Banco de casos (de la nota E): fraude,
   AML, beneficiario final, 360, linaje, accesos; patrón de grafo, algoritmo o consulta, y si la
   cifra es del proveedor. Las cifras sin metodología se dicen como tales. Árbol de decisión
   "¿necesito GDS?" (flowchart).

## Diagramas (cinco a siete)

1. The map. 2. Project, Run, Write. 3. Bipartito a monopartito. 4. Tres lugares para correr.
5. Viaje a BigQuery (`architecture-beta`). 6. Árbol "¿necesito GDS?".

## Traps

GDS en el clúster productivo; proyectar todo; la proyección Cypher como Cypher normal; sesiones
AGA con memoria o TTL mal elegidos; solo propiedades numéricas en sesiones; esperar algoritmos en
Virtual Graph; el conector de BigQuery en producción; pipelines de ML beta como estables; cifras de
comunicados como resultados; olvidar `gds.graph.drop`.

## Decisions

GDS o Cypher o SQL; dónde correr; algoritmo por pregunta; resultado como propiedad en el grafo o
tabla en BigQuery.

## Ya en el blog

`graph-analytics-gds-execution-model`, `centrality-communities-in-practice`,
`node-embeddings-fastrp-node2vec-graphsage`, `graph-fraud-detection-rings-synthetic-identity`,
`organizational-network-analysis-company-graph`, `pagerank-eigenvectors`.
