# Plan del curso (v1, 2026-11-28)

Hecho con las notas A a F y la verificación G. Lo marcado [Abierto] lo decide el autor.

## Objetivo

Que un ingeniero o arquitecto de datos pase de "sé qué es un grafo" a poder diseñar, desplegar,
gobernar, escalar y explotar Neo4j como pieza transversal de una empresa sobre GCP, y a saber
dónde encaja en IA. No es un tutorial de Cypher ni un folleto de producto: es criterio.

## Tres tesis que atraviesan el curso

Salieron de la investigación y le dan columna vertebral; cada post las retoma.

1. **El grafo casi siempre es un almacén derivado.** La verdad sigue en BigQuery o AlloyDB. Eso
   decide la carga (re-ejecutable, con procedencia), el gobierno (el grafo hereda la
   clasificación de la fuente) y la arquitectura (se puede reconstruir).
2. **Hay tres maneras de tener un grafo sobre datos de GCP: copiar, sincronizar o no copiar.**
   Neo4j materializado, Neo4j con CDC, o consultar sin mover (Virtual Graph de Neo4j, GA en Aura
   desde el 23 nov 2026; BigQuery Graph de Google, GA desde el 1 sep 2026). Cada una compra algo
   distinto: milisegundos y algoritmos, frescura, o cero copia. Elegir es la primera decisión.
3. **El control vive en la base, no en el prompt.** Para personas y para agentes: roles,
   privilegios sobre el subgrafo, esquema declarado. Un agente que "no ve" un dato lo ve porque
   el rol lo oculta, y eso tiene consecuencias (lo oculto desaparece en silencio).

## Qué lo distingue de lo que ya hay en el blog

La línea Knowledge & Graphs tiene unos 36 posts sobre el porqué. Ninguno es un recorrido de oficio
sobre un motor concreto con las nueve miradas de una empresa. El curso es ese recorrido y
**enlaza** a esos posts para la profundidad.

## Formato de cada post (el estilo *All the Math You Missed*)

- **2.500 a 3.500 palabras de cuerpo** contando código (así calcula el sitio la lectura).
- **Cinco a ocho diagramas.** El dibujo explica; la prosa lo acompaña. `architecture-beta` en cada
  post de sistema.
- Esqueleto fijo:
  1. *Qué vas a poder decidir* (tres líneas).
  2. *El mapa*: un diagrama de todo el post.
  3. *Ideas numeradas*: un `##` por idea. Enunciado en una frase, dibujo, el mínimo de Cypher o
     configuración, y "En GCP" cuando aplica.
  4. *Trampas*: tabla "parece buena idea | por qué no | en su lugar".
  5. *Decisiones*: tabla de las elecciones del post y cuándo cada opción.
  6. *Más a fondo*: posts del blog y tres a cinco fuentes externas.
- **Caso conductor**: el grafo de un banco ficticio (clientes, cuentas, transacciones, dispositivos,
  productos, canales, empleados, documentos de políticas y procedimientos). Script Cypher único,
  verificado contra un Neo4j real.
- **Estado de cada pieza a la vista**: GA, preview, Labs o anunciado, con versión. Las cifras del
  proveedor se presentan como tales.
- Sin años como afirmación del presente: se ancla a versiones (Neo4j 2026.10, Cypher 25,
  5.26 LTS). En inglés.

## Temario

Serie `neo4j-in-the-enterprise`, nueve posts. Columna "Notas": de dónde sale el material.

### 1. Thinking in graphs with Neo4j
*Miradas: base. Notas: A (1 a 3, 6, 9), B (1, 7), C (alternativas), E (8).*

- El grafo de propiedades en cuatro piezas; schema optional no es schema less.
- Cuándo un grafo paga: el recorrido es barato, el join no existe. Cuándo no paga.
- Cypher en diez patrones, sobre el caso conductor. Cypher 25 es el que evoluciona; Cypher 5
  quedó congelado.
- Las tesis 1 y 2: almacén derivado; copiar, sincronizar o no copiar (Neo4j, Virtual Graph,
  BigQuery Graph, Spanner Graph).
- Dibujos: las cuatro piezas; tabla a grafo; el mapa de las tres maneras; el caso conductor.
- Trampas: usar el grafo como lago de datos; elegir grafo por moda.
- En el blog: `graph-engine-internals-index-free-adjacency`, `choosing-a-graph-engine-2026`,
  `gql-standard-cypher-sqlpgq`, `spanner-graph-for-knowledge-and-agents`.

