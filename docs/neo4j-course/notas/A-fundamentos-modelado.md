# Nota A. Fundamentos, Cypher y modelado

Fecha de la investigación: 28 nov 2026. Versión vigente según el manual de operaciones: 2026.10 marcada "Current", 5.26 marcada LTS (https://neo4j.com/docs/operations-manual/current/changes-2025-2026/). La página de GQL conformance dice aplicar a 2026.06 (https://neo4j.com/docs/cypher-manual/current/appendix/gql-conformance/).

## 1. Fuentes revisadas

| URL | Qué es | Versión o fecha |
|---|---|---|
| https://graphacademy.neo4j.com/courses/ | Catálogo GraphAcademy, 71 cursos | consultado 28 nov 2026 |
| https://graphacademy.neo4j.com/courses/neo4j-fundamentals/1-graph-thinking/1-what-is-neo4j | Lección: nodos, labels, relaciones, propiedades | sin versión |
| https://graphacademy.neo4j.com/courses/cypher-fundamentals/ | Esquema del curso (leer y escribir, MERGE) | sin versión |
| https://graphacademy.neo4j.com/courses/cypher-intermediate-queries/ | Esquema (WHERE, WITH, UNWIND, CALL {}, parámetros) | sin versión |
| https://graphacademy.neo4j.com/courses/cypher-indexes-constraints/ | Esquema (unique, existence, key, range, text, full-text, hints) | sin versión |
| https://graphacademy.neo4j.com/courses/cypher-graph-types/ | Curso de 40 min sobre graph types | Cypher 25, Enterprise |
| https://graphacademy.neo4j.com/courses/modeling-fundamentals/ | Esquema: dominio, prueba y refactor, grafo de conocimiento | sin versión |
| https://graphacademy.neo4j.com/courses/workshop-optimization/4-graph-refactoring/1-why-refactor/ | Por qué y qué patrones de refactor | sin versión |
| https://neo4j.com/docs/getting-started/data-modeling/ y subpáginas tips, designs, versioning, tutorial, relational-to-graph, tools | Guía oficial de modelado | sin versión |
| https://neo4j.com/docs/cypher-manual/25/deprecations-additions-removals-compatibility/ | Qué trae Cypher 25 frente a Cypher 5 | hasta 2026.07 |
| https://neo4j.com/docs/cypher-manual/current/appendix/gql-conformance/ | Conformidad con ISO GQL | Neo4j 2026.06 |
| https://neo4j.com/docs/cypher-manual/current/schema/graph-types/ y /set-graph-types/ | Graph types: concepto y sintaxis | GA en 2026.06 |
| https://neo4j.com/release-notes/database/neo4j-2026-06/ | Release notes, 8 jul 2026 | 2026.06 |
| https://neo4j.com/blog/developer/graph-type-schema-enforcement-made-easy-preview/ | Blog de graph types, con nota de GA | preview, luego GA |
| https://neo4j.com/docs/cypher-manual/current/constraints/ y /schema/constraints/create-constraints/ | Tipos de constraint y sintaxis | current |
| https://neo4j.com/docs/cypher-manual/current/indexes/search-performance-indexes/overview/ | Range, text, point, token lookup | current |
| https://neo4j.com/docs/cypher-manual/current/indexes/semantic-indexes/vector-indexes/ | Vector indexes | GA desde 5.13 |
| https://neo4j.com/docs/cypher-manual/current/patterns/variable-length-patterns/ | Quantified path patterns | current |
| https://neo4j.com/docs/cypher-manual/current/clauses/let/ | LET | Cypher 25, 2025.06 |
| https://neo4j.com/blog/developer/neo4j-data-modeling-mcp-server/ | Data Modeling MCP server | v0.1.1, 25 jun 2025 |
| https://raw.githubusercontent.com/neo4j-contrib/neo4j-skills/main/neo4j-modeling-skill/SKILL.md | Reglas de modelado en repo neo4j-contrib, con etiquetas [official], [derived], [field] | referencia 2026.06 |
| https://learn.microsoft.com/fabric/graph/graph-relational-databases y búsquedas de crítica | Crítica vendor y de terceros (ver sección 5) | secundarias |

No se pudo leer (404, 403): lecciones profundas de modeling-fundamentals (refactoring patterns, modeling nodes), el artículo de supernodes en Medium (403), el de DZone (403). Ver Huecos.

## 2. Ideas esenciales

1. **Es un labeled property graph con cuatro piezas.** Nodos (entidades), labels (tipo, puede haber varios), relaciones (con tipo y dirección, siempre de un nodo a otro) y propiedades (clave valor en nodos y relaciones). Por defecto es schema-optional. Fuente: lección What is Neo4j.

2. **Se modela desde las preguntas, no desde las entidades.** El proceso oficial: casos de uso, borrador, probar las preguntas contra el borrador, cargar datos de prueba, probar rendimiento, refactorizar. Ningún modelo sirve a todas las consultas; se prioriza. Fuente: guía de modelado y modeling-tips.

3. **Nodo, relación, propiedad, label: una regla de decisión.** Nodo para lo que tiene identidad y es punto de entrada. Relación para una conexión dirigida entre dos cosas. Propiedad para un escalar que se lee con su padre. Label para pocas categorías estables usadas al recorrer o filtrar. Nunca un label para valores de alta cardinalidad. Fuente: neo4j-modeling-skill (marcada [official]/[derived]/[field] por regla; esta tabla es del repo de neo4j-contrib, no del manual). La guía oficial da un caso concreto: si filtras por rango de fechas, la fecha no debe ser una propiedad escondida sino un nodo o relación (modeling-tips).

4. **Intermediate node = la hiperarista que Neo4j no tiene.** Una relación une solo dos nodos. Cuando un hecho conecta más de dos entidades (Persona, Empresa, Rol), o la conexión tiene vida propia, se promueve a nodo (`Employment`). Sirve para compartir contexto, compartir datos y evitar nodos densos (el email como nodo). Fuente: modeling-designs. Heurística del skill: promover si tiene más de dos propiedades, si es sujeto de sus propias consultas, o si une más de dos entidades.

5. **Relaciones específicas, no genéricas.** `ACTED_IN`, `DIRECTED`, `RATED` antes que `RELATED_TO`. El tutorial oficial lo dice; el skill añade la regla gemela para labels (nada de `:Entity`, `:Thing`). La razón es que el tipo de relación es lo que el planner usa para podar el recorrido.

6. **El recorrido es lo barato, el join no existe.** Las claves foráneas pasan a ser relaciones, las tablas de unión pasan a ser relaciones (columnas como propiedades) o intermediate nodes, se quitan las claves técnicas y se conservan las de negocio con constraint unique. Fuente: relational-to-graph. Detalle del motor en el post ya existente (sección 9).

7. **Los constraints son el contrato de datos.** Uniqueness (disponible en todas las ediciones según la página), existence, property type y key (Enterprise). `MERGE` sin constraint de unicidad es receta de duplicados. Fuente: constraints/create-constraints y skill.

8. **Graph type: el esquema de una sola declaración (GA en 2026.06).** Se declara todo el modelo con `ALTER CURRENT GRAPH TYPE SET { ... }` y la base genera los constraints. Es open: solo restringe lo declarado. Cypher 25 y Enterprise. Fuente: docs graph-types y release notes 2026.06.

9. **Cypher 25 es la versión que evoluciona; Cypher 5 quedó congelado.** Desde 2025.06 coexisten; las novedades solo van a Cypher 25. Desde 2026.02 el `neo4j.conf` distribuido fija `db.query.default_language=CYPHER_25`. Se elige por consulta con el prefijo `CYPHER 5` o `CYPHER 25`. Fuentes: manual de operaciones y deprecations-additions.

10. **El tiempo no es nativo en el modelo: se modela.** Tres patrones oficiales: entity versioning (identidad inmutable más nodos `State`, con `LATEST`), time-based versioning (`validFrom`/`validTo`) y timeline tree. El bitemporal hay que armarlo a mano con dos pares de fechas. Fuente: docs/versioning y búsqueda (sin guía oficial bitemporal).

## 3. Lo nuevo y lo anunciado

| Cosa | Estado | Versión | Fuente |
|---|---|---|---|
| Cypher 25 coexistiendo con Cypher 5 | GA | 2025.06 | deprecations-additions |
| Default `CYPHER_25` en el `neo4j.conf` distribuido | GA | 2026.02 | changes-2025-2026 |
| En Aura, Cypher 25 default solo para organizaciones nuevas; instancias previas siguían en Cypher 5 | GA, con matices | cambio de Aura sin fecha verificada | búsqueda, ver Huecos |
| `LET`, `FILTER`, `NEXT`, `WHEN/ELSE`, `REPEATABLE ELEMENTS`, `DIFFERENT RELATIONSHIPS` | GA, solo Cypher 25 | 2025.06 | deprecations-additions |
| Etiquetas y tipos de relación dinámicos en expresiones de label | GA | 2025.07 | idem |
| `VECTOR` como tipo de valor, funciones `vector_*`, constraint de tipo VECTOR | GA | 2025.10 | idem |
| Cláusula `SEARCH` para índices vectoriales (preferida) | GA | 2026.01 | vector-indexes |
| Procedimientos `db.index.vector.queryNodes/queryRelationships` deprecados | deprecado | 2026.04 | vector-indexes |
| `ACYCLIC` en patrones de camino | GA | 2026.03 | patterns reference |
| `FOR` (expandir lista en filas, sintaxis GQL) | GA | 2026.04 | deprecations-additions |
| `IS [NOT] LABELED`, alias GQL de funciones (`char_length`, `collect_list`) | GA | 2026.04 y 2026.02 | idem |
| Graph types: `ALTER CURRENT GRAPH TYPE`, `SHOW CURRENT GRAPH TYPE` | preview en 2026.02 a 2026.05; **GA en 2026.06** (8 jul 2026) | 2026.06 | release notes 2026.06 |
| `SHOW CURRENT GRAPH TYPE AS GRAPH` | GA | 2026.07 (las docs discrepan: otra página dice 2026.05 y 2026.07) | deprecations-additions |
| Data Modeling MCP server | disponible, comunitario del repo `neo4j-contrib/mcp-neo4j`, artículo cita v0.1.1; PyPI lista hasta 0.8.1 | jun 2025 el artículo | blog, búsqueda |
| Cypher 25 `ALTER` de graph type con `ADD/DROP/ALTER` en importación incremental | GA | 2026.06 | release notes |

Cypher 5 se retiró a modo mantenimiento (solo bugs y seguridad). Siguiendo la página de removals, hay cosas de Cypher 5 que ya no existen en Cypher 25, entre ellas la opción `indexProvider` en la creación de índices y constraints, y referencias cruzadas de propiedades dentro de un solo `MERGE`. Siguen disponibles anteponiendo `CYPHER 5` (deprecations-additions).

GQL: ISO/IEC 39075:2024. Cypher declara soportar la mayoría de las características obligatorias, parte de las opcionales, y el grafo abierto (GG01). Hay obligatorias aún sin implementar (https://neo4j.com/docs/cypher-manual/current/appendix/gql-conformance/). El detalle de GQL frente a Cypher frente a SQL/PGQ ya está en el blog (sección 9).

## 4. Decisiones y trade-offs

| Decisión | Opciones | Cuándo cada una |
|---|---|---|
| Dónde guardar un atributo | Propiedad, label, nodo | Propiedad si se lee con el padre y no se filtra solo. Label si es categoría pequeña y estable usada para traversal. Nodo si tiene identidad, se comparte, o se filtra por rango o vecindad (fechas en consultas por rango, categorías jerárquicas). |
| Relación con datos | Propiedades en la relación, intermediate node | Propiedades si hay pocas y la relación no se consulta sola. Nodo si hay más de dos participantes, más de dos propiedades o consultas propias. |
| Relación específica o genérica | `ACTED_IN` vs `RELATED_TO {type}` | Específica casi siempre. Genérica solo si el tipo realmente es un dato que se explora (grafo de conocimiento con predicados abiertos), y se paga con menos poda y menos validación. |
| Historial | Entity versioning, validFrom/validTo, timeline tree | `LATEST` y estados para "actual contra historia" simple. validFrom/validTo para snapshots y diff. Timeline tree para agrupar por tiempo. Bitemporal: dos pares de fechas a mano. |
| Orden de elementos | Linked list simple, con `FIRST`/`LAST`, interleaved, doble | Simple con `NEXT` y `FIRST`; la doble no se recomienda porque una dirección es redundante (modeling-designs). Interleaved para un segundo orden contextual. |
| Esquema | Sin esquema, constraints sueltos, graph type | Constraints de unicidad siempre (cubren `MERGE`). Graph type en Enterprise 2026.06+ para el contrato completo. En Community, tipos validados en la aplicación (skill). |
| Dónde fijar el lenguaje | Default `CYPHER_25`, prefijo por consulta, `CYPHER 5` | Nuevas bases en Cypher 25. Código heredado se ancla con prefijo `CYPHER 5` hasta migrarlo. |
| Contra supernodos | Dirección de consulta, dividir tipos, dividir labels, buckets, joins hint | En ese orden de prioridad según el skill de neo4j-contrib (campo, no manual). |

## 5. Trampas

1. **Modelar como tablas.** Mantener claves técnicas, columnas de claves foráneas y valores por defecto. La guía relational-to-graph manda quitarlos y añadir unicidad sobre la clave de negocio. Alternativa: dibujar primero las preguntas.
2. **Guardar fecha como propiedad cuando se filtra por rango.** La guía oficial lo desaconseja (modeling-tips). Alternativa: nodo o estructura de tiempo. Fechas como `string` tampoco: usar `date()` o `datetime()` (skill).
3. **`MERGE` sin constraint de unicidad.** Duplicados bajo concurrencia y escaneos. Alternativa: crear el constraint antes de cargar, y poner `IF NOT EXISTS` en todo el DDL (skill).
4. **Dato de baja cardinalidad como nodo (`(:Status)`, `(:Country)`).** Crea un supernodo por diseño. Alternativa: label o propiedad. Los supernodos de dominio (aeropuerto, celebridad, hashtag) son inevitables y se mitigan; los de modelado no (skill, que sugiere umbral cercano a 100 mil relaciones; es heurística de campo).
5. **Relaciones genéricas y labels genéricos.** `RELATED_TO`, `:Entity`. Pierde poda del planner y legibilidad. Alternativa: verbos del dominio.
6. **Relación con más de dos participantes forzada en una relación.** Se pierde un participante o se duplica información. Alternativa: intermediate node. Nota: la guía dice que estos nodos suelen aparecer en el refactor, no al empezar.
7. **`ALTER CURRENT GRAPH TYPE ... ALTER` omitiendo partes.** El blog advierte que ALTER exige la definición completa del elemento y lo omitido deja de aplicarse. `DROP` quita la regla, no los datos (blog graph type).
8. **Esperar imponer un graph type sobre datos sucios.** Solo se puede fijar en una base poblada si los datos ya cumplen; si no, falla y hay que migrar primero (set-graph-types).
9. **Contar con constraints Enterprise en Community.** Existence, type y key son Enterprise; graph types también. Alternativa en Community: unicidad compuesta y validación en la aplicación.
10. **Doble `NEXT` en listas.** La lista doblemente enlazada duplica información; Cypher ya recorre en ambos sentidos (modeling-designs).
11. **Cargar índices y luego refactorizar masivamente.** El mantenimiento de índices pesa durante cambios grandes; mejor refactorizar y luego indexar (workshop-optimization, vía búsqueda; ver Huecos).
12. **Datos de prueba pequeños esconden problemas de rendimiento** (modeling-tips). Probar con volumen real antes de decidir.
13. **El vector en el nodo de negocio.** Con texto largo se parten en `:Chunk` y el índice vectorial va solo sobre el embedding del chunk (skill; heurística 200 a 500 tokens con 20% de solape marcada como valor comunitario por validar).
14. **Cuando no usar grafo.** Consenso de fuentes secundarias: ventajas en recorridos profundos o de profundidad variable. Relacional gana en agregaciones, operaciones de conjunto, esquema estable y equipos con SQL. Microsoft Fabric (https://learn.microsoft.com/fabric/graph/graph-relational-databases) dice que relaciones simples funcionan bien con JOIN y que muchos proyectos usan ambos; Neo4j admite que para esquemas muy estructurados y predefinidos el RDBMS es perfecto (https://neo4j.com/blog/graph-database/rdbms-graphs-why-relational-databases-arent-enough/). Una regla práctica derivada, no de fuente: si la pregunta cabe en un join de dos o tres tablas con índices, no hace falta un grafo.

## 6. En GCP

Sin fuentes revisadas sobre GCP en este frente (es el frente B). Solo lo que se deriva de lo anterior:

- El modelo se decide en papel antes de mover datos: preguntas, nodos, relaciones, claves de negocio.
- Las claves de negocio de BigQuery o AlloyDB se convierten en el campo con constraint de unicidad; las claves sustitutas se descartan (relational-to-graph).
- Tablas de unión de AlloyDB o BigQuery con columnas propias son candidatas a intermediate nodes.
- Tiempo: las columnas de auditoría o historia (`valid_from`, SCD tipo 2) se mapean a versioning por `validFrom`/`validTo` o a entity versioning; el skill lo lista como "audit or history columns, versioning intermediate node".
- GraphAcademy tiene cursos de Virtual Graph con Databricks y Snowflake (https://graphacademy.neo4j.com/courses/) pero no se verificó equivalente para BigQuery; va a Huecos y al frente B.

## 7. Dibujos candidatos

1. **Los cuatro bloques del LPG.** Nodo con dos labels, relación dirigida con propiedades. Una sola figura.
2. **Mismo hecho, tres modelos.** `ACTED_IN {roles}` (relación con propiedad) frente a `Person -> Role -> Movie` (intermediate node). Marcar cuándo cambiar.
3. **Tabla a grafo.** Tres tablas con FK y una tabla de unión a la izquierda, el grafo a la derecha (flecha de cada transformación).
4. **Employment como hiperarista.** Persona, Empresa, Rol conectados por un nodo `Employment` con fechas.
5. **Supernodo y buckets.** Hub con millones de aristas, después el mismo hub partido en nodos por mes.
6. **Linked list con progress pointer.** `FIRST`, `NEXT`, `LAST`, `LATEST_AIRED`.
7. **Versionado.** Entidad inmutable, estados, flecha `LATEST`, y debajo la variante validFrom/validTo en una línea de tiempo.
8. **Cypher 5 y Cypher 25 como dos carriles** con el prefijo `CYPHER 5/25` y el default de la base.
9. **Open graph type.** Un grafo donde lo declarado tiene candado y lo demás no.
10. **Ciclo de modelado.** Preguntas, borrador, datos de prueba, medir, refactorizar, volver.

## 8. Ejemplos y casos

Cypher verificado en la fuente indicada (adaptado solo en nombres cuando se dice).

Constraint de unicidad sobre la clave de negocio (sintaxis de create-constraints):

```cypher
CREATE CONSTRAINT person_tmdb_unique IF NOT EXISTS
FOR (p:Person) REQUIRE p.tmdbID IS UNIQUE
```

Constraint key y de tipo (Enterprise):

```cypher
CREATE CONSTRAINT movie_key IF NOT EXISTS
FOR (m:Movie) REQUIRE m.movieId IS NODE KEY;

CREATE CONSTRAINT movie_year_type IF NOT EXISTS
FOR (m:Movie) REQUIRE m.year IS :: INTEGER
```

Graph type, tomado del ejemplo de set-graph-types (Cypher 25, Enterprise, 2026.06+):

```cypher
ALTER CURRENT GRAPH TYPE SET {
    (:Person => :Resident {name :: STRING NOT NULL}),
    (:City => {name :: STRING NOT NULL, population :: INTEGER}),
    (:Resident)-[:LIVES_IN => {since :: DATE NOT NULL}]->(:City)
}
```

Intermediate node para empleo (modelo de modeling-designs; consulta de colegas con solape de fechas, de la misma página):

```cypher
MATCH (p1:Person)-[w1:WORKED_AT]->(c:Company {name: "Acme"}),
      (p2:Person)-[w2:WORKED_AT]->(c)
WHERE p1 <> p2
  AND w1.startDate <= w2.endDate
  AND w2.startDate <= w1.endDate
RETURN p1.name AS Person1, p2.name AS Person2
```

Quantified relationship (de variable-length-patterns):

```cypher
MATCH (n:Stop)-[:NEXT]->{1,10}(m:Stop)
RETURN n, m
```

Cypher 25, `LET` y `FILTER` (de la página de LET; versión 2025.06, solo Cypher 25):

```cypher
CYPHER 25
MATCH (c:Customer)
LET fullName = c.firstName + ' ' + c.lastName
FILTER fullName <> ''
RETURN fullName
```

Detección de supernodos (consulta propia, subconsulta `COUNT` estándar; no viene de la fuente, comprobar en entorno):

```cypher
MATCH (n:Hashtag)
RETURN n.name, COUNT { (n)--() } AS degree
ORDER BY degree DESC LIMIT 10
```

Lista enlazada con puntero, patrón de modeling-designs (consulta de ejemplo propia, ilustrativa):

```cypher
MATCH (s:Season)-[old:LATEST_AIRED]->()-[:NEXT]->(next)
DELETE old
CREATE (s)-[:LATEST_AIRED]->(next)
```

Aviso: los ejemplos de validFrom/validTo de la página de versioning usan comillas tipográficas y el símbolo infinito, no parsean tal cual. Usar `datetime('9999-12-31T00:00:00Z')` o `null` como valor centinela, decisión a documentar.

Casos reales: ninguno verificado en este frente (frente E). El modelo del tutorial oficial es Movies (Person, Movie, User, `ACTED_IN`, `DIRECTED`, `RATED`) y sirve de caso didáctico. El curso de graph types usa Movies con recomendaciones.

Herramientas de modelado (https://neo4j.com/docs/getting-started/data-modeling/data-modeling-tools/): Arrows.app (pizarra, exporta a Cypher, JSON, imagen), Data Importer (modela y mapea CSV/TSV), Cypher Workbench (ingeniería inversa, validación), y de terceros Mermaid, PlantUML, Hackolade. La página no menciona el Data Modeling MCP server. Ese servidor (https://neo4j.com/blog/developer/neo4j-data-modeling-mcp-server/) valida modelos en JSON, genera diagramas Mermaid, exporta a Arrows y genera Cypher de índices, constraints y carga. No se conecta a la base: para ejecutar hay que emparejarlo con el Cypher MCP server. Estado: repo `neo4j-contrib`, es decir comunitario o de soporte limitado, no un producto GA documentado en el manual (lo segundo no está confirmado, ver Huecos).

Cursos GraphAcademy con lo esencial para el curso del blog (leer solo esto):

- Neo4j Fundamentals, 60 min, lección What is Neo4j.
- Cypher Fundamentals, 60 min: leer, crear, `MERGE`, borrar.
- Intermediate Cypher Queries, 60 min: `WITH`, `UNWIND`, `CALL {}`, parámetros, `PROFILE`.
- Cypher Indexes and Constraints, 120 min: constraints, range, text, full-text, hints.
- Graph Data Modeling Fundamentals, 120 min: tres módulos, de dominio a grafo de conocimiento, con lexical y entity graph y ontologías.
- Graph Type Schema Enforcement, 40 min.

Índices (https://neo4j.com/docs/cypher-manual/current/indexes/search-performance-indexes/overview/ y vector-indexes): range (por defecto), text (`CONTAINS`, `ENDS WITH`), point, token lookup (dos por base, labels y tipos), full-text (no cubierto en la página leída; existe curso propio), vector (HNSW sobre Lucene, dimensiones 1 a 4096, `cosine` por defecto o `euclidean`, GA desde 5.13).

## 9. Ya en el blog

Directorio: `front/public/blog/posts/field-notes/`.

- `knowledge-graphs-practice.md`: qué es un KG, pipeline de construcción, Cypher, extracción con LLM, GraphRAG, mantenimiento. No repetir; enlazar para KG.
- `gql-standard-cypher-sqlpgq.md`: GQL, diferencias con Cypher, SQL/PGQ, adopción, consultas portables. Enlazar para estándar; esta nota solo añade qué es Cypher 25 y su conformidad.
- `graph-engine-internals-index-free-adjacency.md`: costo de un join, adyacencia sin índice, stores, cuándo gana relacional. Enlazar para el "por qué el recorrido es barato" y para la crítica relacional.
- `choosing-a-graph-engine-2026.md`: motores, "cuando no necesitas un grafo". Enlazar para elegir motor y para el no-uso.
- `senior-data-modeling-query-patterns-database-design.md`: modelar desde patrones de acceso, normalización, evolución de esquema. Enlazar para el principio general; el curso aporta el vocabulario de grafos.
- `tbox-abox-schema-facts-distinction.md`: esquema frente a hechos con ejemplo bancario, SHACL. Enlazar para el vínculo entre graph type (esquema declarado) y ontología.

Lo que el blog no cubre y esta nota aporta: constraints e índices de Neo4j, graph type, Cypher 25, patrones de modelado concretos (intermediate nodes, linked lists, versioning, supernodos), refactor.

## 10. Huecos

- **GA de graph types.** Confirmado en release notes 2026.06 (8 jul 2026), pero el blog del preview tiene una cita "created in 2025.02" que probablemente es 2026.02. Las docs discrepan sobre el origen de `SHOW CURRENT GRAPH TYPE AS GRAPH` (2026.05 contra 2026.07).
- **Default de Cypher 25 en Aura.** Una página dice nuevas organizaciones; otro changelog antiguo dice que existentes y nuevas instancias seguían en Cypher 5. No se verificó la fecha ni el estado actual en Aura.
- **Data Modeling MCP server.** No se pudo leer PyPI (error de carga). El blog cita v0.1.1 de jun 2025; los listados de PyPI llegan a 0.8.1. No se verificó la versión actual, la lista de tools completa (Docker dice 16) ni su estatus oficial.
- **Lecciones de GraphAcademy modeling-fundamentals sobre refactoring patterns y modeling nodes:** 404. Un listado habla de 31 lecciones en 8 módulos y otro de 3 módulos; la estructura vigente no está resuelta. Los patrones de refactor se tomaron de otra fuente (workshop-optimization, vía página 1 y búsqueda).
- **Full-text indexes:** no se leyó la página de manual; solo el curso (esquema). El skill avisa de cambios de sintaxis de consulta full-text en 2026.09 y 2026.10 sin explicar cuáles; sin verificar.
- **Supernodos:** no hay página oficial de mitigación. Lo recogido viene del skill de neo4j-contrib (heurísticas de campo) y de hilos comunitarios. Umbral de 100 mil relaciones sin respaldo medido.
- **Bitemporal y timeline tree en Neo4j:** sin guía oficial; patrones solo de las docs de versioning. No se leyó el artículo de Medium ni el DEV sobre versionado.
- **Crítica independiente:** no se leyeron hilos de Hacker News ni críticas con medición. DZone y Medium dieron 403. Las fuentes de crítica usadas son secundarias (Microsoft Fabric, blog de Neo4j, resultados de búsqueda). Falta un benchmark independiente.
- **Ediciones:** la página de constraints marca existence, type y key como Enterprise y no marca unicidad; el skill también. Confirmar con la matriz de ediciones (frente C o D) si graph types vive solo en Enterprise y en Aura.
- **Property type constraint:** lista exacta de tipos permitidos y comportamiento con listas no verificado. `ANY` solo con `NOT NULL` en graph types (set-graph-types).
- **Quantified path patterns:** no se leyó la página de shortest paths (`SHORTEST`) ni de rendimiento; solo la de patrones de longitud variable.
- **NEXT:** el ejemplo de `NEXT` no se obtuvo; solo su existencia en Cypher 25 desde 2025.06.
- **GCP:** equivalencias con BigQuery, GCS, AlloyDB y Pub/Sub no investigadas aquí.
- **Multiple labels:** sin fuente oficial leída sobre cuándo usar varios labels y su efecto en el planner; el graph type permite labels implícitos (`:Person => :Resident`), pero la guía de decisión es solo del skill.
