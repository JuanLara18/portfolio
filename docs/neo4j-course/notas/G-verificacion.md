# G. Verificación contra fuentes primarias

Fecha de la verificación: 2026-11-28. Solo se usó lo que se pudo leer en neo4j.com, GitHub y cloud.google.com. Donde no se pudo confirmar, se dice "Sin confirmar" y qué se intentó. Los resúmenes de páginas pasaron por un modelo de lectura rápida, así que las cifras críticas (precios, versiones) conviene recontrastarlas antes de publicar.

## 1. NODES 2026 y GraphSummit (oct a nov 2026)

Veredicto: Confirmado en parte. No existe un comunicado único del evento; las novedades están repartidas en blogs.

- Relate by Neo4j: base de datos embebida, open source, para agentes (Rust, Python, WebAssembly; grafo en memoria, directorio o archivo). Anunciada el 11 nov con hackatón. Estado y licencia: no declarados en la fuente. Estado: announced.
- Virtual Graph GA en Aura (GCP, AWS, Azure): 23 nov (ver punto 2). Estado: GA.
- Neo4j Context Engine (capa de conocimiento, con Context Studio): anunciado en octubre, private preview según ISG (analista, 25 nov). Estado: private preview.
- Ontology Graph Specification: anunciada en noviembre, open source, sin estado declarado. Estado: announced.
- GRAPH TYPE: la sesión de NODES (12 nov) lo llama "now generally available"; el release de Aura de junio lo pasó a GA (punto 5).
- Neo4j Agent Memory Service: talleres en la página de NODES. Estado: sin confirmar.
- Sesión "Product Vision & Roadmap" (Sudhir Hasbe, CPO): la página de agenda no lista productos concretos. Los videos "Live from NODES" existen pero no se pudieron leer.

Sin confirmar: lista oficial de anuncios del GraphSummit de oct/nov; solo apareció el Context Engine de octubre. Cuidado: el artículo de ISG (25 nov) todavía describe Virtual Graph como public preview.

Fuentes: https://neo4j.com/nodes/ ; https://neo4j.com/blog/graph-database/announcing-the-relate-by-neo4j-hackathon-2026-build-ai-agents-on-an-embedded-graph-database/ ; https://isg-one.com/analyst-perspective/neo4j-context ; https://neo4j.com/nodes/agenda/neo4j-product-vision-roadmap/

## 2. Virtual Graph

Veredicto: Confirmado, con matices. La página de docs de Aura está desactualizada.

- El blog oficial (fechado 16 nov, actualizado con GA el 23 nov) dice GA en Aura sobre GCP, AWS y Azure. Una versión anterior del mismo post decía GA solo en GCP.
- La página https://neo4j.com/docs/aura/virtual-graph/ sigue titulada "Public Preview" y solo nombra Databricks y Snowflake. Gana el blog; hay que citar la fecha.
- Fuentes de datos en Aura: Snowflake, Databricks, BigQuery e Iceberg en S3 Table buckets. Enterprise Edition (preview, GA esperado en Q1 2027) añade DuckDB, SQLite, PostgreSQL y JDBC propio.
- Solo lectura. El Cypher se traduce de forma determinista (no con LLM) a SQL que corre en el warehouse; `EXPLAIN` muestra el SQL. Usa el rol que el cliente configura.
- Límites: sin `OPTIONAL MATCH`, subconsultas `EXISTS`, shortest path, patrones de longitud variable sin tope, ni búsqueda vectorial o full-text. Consultas no soportadas devuelven GQL 42NG1. Latencia de segundos a minutos. En GA aún faltan IdP externos, servidores MCP de Aura y Virtual Graph multifuente. Sin algoritmos de grafos (según la versión anterior del post).
- Precio (página de pricing): Standard 0,20 USD por GB hora (mínimo 4 GB); Dedicated 0,325 USD por GB hora con VPC y Private Link.

Fuentes: https://neo4j.com/blog/news/neo4j-virtual-graph-is-now-generally-available/ ; https://neo4j.com/docs/aura/virtual-graph/ ; https://neo4j.com/pricing/

