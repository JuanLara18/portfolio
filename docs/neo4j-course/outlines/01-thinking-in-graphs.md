# Post 1: Thinking in Graphs with Neo4j

- **Slug**: `neo4j-thinking-in-graphs`
- **Archivo**: `front/public/blog/posts/field-notes/neo4j-thinking-in-graphs.md`
- **Fecha**: 2029-04-05
- **Título**: "Thinking in Graphs with Neo4j"
- **Tags**: `["Neo4j", "Graph Databases", "Knowledge Graphs", "Data Modeling", "Data Architecture", "GCP", "BigQuery", "Banking", "Enterprise Data", "Best Practices"]`
- **Notas**: A (ideas 1 a 3, 6, 9), B (1, 7), C (sección "Alternativas GCP"), E (8), G (2).
- **Lugar en la serie**: abre el curso. Presenta Kestrel Bank y las tres tesis. Debe decir al final
  qué viene en los nueve posts siguientes, en una lista corta sin enlaces.

## Lo que el lector podrá decidir

1. Si su problema es de grafo (o es un join que se disfraza de grafo).
2. Si materializa en Neo4j, sincroniza, o consulta sin copiar (Virtual Graph, BigQuery Graph).
3. Cómo leer y escribir el Cypher que necesita para empezar.

## Ideas

1. **A graph database stores connections as data.** El grafo de propiedades en cuatro piezas:
   nodos, labels, relaciones (siempre dirigidas, siempre con tipo), propiedades. Schema optional no
   es schema less. Dibujo: un fragmento de Kestrel Bank con un `Customer:Person`, su `Account`, una
   `Transfer` y el `Device` que usa (flowchart o similar, cuatro piezas rotuladas).
2. **The traversal is cheap; the join does not exist.** En SQL, "clientes que comparten
   dispositivo con un cliente marcado" son joins encadenados cuyo costo crece con las tablas; en el
   grafo es seguir punteros desde un punto de entrada. Explicar índice libre de adyacencia en dos
   frases y enlazar `/blog/graph-engine-internals-index-free-adjacency`. Dibujo: tabla a grafo
   (tres tablas con FK y una de unión, a la izquierda; el grafo a la derecha).
3. **When a graph pays, and when it does not.** Paga cuando las preguntas recorren relaciones de
   profundidad variable o desconocida (fraude, propiedad, linaje, impacto, recomendación, 360).
   No paga para agregaciones sobre una tabla ancha, series de tiempo, reportes de BI, o cuando las
   relaciones son pocas y fijas. Tabla de casos sí y no.
4. **Cypher in ten patterns.** Sobre el caso, cada uno de una a cuatro líneas, probados: MATCH con
   patrón; filtro con WHERE; agregación con `count` y `collect`; `COUNT { }` para grado;
   longitud variable con camino cuantificado `{1,3}`; `OPTIONAL MATCH`; `MERGE` por llave;
   `CALL () { } IN TRANSACTIONS`; `shortestPath` o `SHORTEST 1`; parámetros `$`. Mencionar que
   Cypher 25 es el lenguaje que evoluciona (default de las bases nuevas desde 2026.02) y Cypher 5
   quedó congelado; prefijo `CYPHER 25` por consulta. Enlazar `/blog/gql-standard-cypher-sqlpgq`
   para GQL. Formato compacto: una tabla "pregunta | Cypher" o bloques muy cortos.
5. **Thesis one: the graph is almost always a derived store.** La verdad vive en BigQuery o
   AlloyDB. Consecuencias que el curso desarrolla: carga re-ejecutable, procedencia, se puede
   reconstruir, el gobierno se hereda de la fuente.
6. **Thesis two: copy, sync, or do not copy.** Tres maneras de tener un grafo sobre datos de GCP:
   Neo4j materializado (milisegundos, algoritmos, escrituras), Neo4j con CDC (frescura), o consultar
   sin mover: Virtual Graph de Neo4j (GA en Aura desde noviembre de 2026 según el blog de Neo4j;
   solo lectura, Cypher traducido a SQL, latencia de segundos a minutos, sin OPTIONAL MATCH ni
   shortest path) o BigQuery Graph de Google (GQL nativo sobre tablas). Spanner Graph para
   transaccional distribuido (enlazar `/blog/spanner-graph-for-knowledge-and-agents`). Dibujo: el
   mapa de las tres maneras (flowchart TD con BigQuery arriba y tres caminos). Tabla de decisión.
7. **Thesis three: control lives in the database.** Un párrafo: roles y privilegios sobre el
   subgrafo, para personas y agentes. Anticipa los posts de gobierno y de agentes.
8. **Kestrel Bank, the case for the whole course.** El modelo del caso en un diagrama (puede ser
   `erDiagram` adaptado o flowchart con labels), qué hay sembrado (anillo de fraude, cadena de
   beneficiario final, cuenta de tesorería densa, duplicados, historia de riesgo, documentos) y que
   el código vive en el repositorio del blog bajo `docs/neo4j-course/caso/` (link a GitHub:
   `https://github.com/JuanLara18/portfolio/tree/main/docs/neo4j-course/caso`). Mostrar dos
   consultas con resultado real: los dispositivos compartidos del anillo y la cadena de la PEP con
   participación efectiva 0,42.

Orden sugerido: entrada, The map, ideas 1, 2, 3, 8 (el caso), 4 (Cypher sobre el caso), 5, 6, 7,
Traps, Decisions, "What comes next" (lista de los nueve posts por título), Going Deeper. Puedes
fusionar 5 a 7 bajo un `##` "Three ideas that run through the course" con `###` por tesis.

## Diagramas (cinco a siete)

1. The map (mindmap o flowchart del post).
2. Cuatro piezas del grafo de propiedades sobre el caso.
3. Tabla a grafo.
4. El modelo de Kestrel Bank.
5. Copy, sync, or do not copy.
6. Opcional: el anillo de fraude como subgrafo (seis clientes, dos dispositivos, una dirección).

## Traps (candidatas)

- Usar el grafo como lago de datos: cargar todo "por si acaso".
- Elegir grafo porque está de moda cuando la pregunta es una agregación.
- Traducir el esquema relacional tabla por tabla (lo desarrolla el post 2).
- Creer que schema optional significa que no hace falta esquema.
- Esperar de Virtual Graph lo mismo que de un Neo4j materializado.

## Decisions (candidatas)

Materializar, sincronizar o consultar sin copiar; Neo4j, BigQuery Graph o Spanner Graph; Cypher 25
o Cypher 5 en código nuevo (25).

## Ya en el blog (enlazar, no repetir)

`graph-engine-internals-index-free-adjacency`, `choosing-a-graph-engine-2026`,
`gql-standard-cypher-sqlpgq`, `spanner-graph-for-knowledge-and-agents`, `knowledge-graphs-practice`,
`graph-theory-mathematics-of-connections`.
