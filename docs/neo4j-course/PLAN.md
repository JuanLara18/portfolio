# Plan del curso (borrador v0.1, 2026-11-28)

Se ajusta cuando lleguen las seis notas de investigación. Lo marcado [Abierto] lo decide el autor.

## Objetivo

Que un ingeniero o arquitecto de datos pase de "sé qué es un grafo" a poder diseñar, desplegar,
gobernar, escalar y explotar Neo4j como pieza transversal de una empresa sobre GCP, y a saber
dónde encaja en IA. No es un tutorial de Cypher ni un folleto de producto: es criterio.

## Qué lo distingue de lo que ya hay en el blog

La línea Knowledge & Graphs tiene unos 36 posts sobre el porqué (capa de conocimiento,
ontologías, motores por dentro, GDS, grafos para agentes). Ninguno es un recorrido de oficio
sobre un motor concreto con las nueve miradas de una empresa. El curso es ese recorrido y
**enlaza** a esos posts cuando el lector quiere profundidad, sin repetirlos.

## Formato de cada post (el estilo *All the Math You Missed*)

Distinto al post largo habitual (5.000 a 9.000 palabras). Aquí:

- **2.500 a 3.500 palabras de cuerpo** contando código (el sitio calcula así el tiempo de lectura).
- **Cinco a ocho diagramas.** El dibujo explica; la prosa lo acompaña. Un `architecture-beta`
  en cada post de sistema (despliegue, ingesta, gobierno, IA).
- Esqueleto fijo:
  1. *Qué vas a poder decidir* (tres líneas).
  2. *El mapa*: un diagrama de todo el post.
  3. *Ideas numeradas*: un `##` por idea esencial. Enunciado en una frase, dibujo, el mínimo de
     Cypher o configuración, y "En GCP" cuando aplica.
  4. *Trampas*: tabla "parece buena idea | por qué no | en su lugar".
  5. *Decisiones*: tabla de las elecciones del post y cuándo cada opción.
  6. *Más a fondo*: posts del blog y tres a cinco fuentes externas. Sin el Going Deeper largo.
- **Un caso conductor en todo el curso**: el grafo de un banco ficticio (clientes, cuentas,
  transacciones, productos, canales, empleados, y documentos de políticas y procedimientos).
  Cada post lo usa; así es un curso y no nueve ensayos sueltos. El script Cypher del caso se
  verifica contra un Neo4j real.
- Sin años como afirmación del presente: se ancla a versiones (Neo4j 2025.x, Cypher 25).
- En inglés, como el resto del blog.

## Temario: nueve posts

Serie `neo4j-in-the-enterprise`. Las nueve miradas del banco quedan cubiertas así:

| # | Post (título de trabajo) | Miradas | Lo esencial |
|---|---|---|---|
| 1 | Thinking in graphs with Neo4j | base | modelo de grafo de propiedades, cuándo un grafo paga y cuándo no, Cypher en diez patrones, el caso conductor |
| 2 | Modeling a graph that survives production | modelar bien, buenas prácticas, NO hacer | del dominio al modelo, tipos de relación específicos, nodos intermedios, tiempo y versiones, supernodos, restricciones como esquema, refactorizar |
| 3 | Getting data in and keeping it true | curar, GCP | de BigQuery, GCS, AlloyDB y Pub/Sub a Neo4j; carga idempotente; CDC; resolución de entidades; calidad y linaje |
| 4 | Deploying Neo4j on GCP | infra, arquitectura, despliegue | Aura frente a autogestionado en GKE, clúster, multi base, compuestas, red privada, respaldo y DR, costos |
| 5 | Governing the graph | gobierno | RBAC fino, acceso por propiedad, multi inquilino, auditoría, cifrado, el esquema como contrato, migraciones, catálogo |
| 6 | How Neo4j scales, and where it stops | escala, buenas prácticas | leer un plan, el operador eager, runtimes, memoria, escala de lectura, Infinigraph, límites honestos |
| 7 | Graph analytics that pay their way | análisis, casos de uso | GDS: proyecciones, familias de algoritmos, Aura Graph Analytics, embeddings, vuelta a BigQuery; fraude, 360, linaje |
| 8 | Meaning on top of the graph | capa semántica, ontologías | qué es cada "capa semántica", ontología frente a esquema, n10s y SHACL, dónde vive cada pieza y quién la posee |
| 9 | GraphRAG and agents on Neo4j | IA, lo actual y lo anunciado | vectores en el grafo, construir el grafo con LLMs, retrievers, text2cypher, MCP, memoria de agentes, lo anunciado |

Las trampas ("cosas que NO se deben hacer") van en cada post, en su tabla. [Abierto] Un décimo
post corto de cierre, *Ten things that look right in Neo4j and are not*, que las reúne con
enlaces; o se queda en nueve.

Los casos de uso no van en un post propio: viven en el caso conductor y en el post 7.

## Fases

| Fase | Qué | Salida | Estado |
|---|---|---|---|
| 0 | Rama, worktree, espacio de notas | `post/neo4j-course`, `docs/neo4j-course/` | hecha |
| 1 | Investigación en dos tandas de tres subagentes | `notas/A` a `notas/F`, `fuentes.md` | tanda 1 en curso |
| 2 | Diseño fino: índice de ideas, dibujos y trampas por post; caso conductor en Cypher verificado | este plan en v1, `caso/` | |
| 3 | Escritura en tandas de dos o tres posts (1 a 3 base; 4 a 6 empresa; 7 a 9 análisis e IA) | posts con diagramas renderizados y revisados | |
| 4 | Revisión: vigencia por versión, enlaces al blog, base de conocimiento, ruta de lectura, audio | serie lista, PDF del curso | |
| 5 | Publicación: un PR por tanda a `main` | tres PR | |

## Skills y herramientas

| Pieza | Uso en el curso |
|---|---|
| `new-blog-post` (comando) | frontmatter, imagen de cabecera, audio; se sigue salvo extensión y Going Deeper, que cambian por el formato del curso |
| `batch-blog-posts` (comando) | fechas en cola (después de 2029-03-29, cada 7 días) y lecciones de tandas |
| `blog-diagrams` (skill) | el corazón del formato: planear momentos visuales, lint y render, mirar los PNG |
| `find-blog-header` (comando) | cabeceras |
| `series.js` y `## Reading Paths` | la serie en el sitio; la ruta de lectura habilita `npm run pdf:series`, que da el curso como libro impreso |
| `cuadernos` (skill) | opcional: subir notas y posts a un cuaderno de Gemini para repasar con podcast |

No hace falta una skill nueva: el formato del curso vive en este plan y va en el brief de cada
redactor. Si el formato funciona, se convierte en una variante de `new-blog-post`.

## Relación con la reestructuración

La serie entra como capítulo de la línea Knowledge & Graphs. Según D5 de
`docs/blog-restructure.md`, los posts nuevos van a `main` y la rama `feat/blog-restructure` los
recoge en su siguiente fusión con `main`. Esta rama no toca `feat/blog-restructure`.

## Decisiones abiertas

- **N1.** Nueve posts, o diez con el de trampas.
- **N2.** Verificar el Cypher del caso conductor: Aura Free (lo crea el autor) o Neo4j Community
  local. Docker no corre en esta máquina; hay JDK 24 instalado y Neo4j pide Java 21, así que lo
  local sería con un JDK 21 portable, sin instalar nada en el sistema.
- **N3.** Banco ficticio como caso conductor, o un dominio neutro.
- **N4.** Publicación por tandas (tres PR) o todo al final.