## 3. Aura en Google Cloud: regiones y características por plan

Veredicto: Corregido en parte; la matriz oficial por plan no existe en una sola página.

- Regiones GCP: la página de regiones lista dos conjuntos, uno de 12 (asia-east1, asia-east2, asia-south1, asia-southeast1, australia-southeast1, europe-west1, europe-west2, europe-west3, northamerica-northeast1, us-central1, us-east1, us-west1) y otro de 39. La página no dice a qué plan corresponde cada conjunto. Sin confirmar la asignación. Nota: us-central1 tiene restricciones de capacidad.
- Planes y SLA (pricing): Free; Professional (desde 0,09 USD por GB hora, una sola zona, backups 7 días, soporte best effort); Business Critical (desde 0,20 USD por GB hora, multi zone, SLA 99,95%, backups 30 días, soporte 24x7); Virtual Dedicated Cloud (contactar ventas, VPC aislada, backups cada hora por 60 días).
- Private Service Connect en GCP: los docs lo asocian con Virtual Dedicated Cloud. La página de private endpoints de Business Critical solo cubre AWS PrivateLink y está en preview. Conclusión: para PSC en GCP, asumir VDC; Business Critical sin confirmar.
- Customer managed keys: docs listan VDC y AuraDS Enterprise, incluida GCP (llave simétrica, misma región que la instancia). Business Critical no aparece.
- Log forwarding a Cloud Logging: Business Critical, VDC y AuraDS Enterprise (docs de Aura). Usa Workload Identity Federation y fluent-bit. Los security logs son gratis al inicio; los query logs cobran egreso por volumen.
- SSO a nivel de instancia: docs de Aura dicen Okta, Entra ID, Keycloak, Google. La etiqueta de plan es inconsistente entre páginas; el changelog de ABAC lista Business Critical y VDC. Sin confirmar un enunciado oficial limpio.
- Multi zone y SLA: Business Critical (y VDC por diseño; el SLA de VDC no está en la página).

Fuentes: https://neo4j.com/pricing/ ; https://neo4j.com/docs/aura/platform/supported-cloud-regions/ no existe (404); la que funciona es https://neo4j.com/docs/aura/managing-instances/regions/ ; https://neo4j.com/docs/aura/security/customer-managed-keys/ ; https://neo4j.com/docs/aura/security/private-endpoints/ ; https://neo4j.com/docs/aura/logging/log-forwarding/ ; https://neo4j.com/docs/aura/platform/security/single-sign-on

## 4. Aura Agent

Veredicto: Confirmado, con precisión sobre el cobro.

- GA anunciado a inicios de 2026, gratis durante febrero; cobro desde marzo de 2026.
- Precio: 0,35 USD por hora de agente, pero solo para agentes externos (expuestos por endpoint público, REST o MCP). Los agentes internos no se cobran.
- Docs actuales: todos los agentes corren en europe-west1 (Bélgica), no se puede cambiar. Sin opción regional. Planes: Free, Professional y Business Critical (no VDC).
- Limitaciones de docs: solo consultas de lectura, sin historial de conversación, Text2Cypher puede dar resultados inconsistentes, endpoint de token MCP limitado a 15 solicitudes por hora por `client_id`.
- Relevante para un banco: el tráfico pasa por Bélgica y VDC queda fuera.

Fuentes: https://neo4j.com/docs/aura/aura-agent/ ; https://neo4j.com/blog/agentic-ai/neo4j-launches-aura-agent/ ; https://neo4j.com/product/aura-agent/

## 5. ABAC, PBAC y graph types

Veredicto: ABAC Confirmado como GA; PBAC Sin confirmar estado propio; graph types Confirmado GA con salvedades.