### 2. Modeling a graph that survives production
*Miradas: modelar bien, buenas prácticas, NO hacer. Notas: A (2 a 8, 10).*

- Se modela desde las preguntas: el ciclo preguntas, borrador, datos de prueba, medir, refactorizar.
- Regla de decisión: nodo, relación, propiedad o label.
- Relaciones específicas; el nodo intermedio como la hiperarista que Neo4j no tiene.
- Tiempo y versiones: estados con `LATEST`, `validFrom`/`validTo`; el bitemporal es a mano.
- Supernodos: cómo nacen (valores de baja cardinalidad como nodos) y cómo se parten.
- El esquema como contrato: restricciones y graph types (GA en 2026.06; abiertos).
- Dibujos: mismo hecho, tres modelos; `Employment` como hiperarista; supernodo y buckets;
  versionado; graph type abierto; ciclo de modelado.
- Trampas: `MERGE` sin unicidad; `:Status` y `:Country` como nodos; `RELATED_TO`; `ALTER` de graph
  type que olvida elementos; copiar el Cypher de versionado oficial (no parsea).
- En el blog: `knowledge-graphs-practice`, `tbox-abox-schema-facts-distinction`,
  `senior-data-modeling-query-patterns-database-design`.

### 3. Getting data in and keeping it true
*Miradas: curar, GCP. Notas: B entera; G (Virtual Graph).*

- Restricciones primero; `MERGE` por llave y luego la relación.
- Lotes con `CALL {} IN TRANSACTIONS`: tamaño, `ON ERROR`, `REPORT STATUS`; paralelo solo si los
  lotes no se tocan (`DISJOINT BY`, Cypher 25).
- Carga inicial con `neo4j-admin import` (invisible para CDC); incremental en Enterprise.
- Caminos en GCP: Dataflow (preview), Import Service, Spark en Dataproc, CDC con Kafka Connect a
  Pub/Sub; de vuelta a BigQuery no hay conector oficial.
- Curación: resolución de entidades (reglas, WCC, similitud, revisión humana), procedencia por
  corrida, borrados como evento.
- Dibujos: las tres vías; pipeline completo en GCP (`architecture-beta`); anatomía de un lote;
  deadlock en dos hilos; ruta de resolución de entidades; modelo de procedencia; retención de CDC.
- Trampas: `MERGE` del patrón completo; `ON ERROR CONTINUE` que esconde datos malos; lotes no
  atómicos; CDC caído más que la retención; el puente falso de WCC.
- En el blog: `ontology-production-pipeline-gcp`, `populating-knowledge-graph-llms-banking`,
  `knowledge-base-curation`.

### 4. Deploying Neo4j on GCP
*Miradas: infra, arquitectura, despliegue. Notas: C (1 a 5, 7, 9), D (7), G (3, 7).*

- Aura es un producto, no "Neo4j hospedado": lo que ganas y lo que no puedes operar.
  Qué plan da qué: multi zona y SLA en Business Critical; PSC y CMK en GCP solo en VDC.
- Autogestionado en GKE: Helm, `pd-ssd`, tres zonas, respaldo a `gs://`, CCDR entre regiones.
- El clúster: servidores separados de bases; un escritor por base; los secundarios escalan lectura.
- El enrutamiento es del driver: `neo4j://`, direcciones anunciadas, bookmarks.
- Versiones: calendario mensual frente a 5.26 LTS; no hay downgrade; vigilar notas (2026.08.0).
- Hub and spoke: dónde queda Neo4j, cómo llegan Cloud Run, GKE y Apigee.
- Dibujos: clúster de servidores y bases; enrutamiento; hub and spoke con Aura y PSC
  (`architecture-beta`); hub and spoke con GKE; árbol Aura o autogestionado.
- Trampas: balanceador delante de `neo4j://`; más primarios para escribir más; CMK "después";
  actualizar sin plan de vuelta.
- En el blog: `enterprise-graph-mcp-architecture-gcp`, `production-graph-stack-agents-mcp-ontologies`.

### 5. Governing the graph
*Miradas: gobierno. Notas: D entera; A (7, 8); G (5).*

