# Post 8: Meaning on Top of the Graph

- **Slug**: `neo4j-semantic-layer-ontologies`
- **Archivo**: `front/public/blog/posts/field-notes/neo4j-semantic-layer-ontologies.md`
- **Fecha**: 2029-05-24
- **Título**: "Meaning on Top of the Graph: Semantic Layers, Ontologies, and Where Each One Lives"
- **Tags**: `["Neo4j", "Ontologies", "Knowledge Graphs", "Semantic Web", "Metadata", "Data Governance", "GCP", "Knowledge Engineering", "Enterprise AI", "Banking"]`
- **Notas**: F (ideas 2, 3, 7 a 9, sección "Mapa de capas", trampas 8, 9, 12), G (1: Ontology Graph
  Specification, Context Engine), A (8: graph types).
- **Lugar en la serie**: octavo. Responde la pregunta que motivó el curso: ¿la capa semántica va
  aquí?, ¿las ontologías van aquí?, ¿dónde va GraphRAG? Enlaza 1 a 7.
- **Verificación**: casi todo es conceptual. En local se puede mostrar el puente entre el grafo
  léxico y el de dominio del caso (`Chunk`-`MENTIONS`-`Product`), un ejemplo mínimo de taxonomía
  como nodos (`Concept` con `BROADER`) si se crea en una transacción revertida, y `SHOW
  CONSTRAINTS` como la parte del esquema que la base hace cumplir. n10s (neosemantics) no está
  instalado ni corre en Aura: describirlo, no ejecutarlo.

## Lo que el lector podrá decidir

1. Qué significa "capa semántica" en cada conversación y cuál de las dos necesita.
2. Dónde vive cada pieza (glosario, métricas, ontología, esquema, grafo, memoria) y quién la posee.
3. Cuánta ontología vale la pena, y en qué formato.

## Ideas

1. **"Semantic layer" means two different things.** La de BI (LookML, dbt, Power BI) define cómo
   se calcula una métrica; una métrica no tiene relaciones entre entidades ni reglas. La "capa de
   conocimiento" de un grafo dice qué es cada cosa, cómo se relaciona y qué reglas aplican. Es una
   posición de Neo4j; hay quien dice que los términos ya se usan indistintamente: decirlo.
   Enlazar `/blog/lookml-semantic-layer-data-modeling`.
2. **Three questions, three homes.** "¿Cómo se calcula X?" (capa de BI), "¿dónde está X y quién
   lo gobierna?" (catálogo: Knowledge Catalog, antes Dataplex), "¿qué es X y con qué se
   relaciona?" (ontología). Tabla.
3. **The stack in six layers, each with an owner.** Fuentes; catálogo y capa de BI; ontología y
   esquema; grafo de conocimiento; recuperación (GraphRAG vive aquí: es una forma de leer, no un
   almacén); agentes. Dueños por capa. Dibujo central del post: la pila (`block-beta`).
4. **Ontology, schema, graph type.** La ontología es el significado (conceptos, relaciones,
   reglas), el esquema es la forma que la base guarda, el graph type es la parte que la base hace
   cumplir (post 2). OWL y SHACL en el mundo RDF; n10s importa RDF y valida con SHACL (Labs, no
   en Aura). Enlazar `/blog/tbox-abox-schema-facts-distinction` y
   `/blog/ontologies-building-knowledge-bases`. Dibujo: ontología, esquema y datos.
5. **For analytical data, store pointers, not copies.** Neocarta (Labs): metadatos de BigQuery y
   del glosario del catálogo como grafo (tablas, columnas, términos), para que un agente busque
   por significado y luego consulte la fuente. "Find first, then fetch". Enlazar
   `/blog/knowledge-catalog-vs-ontologies`.
6. **Authored versus earned.** La ontología y la capa semántica las escriben y aprueban personas;
   la memoria la escriben los agentes y pasa controles antes de volverse durable. Los controles
   automáticos detectan contradicciones, no verdad. Línea roja de gobierno: los agentes proponen,
   no ratifican. Dibujo: dos carriles sobre el mismo grafo.
7. **How much ontology is worth it.** Empezar por la taxonomía y las relaciones que las
   preguntas usan; módulos por dominio (enlazar `/blog/modular-ontologies-core-domains-pattern`);
   versionar como código. La crítica de que las ontologías nunca terminan viene de proveedores de
   catálogos: decirlo.
8. **What is announced.** Ontology Graph Specification (anunciada, sin estado), Context Engine
   (preview privado, ontología de seis capas). Ninguno operable hoy en producción.

## Diagramas (cuatro a seis)

1. The map. 2. La pila en seis capas (`block-beta`). 3. Tres preguntas, tres hogares (o tabla).
4. Ontología, esquema y datos. 5. Escrito y ganado.

## Traps

Confundir la capa de BI con la de conocimiento; copiar datos analíticos al grafo en vez de punteros;
la ontología que nunca termina; Labs (n10s, Neocarta) en el camino crítico; dejar que agentes
escriban la ontología; un glosario en tres lugares sin dueño.

## Decisions

Dónde vive cada término; formato de la ontología (property graph con graph type, RDF/OWL con n10s,
o ambos); quién aprueba cambios.

## Ya en el blog

`ontologies-building-knowledge-bases`, `knowledge-catalog-vs-ontologies`,
`lookml-semantic-layer-data-modeling`, `apache-ossie-open-semantic-stack`,
`modular-ontologies-core-domains-pattern`, `tbox-abox-schema-facts-distinction`,
`knowledge-as-a-product`, `defining-the-knowledge-stack`.