- ABAC: el changelog 2026 de neo4j/neo4j dice en 2026.03.1 "General availability release of attribute based access control". Requiere Enterprise Edition y Cypher 25. En Aura: Business Critical y VDC. En 2026.06 se añadieron tags de usuarios nativos, `SET CONDITION` y `abac.native.user_tags()`; en 2026.11 `abac.plugin.user_tags()`. Los docs de ABAC no llevan etiqueta de preview.
- PBAC: los docs no declaran preview ni GA. Se mejora en 2026.06 y 2026.08 (pertenencia a listas). Límites: un solo predicado literal por privilegio, un DENY falla abierto si no puede evaluarse, y las bases con property sharding no lo soportan. Disponibilidad en Aura: sin confirmar (hubo arreglo de "UDF in PBAC" en la release de Aura de junio, lo que sugiere que existe).
- Graph types: el release de Aura de junio 2026 dice "moves from public preview to GA". Se despliega empezando por AuraDB Free y luego planes superiores, sin fechas. El Cypher manual aún muestra un banner de preview (probable página vieja). Comprobar en el plan concreto antes de prometerlo.

Fuentes: https://github.com/neo4j/neo4j/wiki/Neo4j-2026-changelog ; https://neo4j.com/docs/operations-manual/current/authentication-authorization/attribute-based-access-control/ ; https://neo4j.com/docs/operations-manual/current/authentication-authorization/property-based-access-control/ ; https://neo4j.com/release-notes/aura/neo4j-aura-database-june-2026/ ; https://aura.feedback.neo4j.com/changelog/dynamic-time-based-access-control-with-abac-now-in-neo4j-aura

## 6. Infinigraph (property sharding)

Veredicto: Corregido en fechas y licencia.

- GA anunciado el 27 ene 2026 como "Infinigraph Edition". La función aparece en el servidor desde 2025.12.
- Solo self managed. Los docs marcan "Not available on Aura". TechTarget (sep 2025) decía Aura "coming soon"; sin confirmar que haya llegado.
- Licencia: no está en Enterprise estándar; la página de pricing la lista como edición aparte, contactar ventas, y los docs indican que requiere suscripción Infinigraph.
- Limitación: PBAC no funciona en bases con property sharding.
- Caso de producción público: ninguno encontrado. El blog de GA habla de 100 TB y de detección de crimen financiero solo como caso de uso genérico.

Fuentes: https://neo4j.com/blog/graph-database/infinigraph-is-generally-available/ ; https://neo4j.com/docs/operations-manual/current/scalability/sharded-property-databases/overview/ ; https://neo4j.com/pricing/ ; https://www.techtarget.com/data-technologies/news/366630145/Neo4js-latest-targets-graph-database-performance-at-scale

## 7. LTS y el aviso de 2026.08.0

Veredicto: Confirmado.

- 5.26 es la LTS vigente, con soporte hasta junio de 2028 (según la comunidad de Neo4j y endoflife.date). La 4.4 terminó el 30 nov 2025.
- Las notas de 2026.10.0 hablan de una próxima "2026.LTS" pero no dan número ni fecha. Esa LTS será la última que soporte High_limit; después hay que migrar a Block antes de actualizar. Sin confirmar cuál versión será.
- 2026.08.0 (10 sep 2026): las notas dicen textualmente "Please do not use the 2026.08.0 release" porque algunas consultas pueden fallar. Sin causa técnica publicada. 2026.08.1 corrige el fallo de monitoreo interno de recursos que hacía fallar consultas.
- Estado de versiones: 2026.10.x es la línea actual; 5.26.33 salió el 6 nov. 2026.11.0 quita el Browser legado y vuelve el formato de bloque limitado el predeterminado de Community.

Fuentes: https://neo4j.com/release-notes/database/neo4j-2026-08-0/ ; https://neo4j.com/release-notes/database/neo4j-2026-10-0/ ; https://endoflife.date/neo4j ; https://github.com/neo4j/neo4j/wiki/Neo4j-2026-changelog

## 8. Confirmación del lado de Google

Veredicto: Confirmado parcial. Gemini Enterprise y Gemini CLI sí; ADK y Agent Engine Sin confirmar en cloud.google.com.

