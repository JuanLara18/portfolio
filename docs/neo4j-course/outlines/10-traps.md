# Post 10: Ten Things That Look Right in Neo4j and Are Not

- **Slug**: `neo4j-ten-traps`
- **Archivo**: `front/public/blog/posts/field-notes/neo4j-ten-traps.md`
- **Fecha**: 2029-06-07
- **Título**: "Ten Things That Look Right in Neo4j and Are Not"
- **Tags**: `["Neo4j", "Best Practices", "Graph Databases", "Data Modeling", "Security", "Performance", "GraphRAG", "Knowledge Graphs", "Banking", "Enterprise Data"]`
- **Notas**: las tablas de Traps de los posts 1 a 9 (fuente principal) y las secciones 5 de las
  notas A a F.
- **Lugar en la serie**: cierre. Más corto: **1.800 a 2.500 palabras**, tres a cinco diagramas.
- **Verificación**: cada trampa con una demostración mínima en el caso cuando se pueda (las de
  modelado, carga, índices full-text, `PROFILE` y `SEARCH`), reutilizando lo ya probado en los
  posts. Las de clúster y seguridad, desde la documentación.

## Forma

Una sección `##` por trampa, numeradas. Cada una con cuatro piezas cortas: **Looks right**
(una frase), **Why it is not** (dos o tres frases, con la evidencia del caso o la documentación),
**Do this instead** (una o dos frases) y **Where** (el post de la serie que lo desarrolla, enlazado).
Abrir con un párrafo y un mapa de las diez agrupadas por fase (modelar, cargar, operar, gobernar,
usar). Cerrar con un "Checklist before production" de diez líneas, una pregunta por trampa, y con
un párrafo de despedida del curso que remita a la ruta de lectura (`/blog/series`).

## Las diez (elegidas por daño y por lo contraintuitivas)

1. `MERGE` sin restricción de unicidad (duplicados en concurrencia). Post 2 y 3.
2. Valores de baja cardinalidad como nodos (supernodos por diseño: `channel`, `country`). Post 2.
3. `ON ERROR CONTINUE` sin mirar `REPORT STATUS` (la carga verde a la que le falta un lote). Post 3.
4. Un balanceador genérico delante de `neo4j://` (rompe el enrutamiento del driver). Post 4.
5. Más primarios para escribir más (un escritor por base). Post 4 y 6.
6. Bases compuestas o Infinigraph como sharding transparente. Post 6.
7. `DENY` deshecho con un `GRANT`, y "no lo vi" leído como "no existe". Post 5.
8. GDS sobre el clúster productivo. Post 7.
9. `read-cypher` o Text2Cypher como frontera de seguridad de un agente. Post 9.
10. GraphRAG por defecto, sin medir. Post 9.

Menciones cortas al final ("and five more"): analizador full-text que no pliega tildes;
`DISJOINT BY AUTO` que no infiere nada; CMK elegida después; `query.log` con PII; Labs en el
camino crítico.

## Diagramas (tres a cinco)

1. The map: las diez por fase (`mindmap` o `block-beta`).
2. Una o dos ilustraciones de trampas que se entienden mejor dibujadas (supernodo; balanceador
   frente a enrutamiento del driver).
3. Opcional: la checklist como diagrama de decisión.

## Ya en el blog

Los nueve posts de la serie (enlazar todos) y `choosing-a-graph-engine-2026`.