- Tres capas: autenticar, asignar roles, privilegios sobre el subgrafo (`TRAVERSE`, `READ`, `MATCH`).
- `DENY` gana; lo prohibido para leer desaparece en silencio.
- SSO con OIDC; ABAC (GA 2026.03.1; en Aura solo BC y VDC) frente a PBAC (filtro por valor).
- Aura: plano de gestión y plano de datos separados.
- Auditoría: `security.log` y `query.log` hacia Cloud Logging; PII en los logs.
- Esquema como contrato en git: graph types y migraciones por ambiente.
- PII y borrado: separar nodos PII, propagar el borrado (diseño propio, marcado como tal).
- Multi inquilino: base por inquilino, labels con RBAC o instancias.
- Dibujos: capas de acceso; mismo grafo visto por dos roles; matriz GRANT y DENY; planos de Aura;
  flujo de auditoría (`architecture-beta`); esquema como contrato.
- Trampas: `DENY` que se cree deshacer con `GRANT`; PBAC que falla abierto; ABAC por ausencia de
  etiqueta; `query.log` con PII; granularidad fina sin medir.
- En el blog: `dama-dmbok-data-governance`, `knowledge-catalog-vs-ontologies`.

### 6. How Neo4j scales, and where it stops
*Miradas: escala, buenas prácticas. Notas: C (2, 4, 6, 8, 10), G (6).*

- Leer un plan: `PROFILE`, filas estimadas contra reales, `Eager`, `CartesianProduct`.
- Memoria en tres cubos, más lo que vive fuera (índices vectoriales, Lucene).
- Runtimes: el paralelo no es acelerador general.
- La escalera de escala: un servidor, secundarios, bases compuestas, Infinigraph. Qué escala
  cada peldaño. Infinigraph reparte propiedades, no estructura; solo autogestionado.
- Dónde se detiene, con honestidad: las escrituras van a un escritor; cifras sin benchmark.
- Dibujos: plan leído; los cubos de memoria; escalera de escala; Infinigraph.
- Trampas: compuestas como sharding transparente; perseguir `Eager` por reflejo; memoria fuera del
  heap en un pod de GKE; parallel runtime por defecto.
- En el blog: `graph-engine-internals-index-free-adjacency`.

### 7. Graph analytics that pay their way
*Miradas: análisis, casos de uso. Notas: E entera.*

- GDS copia a memoria y calcula: Project, Run, Write; cuatro modos.
- La proyección es la decisión analítica; estimar antes de proyectar.
- Dónde correr: plugin en la base, secundario dedicado, sesión de Aura Graph Analytics.
- La vuelta por BigQuery: SQL, pandas, sesión, algoritmo, DataFrame.
- El analista no escribe Cypher: Explore y Dashboards.
- Casos: el valor viene de la señal de red (fraude, AML, beneficiario final, 360, linaje, acceso).
  Banco de casos con cifras marcadas como del proveedor.
- Dibujos: tubería Project, Run, Write; ciclo de una sesión AGA; tres lugares para correr;
  bipartita a monopartita; árbol "¿necesito GDS?".
- Trampas: GDS en el clúster productivo; proyectar todo; pipelines de ML Beta como estables; cifras
  de comunicados como resultados.
- En el blog: `graph-analytics-gds-execution-model`, `centrality-communities-in-practice`,
  `node-embeddings-fastrp-node2vec-graphsage`, `graph-fraud-detection-rings-synthetic-identity`.

### 8. Meaning on top of the graph
*Miradas: capa semántica, ontologías. Notas: F (2, 3, 7 a 9; Mapa de capas), G (1).*

- La respuesta a "¿la capa semántica va acá?": dos sentidos. La de BI dice cómo se calcula X; el
  catálogo, dónde está X y quién lo gobierna; la ontología, qué es X y qué reglas aplican.
- La pila en seis capas, con dueño en cada una.
- Ontología frente a esquema frente a graph type; n10s y SHACL (Labs, no en Aura).
- Para datos analíticos, el grafo guarda metadatos como punteros, no copias.
- Lo escrito y lo ganado: la ontología la aprueban personas; la memoria la escriben agentes.
- Lo anunciado: Ontology Graph Specification, Context Engine (preview privado).
- Dibujos: la pila en capas; ontología, esquema y datos; lo escrito y lo ganado.
- Trampas: confundir capa de BI con capa de conocimiento; la ontología que nunca termina; Labs en
  el camino crítico.
- En el blog: `ontologies-building-knowledge-bases`, `knowledge-catalog-vs-ontologies`,
  `lookml-semantic-layer-data-modeling`, `apache-ossie-open-semantic-stack`,
  `modular-ontologies-core-domains-pattern`.

### 9. GraphRAG and agents on Neo4j
*Miradas: IA, lo actual y lo anunciado. Notas: F (1, 4 a 6, 10 a 12), D (10), G (4, 8, 9).*