- Gemini Enterprise: el blog de Google del 22 abr 2026 lista "Neo4j Agent" entre los agentes de partners en el Agent Gallery; enlace a Marketplace `neo4j-mp-public/neo4j-agent`.
- Gemini CLI: blog de Google del 18 feb 2026, extensión con cuatro servidores MCP (aura-api, cypher, data-modeling, memory).
- Dataflow: plantilla "Google Cloud to Neo4j" documentada por Google (carga desde BigQuery y Cloud Storage). Sin confirmar nada de BigQuery Graph Analytics en páginas de Google; solo lo dice Neo4j.
- Google SecOps documenta ingesta de logs de Aura.
- Vertex AI y ADK: solo aparecen en el blog de Neo4j de abril ("From agents to analytics"), sin estado GA o preview y sin página de Google que lo corrobore. Sin confirmar.
- Marketplace: un resultado de búsqueda indica que el listado de Enterprise Edition fue deprecado desde el 17 feb 2026, mientras el blog de Neo4j de abril habla de un listado de EE actualizado. Contradicción sin resolver; revisar el listado antes de citarlo.

Fuentes: https://cloud.google.com/blog/products/ai-machine-learning/partner-built-agents-available-in-gemini-enterprise ; https://cloud.google.com/blog/topics/developers-practitioners/using-the-neo4j-extension-in-gemini-cli ; https://docs.cloud.google.com/dataflow/docs/guides/templates/provided/google-cloud-to-neo4j ; https://docs.cloud.google.com/chronicle/docs/ingestion/default-parsers/neo4j ; https://neo4j.com/blog/graph-database/from-agents-to-analytics-whats-new-from-neo4j-on-google-cloud/

## 9. Servidor MCP oficial

Veredicto: Confirmado, con versión corregida.

- Repo github.com/neo4j/mcp, versión actual v2.1.2 (23 nov 2026); v1.5.0 fue el 24 mar 2026; v2.0.0 (28 oct) fue un cambio mayor. Sin etiqueta explícita GA o beta en la página; lleva versión estable 2.x y docs en neo4j.com/docs/mcp.
- Herramientas: `get-schema`, `read-cypher` (solo lectura verificada con EXPLAIN), `write-cypher` (se desactiva con `NEO4J_MCP_READ_ONLY=true`), `list-gds-procedures`.
- Auth: modo stdio con usuario y contraseña por variables de entorno; modo HTTP con Basic o Bearer por solicitud. Desde 2.0.0 el endpoint es `/db/{databaseName}/mcp`, la URI de Neo4j va por solicitud en `X-Neo4j-MCP-URI` y se exige `NEO4J_MCP_HTTP_ALLOWED_URIS`. Credenciales inválidas dan 401. Requiere APOC.
- Hay un tercer producto: MCP for Aura, alojado por Neo4j, OAuth por navegador, sin costo en Free, Professional y Business Critical (VDC "coming soon"); post del 21 jul 2026.
- Labs `neo4j-contrib/mcp-neo4j` (cypher, memory, data-modeling, aura-api): sin SLA ni garantías de compatibilidad, y el repo remite al servidor oficial. No hay aviso formal de deprecación encontrado.

Fuentes: https://github.com/neo4j/mcp ; https://github.com/neo4j/mcp/releases ; https://neo4j.com/docs/mcp/current/ ; https://neo4j.com/blog/genai/introducing-mcp-for-aura/ ; https://github.com/neo4j-contrib/mcp-neo4j

## 10. Críticas independientes y licencias

Veredicto: Sin confirmar críticas empresariales sólidas e independientes. Lo encontrado es débil o de competidores.

