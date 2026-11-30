# Post 2: Modeling a Graph That Survives Production

- **Slug**: `neo4j-modeling-for-production`
- **Archivo**: `front/public/blog/posts/field-notes/neo4j-modeling-for-production.md`
- **Fecha**: 2029-04-12
- **Título**: "Modeling a Graph That Survives Production"
- **Tags**: `["Neo4j", "Data Modeling", "Graph Databases", "Knowledge Graphs", "Best Practices", "Data Architecture", "Banking", "Data Quality", "Enterprise Data"]`
- **Notas**: A entera (ideas 2 a 8 y 10, trampas, dibujos), G (5, graph types en Aura).
- **Lugar en la serie**: segundo. Supone el post 1 (`/blog/neo4j-thinking-in-graphs`, que ya existirá
  cuando se publique; enlázalo).

## Lo que el lector podrá decidir

1. Si algo es nodo, relación, propiedad o label.
2. Cómo modelar tiempo, versiones y hechos que unen más de dos cosas.
3. Qué parte del modelo declarar como contrato (restricciones, graph type) y cómo cambiarlo.

## Ideas

1. **Model from the questions, not from the entities.** El ciclo oficial: casos de uso, borrador,
   probar las preguntas contra el borrador, cargar datos de muestra, medir, refactorizar. Ningún
   modelo sirve a todas las consultas. Dibujo: el ciclo (stateDiagram o flowchart circular).
   Ejemplo: tres preguntas de Kestrel Bank (¿quién está detrás de esta cuenta?, ¿qué clientes
   comparten identificadores?, ¿qué riesgo tenía este cliente en tal fecha?) y cómo cada una empuja
   el modelo.
2. **Node, relationship, property or label: one rule each.** Nodo para lo que tiene identidad y es
   punto de entrada; relación para una conexión dirigida entre dos cosas; propiedad para un escalar
   que se lee con su dueño; label para pocas categorías estables que filtran. Tabla de decisión con
   ejemplos del caso: `channel` es propiedad (cuatro valores), `Device` es nodo (lo compartido es la
   señal), `Person`/`Company` son labels, `country` propiedad.
3. **Specific relationship types.** `HOLDS`, `OWNS`, `USES` y no `RELATED_TO`; nada de `:Entity`.
   La razón: el tipo es lo que el motor recorre sin leer propiedades. Dirección: se elige la natural
   y se consulta en cualquier sentido.
4. **The intermediate node is the hyperedge Neo4j does not have.** Una relación une dos nodos.
   Cuando un hecho une más de dos cosas o tiene vida propia, se promueve a nodo: `Transfer` en el
   caso (tiene identidad, tiempo, monto, canal, y luego casos y alertas). Dibujo: mismo hecho en
   tres modelos (relación con propiedades, nodo intermedio, y cuándo pasar de uno a otro). Mostrar
   el costo: un salto más en cada consulta.
5. **Time is modeled, not built in.** Patrones: entidad inmutable más nodos de estado con puntero a
   lo vigente (`HAS_RISK_STATE`, `CURRENT_RISK` en el caso), y `validFrom`/`validTo`. Consulta
   probada: riesgo de un cliente a una fecha (resultado del caso: 69 clientes con estado vigente al
   2025-06-30). El bitemporal (tiempo válido y tiempo de registro) es a mano. Dibujo: versionado
   (estados en una línea de tiempo con `CURRENT_RISK`).
6. **Dense nodes are designed, not discovered.** Cómo nacen: valores de baja cardinalidad como
   nodos (`:Country`, `:Status`, `:Channel`), cuentas de tesorería, comercios grandes. En el caso:
   `A900000` con 33.000 envíos (probado con `COUNT { }`). Mitigaciones: dejarlo como propiedad,
   partir por tiempo (buckets por mes), tipos de relación específicos, empezar el recorrido desde
   el lado poco denso. El umbral "100k relaciones" es heurística de campo, no documentación oficial:
   decirlo. Dibujo: supernodo y su versión partida por mes.
7. **Constraints are the data contract.** Unicidad (todas las ediciones) y existencia, tipo de
   propiedad y llave (Enterprise). `MERGE` sin unicidad crea duplicados. Mostrar el
   `01-schema.cypher` del caso resumido. Enlazar `/blog/tbox-abox-schema-facts-distinction`.
8. **Graph types: the whole schema in one declaration.** `ALTER CURRENT GRAPH TYPE SET { ... }`,
   Cypher 25, Enterprise y Aura (en Aura llegó en la release de junio de 2026, desplegándose por
   tiers; el manual aún muestra banner de preview). Es abierto: solo restringe lo declarado. Un
   `ALTER` exige la definición completa del elemento y lo omitido deja de exigirse. Ejemplo tomado
   de la documentación oficial adaptado al caso (no ejecutable en Community: marcarlo). Dibujo:
   grafo con candado en lo declarado.
9. **Refactoring is normal.** Cambiar una propiedad a nodo, partir un label, renombrar un tipo:
   con `CALL () { } IN TRANSACTIONS` sobre el grafo vivo, y la migración versionada en git (lo
   desarrolla el post de gobierno). Un ejemplo corto probado: extraer `segment` a nodos y por qué
   probablemente no conviene.

## Diagramas (cinco a siete)

1. The map.
2. Ciclo de modelado.
3. Mismo hecho, tres modelos (o Transfer como nodo intermedio).
4. Versionado con `CURRENT_RISK`.
5. Supernodo y buckets.
6. Graph type abierto.

## Traps (candidatas, de la nota A)

`MERGE` sin unicidad; valores de baja cardinalidad como nodos; `RELATED_TO` y `:Entity`; modelar
las tablas tal cual; `ALTER` de graph type que olvida elementos; copiar el Cypher de versionado de
la documentación (usa comillas tipográficas y el símbolo de infinito: no parsea); guardar una fecha
como texto cuando se filtra por rango.

## Decisions

Propiedad o nodo; relación o nodo intermedio; estados versionados o `validFrom`/`validTo`;
restricciones sueltas o graph type.

## Ya en el blog

`knowledge-graphs-practice`, `tbox-abox-schema-facts-distinction`,
`senior-data-modeling-query-patterns-database-design`, `modular-ontologies-core-domains-pattern`.
