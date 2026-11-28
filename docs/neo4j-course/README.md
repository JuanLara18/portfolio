# Curso Neo4j en la empresa

Rama `post/neo4j-course`, worktree `.claude/worktrees/neo4j-course`, nacida de `main` en e89ed6cb.
Espacio de trabajo del curso: notas de investigación, plan y decisiones. Los posts van a
`front/public/blog/posts/` solo cuando el plan esté aprobado.

## Qué es

Una serie corta del blog que lleva de pensar en grafos a operar Neo4j como pieza transversal
de una empresa sobre GCP, y de ahí a usarlo en IA (capa semántica, ontologías, GraphRAG,
agentes). Modelo de escritura: *All the Math You Missed*. Conciso, lo esencial, dibujado.

## Estructura

```
docs/neo4j-course/
  README.md          este archivo: qué es, formato de notas, estado
  PLAN.md            temario, formato de post, fases y decisiones abiertas
  notas/             una nota por frente de investigación (A a F)
  fuentes.md         fuentes consolidadas, deduplicadas, con versión
```

## Formato de cada nota (`notas/<letra>-<frente>.md`)

1. **Fuentes revisadas.** URL, qué es, versión o fecha de lo que describe.
2. **Ideas esenciales.** Numeradas. Una línea de enunciado y dos o tres de explicación.
   Si no cabría en una página de *All the Math You Missed*, no es esencial.
3. **Lo nuevo y lo anunciado.** Con versión de Neo4j y fecha del anuncio. Separar lo
   disponible (GA), lo que está en preview y lo solo anunciado.
4. **Decisiones y trade-offs.** Tabla: decisión, opciones, cuándo cada una.
5. **Trampas.** Lo que parece buena idea y no lo es, con el porqué y la alternativa.
6. **En GCP.** Cómo aterriza con datos que ya viven en BigQuery, GCS, AlloyDB, Pub/Sub.
7. **Dibujos candidatos.** Qué diagrama explicaría cada idea mejor que la prosa.
8. **Ejemplos y casos.** Casos reales con fuente; ejemplos de Cypher cortos y verificados.
9. **Ya en el blog.** Posts existentes que cubren el tema a fondo (enlazar, no repetir).
10. **Huecos.** Lo que no se pudo verificar o queda por confirmar.

Reglas: sin años como afirmación del presente en lo que irá a posts (anclar a versiones);
sin rayas ni guiones como puntuación en prosa; nada inventado: si no hay fuente, va a Huecos.

## Estado

| Frente | Nota | Estado |
|---|---|---|
| A. Fundamentos, Cypher y modelado | `notas/A-fundamentos-modelado.md` | hecha |
| B. Ingesta, integración y curación desde GCP | `notas/B-ingesta-gcp-curacion.md` | hecha |
| C. Arquitectura, despliegue, operación y escala | `notas/C-arquitectura-escala.md` | hecha |
| D. Gobierno y seguridad | `notas/D-gobierno-seguridad.md` | hecha |
| E. Análisis (GDS) y casos de uso | `notas/E-analisis-casos.md` | en curso |
| F. IA: capa semántica, ontologías, GraphRAG, agentes | `notas/F-ia-graphrag-agentes.md` | hecha |
| G. Verificación de afirmaciones clave y huecos | `notas/G-verificacion.md` | en curso |
