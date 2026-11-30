# Brief común para redactar un post del curso

Léelo entero antes de escribir. Luego lee el outline de tu post (`outlines/NN-*.md`), las notas que
cita y el caso (`caso/README.md`).

## Qué es este curso

Serie *Neo4j in the Enterprise*, diez posts, en el blog de un AI/knowledge data engineer de un banco
grande sobre GCP. Lleva de pensar en grafos a operar Neo4j como pieza transversal de la empresa y a
usarlo en IA. El modelo es *All the Math You Missed (But Need to Know for Graduate School)*: conciso,
solo lo esencial, y dibujado. El lector es un ingeniero o arquitecto de datos que ya sabe SQL y
nubes; no hace falta explicarle qué es un índice. Lo que busca es criterio: qué decidir y por qué.

## Formato (distinto al post largo habitual del blog)

- **Extensión**: 2.500 a 3.500 palabras de cuerpo, código incluido (el sitio cuenta así). Si te pasas,
  corta prosa, no diagramas ni tablas.
- **Diagramas**: cinco a ocho Mermaid, de al menos tres tipos distintos. El dibujo explica y la prosa
  lo acompaña. Un `architecture-beta` en todo post que trate un sistema desplegado.
- **Esqueleto fijo**, con estos `##` en este orden:
  1. Un párrafo de entrada, sin encabezado, tras el `# Title`: el problema en el banco y qué vas a
     poder decidir al terminar (tres decisiones concretas, en prosa o en lista corta).
  2. `## The map`: un diagrama de todo el post y dos o tres frases.
  3. Las ideas, un `##` por idea, numeradas en el título (`## 1. ...`). Cada una: el enunciado en una
     frase en negrita al inicio, el dibujo si lo tiene, el mínimo de Cypher o configuración, y un
     párrafo "On GCP" cuando aplica.
  4. `## Traps`: tabla `| Looks right | Why it is not | Do this instead |`.
  5. `## Decisions`: tabla de las elecciones del post y cuándo cada opción.
  6. `## Going Deeper`: formato del blog (ver `docs/authoring.md`), versión corta: posts del blog
     primero en una línea de prosa, luego **Books:** (uno o dos), **Online Resources:** (tres a
     cinco, docs oficiales de Neo4j y Google), **Videos:** (uno o dos, solo si lo verificas),
     **Academic Papers:** (solo si aplica y verificado), **Questions to Explore:** (dos o tres).
     Si no puedes verificar un libro o video, omite esa subsección; nunca inventes.
- **Idioma**: inglés.

## Voz

Directa, técnica, sin relleno. Frases cortas y largas mezcladas. Se habla de decisiones y
consecuencias, no de características. Nada de folleto: si algo es una cifra del proveedor, se dice.
Cada pieza lleva su estado a la vista cuando importa: GA, preview, Labs o anunciado, con versión.

## Reglas duras

- **Sin años como afirmación del presente.** Nunca "as of 2026" ni "today, in 2026". Se ancla a
  versiones: Neo4j 2026.10, Cypher 25, 5.26 LTS, GDS 2026.10. Fechas del pasado sí ("Cypher 25
  arrived in 2025.06").
- **Sin rayas ni guiones como puntuación en la prosa**: ni `—`, ni `–`, ni ` - ` entre palabras, ni
  `--`. Reescribe con coma, dos puntos, paréntesis o punto. Sin emojis. (Las tablas markdown y la
  sintaxis de código no cuentan.)
- **Nada inventado.** Toda afirmación técnica no obvia sale de las notas (que traen su fuente) o de
  una página que leas. Si no está verificado, no va.
- **Enlaces entre posts**: `[texto](/blog/<slug>)`, solo el slug. Los posts del curso que aún no
  existen se mencionan sin enlace ("the deployment post in this series").
- **El caso conductor es Kestrel Bank** (ficticio). Usa sus nombres de etiquetas, relaciones y
  propiedades tal como están en `caso/README.md`. Banco colombiano implícito (pesos, ciudades), sin
  nombrar bancos reales.
- **Cypher**: bloques ` ```cypher `. Todo Cypher que corra en Community se prueba contra el servidor
  local antes de entregar (ver abajo). El que exige Enterprise (RBAC, graph types, restricciones de
  existencia o tipo, clúster, CDC) se toma de la documentación oficial y se marca en el texto como
  Enterprise.
- **Diagramas**: sigue `.claude/skills/blog-diagrams/SKILL.md` y `reference/types.md` (léelos). Sin
  colores, `:::accent` en el nodo que importa, nueve nodos máximo, vertical por defecto, títulos
  cortos con detalle en `<small>`. Los nombres de los nodos usan el vocabulario de la prosa.
  Ningún diagrama con `<` o `>` sueltos en etiquetas.

## Frontmatter

```yaml
---
title: "..."
date: "YYYY-MM-DD"          # el del outline
excerpt: "Una a tres frases que den ganas de abrirlo."
tags: [...]                 # las del outline, exactas
headerImage: "/blog/headers/PLACEHOLDER.jpg"   # la pone el agente principal; no la busques
---
```

## Cómo verificar el Cypher

El servidor local corre en `localhost:7687` con el caso cargado.

```bash
~/envs/neo4j/cs.sh -q 'TU CONSULTA;' --format plain        # -q o -f siempre primero
```

Si una consulta modifica datos, reconstruye al final con
`docs/neo4j-course/caso/verify.sh` (50 segundos). No cambies los archivos de `caso/` salvo que el
outline lo pida; si necesitas un dato que el caso no tiene, dilo en tu reporte.

## Antes de entregar

Desde `front/` del worktree (`C:\Users\LaraJ\OneDrive\Documentos\Repositorios\Portfolio\.claude\worktrees\neo4j-course\front`):

```bash
npm run diagrams:lint -- <slug>       # sin errores; cada warning arreglado o justificado
npm run diagrams:render -- <slug>     # PNG en front/.diagram-preview/<slug>/: míralos con Read
npm run validate-links
```

Y además:
- Cuenta las palabras del cuerpo (todo lo que va después del frontmatter).
- Busca rayas y guiones en la prosa y años como afirmación del presente.
- Cada `$$` de bloque en su propia línea (si hay matemática).

Reporta en diez líneas: palabras, número y tipos de diagramas, qué Cypher probaste y qué quedó
como Enterprise sin probar, dudas o datos que faltaron. No hagas commit.