- Neo4j v. PureThink (ONgDB): el fallo de 2022 del Noveno Circuito, no publicable, sostuvo que llamar "open source" a una versión sin la Commons Clause era publicidad falsa. Software Freedom Conservancy presentó un amicus en enero 2025 y el caso seguía en apelación. Estado final: sin confirmar. Es una crítica de licenciamiento creíble (The Register, OSI, SFC). Fuentes: https://www.theregister.com/2022/04/02/court_neo4j_ruling/ ; https://opensource.org/blog/modified-agplv3-removes-freedoms-adds-legal-headaches ; https://sfconservancy.org/news/2025/jan/13/neo4j-amicus/
- Límites de escala: la propia guía de Neo4j implica que cada copia del clúster tiene todo el grafo y que más servidores multiplican lecturas, no escrituras; Infinigraph responde a eso. Lo repiten PuppyGraph y TigerGraph, que son competidores. Tratar como indicio, no como prueba.
- TechTarget (sep 2025), analistas McKnight y ESG: ven espacio de mejora en GDS, vectores y RAG, y plantillas por industria. Crítica suave. Fuente: https://www.techtarget.com/data-technologies/news/366630145/Neo4js-latest-targets-graph-database-performance-at-scale
- Costo y licencias hoy: Enterprise e Infinigraph son "contactar ventas", sin precio público; Community es GPL3 y 2026.11 le pone un formato de bloque limitado por defecto; GDS Community queda limitado a 4 núcleos y GDS Enterprise es licencia anual. Fuente: https://neo4j.com/pricing/
- Cláusula de los términos de Aura Self-Serve que prohíbe ejecutar software bajo AGPL o GPL durante la suscripción y 36 meses después: la cita un sitio de competidor; no se verificó en el texto legal. Sin confirmar.
- Buscado sin éxito: un post mortem de ingeniería independiente de una migración fuera de Neo4j.

## Correcciones a otras notas

| Nota | Afirmación | Corrección | Fuente |
|---|---|---|---|
| B o C | Virtual Graph en public preview (según docs de Aura) | GA el 23 nov 2026 en GCP, AWS y Azure; la página de docs está desactualizada. Solo lectura, fuentes Snowflake, Databricks, BigQuery, Iceberg | https://neo4j.com/blog/news/neo4j-virtual-graph-is-now-generally-available/ |
| F | Aura Agent a 0,35 USD por hora | Solo agentes externos; los internos son gratis. Siempre en europe-west1; no incluye VDC | https://neo4j.com/docs/aura/aura-agent/ |
| D | ABAC desde 2026.03 | GA desde 2026.03.1; Aura solo Business Critical y VDC | https://github.com/neo4j/neo4j/wiki/Neo4j-2026-changelog |
| D | Graph types GA en 2026.06 y disponibles en Aura | GA en la release de Aura de junio, pero con despliegue gradual desde Free hacia arriba; el manual aún muestra banner de preview | https://neo4j.com/release-notes/aura/neo4j-aura-database-june-2026/ |
| C | Infinigraph GA desde 2025.12 | Función desde 2025.12; GA de la edición anunciado el 27 ene 2026; solo self managed, edición con licencia aparte, no en Aura | https://neo4j.com/blog/graph-database/infinigraph-is-generally-available/ |
| C o D | PBAC compatible con todo | No funciona con bases con property sharding; un solo predicado literal; DENY falla abierto | https://neo4j.com/docs/operations-manual/current/authentication-authorization/property-based-access-control/ |
| C | PSC, CMK y log forwarding en Business Critical | CMK y PSC en GCP: docs solo listan VDC (y AuraDS Enterprise para CMK); log forwarding sí incluye Business Critical | https://neo4j.com/docs/aura/security/customer-managed-keys/ |
| C | 5.26 LTS y 2026.x | 5.26 LTS hasta junio 2028; existe una "2026.LTS" futura sin número ni fecha; evitar 2026.08.0 | https://neo4j.com/release-notes/database/neo4j-2026-08-0/ |
| F | Servidor MCP oficial en una versión 1.x | Va en v2.1.2 (23 nov); cambios incompatibles en 2.0.0 (endpoint `/db/{db}/mcp`, header de URI, allowlist). Existe además MCP for Aura alojado | https://github.com/neo4j/mcp/releases |
| F | Integraciones con Google (ADK, Agent Engine) | Solo Gemini Enterprise y Gemini CLI tienen página de Google; ADK y Agent Engine solo en blog de Neo4j | https://cloud.google.com/blog/products/ai-machine-learning/partner-built-agents-available-in-gemini-enterprise |
| C | URLs de pricing y regiones | La URL de regiones correcta es /docs/aura/managing-instances/regions/ y el pricing vigente es https://neo4j.com/pricing/ | https://neo4j.com/pricing/ |