- Un solo mapa: dos familias de retrievers (vector más recorrido; Text2Cypher) y un agente que elige.
- Grafo léxico frente a grafo de dominio; el esquema decide la calidad de la extracción.
- `SEARCH` vectorial con filtro dentro del índice (GA 2026.02).
- Tres puertas para agentes: Aura Agent (GA; corre en `europe-west1`), MCP oficial (v2.x), tus
  propias herramientas con plantillas Cypher.
- Seguridad: el rol de la base es la frontera; `read-cypher` y Text2Cypher no lo son.
- Memoria de agentes en el grafo: tres tipos.
- GraphRAG no gana por defecto: cuándo sí (varios saltos, resumen global) y cómo medirlo.
- Dibujos: árbol del retriever; los dos grafos; `SEARCH` con filtro; mismo agente, tres puertas
  (`architecture-beta`); local y global.
- Trampas: "GraphRAG siempre gana"; esquema libre en la extracción; resolución por nombre exacto;
  filtrar permisos después del vector; MCP de Labs expuesto.
- En el blog: `ontology-grounded-rag-chunks-in-nodes`, `ontology-to-agent-toolbox`,
  `graph-memory-temporal-agents-graphiti-cognee`, `graph-layer-in-production-mcp-build-vs-buy`.

### [Abierto] 10. Ten things that look right in Neo4j and are not
Post corto de cierre que reúne las mejores trampas de los nueve, con enlaces. Candidatas: `MERGE`
sin unicidad; valores de baja cardinalidad como nodos; balanceador delante de `neo4j://`; más
primarios para escribir; compuestas como sharding; `DENY` deshecho con `GRANT`; GDS en producción;
`read-cypher` como frontera; GraphRAG por defecto; Labs en el camino crítico.

## Fases

| Fase | Qué | Salida | Estado |
|---|---|---|---|
| 0 | Rama, worktree, espacio de notas | `post/neo4j-course`, `docs/neo4j-course/` | hecha |
| 1 | Investigación: seis frentes y una verificación | `notas/A` a `notas/G` | hecha |
| 2 | Caso conductor en Cypher verificado; outline de cada post con sus diagramas | `caso/`, outlines en `outlines/` | siguiente |
| 3 | Escritura en tandas: 1 a 3 base; 4 a 6 empresa; 7 a 9 análisis e IA (y 10) | posts con diagramas renderizados y revisados | |
| 4 | Revisión: vigencia por versión, enlaces, base de conocimiento, ruta de lectura, audio | serie lista; PDF del curso | |
| 5 | Publicación: un PR por tanda a `main` | tres PR | |

Escritura (fase 3): Opus redacta, a lo sumo dos posts en paralelo; Sonnet recorta y arregla
metadatos con una lista de lo que no se toca (diagramas incluidos). Antes de dar un post por
terminado: lint y render de diagramas mirando los PNG, validación estructural, enlaces.

## Skills y herramientas

| Pieza | Uso en el curso |
|---|---|
| `new-blog-post` (comando) | frontmatter, cabecera, audio; extensión y Going Deeper cambian por el formato del curso |
| `batch-blog-posts` (comando) | fechas en cola (después de 2029-03-29, cada 7 días) y lecciones de tandas |
| `blog-diagrams` (skill) | el corazón del formato: momentos visuales, lint, render, mirar los PNG |
| `find-blog-header` (comando) | cabeceras |
| `series.js` y `## Reading Paths` | la serie en el sitio; la ruta de lectura habilita `npm run pdf:series`, que da el curso como libro |
| `cuadernos` (skill) | opcional: notas y posts a un cuaderno de Gemini para repasar con podcast |

No hace falta una skill nueva. Si el formato funciona, se vuelve una variante de `new-blog-post`.

## Relación con la reestructuración

La serie entra como capítulo de la línea Knowledge & Graphs. Según D5 de
`docs/blog-restructure.md`, los posts nuevos van a `main` y `feat/blog-restructure` los recoge en
su siguiente fusión con `main`. Esta rama no toca `feat/blog-restructure`.

## Decisiones abiertas

- **N1.** Nueve posts, o diez con el de trampas.
- **N2.** Verificar el Cypher del caso: Aura Free (lo crea el autor) o Neo4j Community local con un
  JDK 21 portable (hay JDK 24 instalado, que Neo4j no soporta; Docker no corre aquí). Aura Free
  sirve además para probar graph types, `SEARCH` vectorial y Aura Agent.
- **N3.** Banco ficticio como caso conductor, o un dominio neutro.
- **N4.** Publicación por tandas (tres PR) o todo al final.
