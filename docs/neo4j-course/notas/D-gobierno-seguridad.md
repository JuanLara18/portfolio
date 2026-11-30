# D. Gobierno y seguridad

Fecha de la investigación: 2026-11-28. Última versión de Neo4j vista en las páginas: 2026.10 (current), 5.26 (LTS). Abreviaturas: OM = Operations Manual, CM = Cypher Manual, BC = Aura Business Critical, VDC = Aura Virtual Dedicated Cloud, EE = Enterprise Edition, RBAC = control de acceso por roles, ABAC = control de acceso por atributos, PBAC = control de acceso por valores de propiedad.

## 1. Fuentes revisadas

| URL | Qué es | Versión o fecha |
|---|---|---|
| https://neo4j.com/docs/operations-manual/current/authentication-authorization/ | Índice de autenticación y autorización, modelo en la base `system` | 2026.10 |
| https://neo4j.com/docs/operations-manual/current/authentication-authorization/manage-privileges/ | GRANT, DENY, REVOKE, IMMUTABLE, semántica | 2026.10 |
| https://neo4j.com/docs/operations-manual/current/authentication-authorization/property-based-access-control/ | PBAC: reglas por valor de propiedad, límites, rendimiento | 2026.10 |
| https://neo4j.com/docs/operations-manual/current/authentication-authorization/attribute-based-access-control/ | ABAC con `AUTH RULE` | 2026.03 (nuevo), 2026.06 (tags) |
| https://neo4j.com/docs/operations-manual/current/authentication-authorization/dbms-administration/dbms-auth-rule-management-privileges | Privilegios para administrar auth rules | 2026.03 |
| https://neo4j.com/docs/operations-manual/current/authentication-authorization/built-in-roles/ | Roles incluidos | 2026.10 |
| https://neo4j.com/docs/operations-manual/current/authentication-authorization/auth-providers/ | Proveedores por usuario (OIDC, LDAP, native) | 2026.10 |
| https://neo4j.com/docs/operations-manual/current/authentication-authorization/sso-integration/ | SSO OIDC: claims, grupos a roles | 2026.10 |
| https://neo4j.com/docs/operations-manual/current/authentication-authorization/ldap-integration/ | LDAP | 2026.10 |
| https://neo4j.com/docs/operations-manual/current/monitoring/logging/ | `security.log` y `query.log` | 2026.10 |
| https://neo4j.com/docs/aura/classic/platform/security/single-sign-on | SSO en Aura (consola e instancias) | vigente |
| https://neo4j.com/docs/aura/preview/user-management | Roles de organización, proyecto e instancia en Aura | vigente (rama preview del sitio) |
| https://neo4j.com/docs/aura/security/tool-auth/ | Tool authentication con usuario de Aura | vigente |
| https://neo4j.com/docs/aura/logging/log-forwarding/ | Reenvío de logs de seguridad y de consultas | vigente |
| https://neo4j.com/docs/aura/security/encryption/ | Cifrado en tránsito y en reposo | vigente |
| https://neo4j.com/docs/aura/security/customer-managed-keys/ | CMK en Aura | vigente |
| https://neo4j.com/docs/aura/security/secure-connections/ y .../private-endpoints/ | Red privada, TLS | vigente |
| https://trust.neo4j.com/ | Trust Center: certificaciones | consultada 2026-11-28 |
| https://neo4j.com/docs/aura/managing-instances/multiple-databases/ | Bases múltiples en Aura, límites | vigente |
| https://neo4j.com/docs/operations-manual/current/database-administration/standard-databases/configuration-parameters/ | `dbms.max_databases` | 2026.10 |
| https://neo4j.com/docs/cypher-manual/current/schema/graph-types/ y .../set-graph-types/ | Graph types | 2026.02 preview, GA 2026.06 |
| https://neo4j.com/docs/cypher-manual/current/schema/constraints/ | Tipos de constraints y edición | 2026.10 |
| https://github.com/michael-simons/neo4j-migrations | neo4j-migrations | 4.3.1 según el README |
| https://neo4j.com/labs/liquibase/docs | Extensión Liquibase para Neo4j | 5.0.4.1 |
| https://neo4j.com/docs/mcp/current/ , .../authentication/ , .../http-configuration/ | Servidor MCP oficial: auth y configuración | v2 (current) |
| https://github.com/neo4j/mcp | README del servidor MCP: modo solo lectura | sin versión en la página |
| https://docs.cloud.google.com/dataplex/docs/open-lineage | Ingesta de OpenLineage en Dataplex | vigente |
| https://neo4j.com/customer-stories/national-mortgage-association/ , https://neo4j.com/blog/real-time-data-lineage-ubs/ | Casos de lineage en Neo4j | sin fecha verificada |

No pude leer: la página de IMPERSONATE del OM (404 en dos rutas; solo resumen de búsqueda), la página de graph types con sintaxis completa de extensión, ni el whitepaper de VDC.

## 2. Ideas esenciales

1. **La seguridad es un modelo de tres capas: autenticar, asignar roles, privilegios sobre el grafo.** Los privilegios se asignan a roles y los roles a usuarios; todo vive en la base `system`. Los roles incluidos son `PUBLIC` (todos los usuarios), `reader`, `editor`, `publisher`, `architect` y `admin`, cada uno incluye al anterior: reader lee todo; editor escribe sobre lo existente; publisher crea labels, tipos y property keys nuevos; architect gestiona índices y constraints; admin gestiona bases, usuarios, roles y privilegios (OM built-in roles). Todo esto es EE, BC y VDC. Community no tiene RBAC (no verificado en página, ver Huecos).

2. **Los privilegios de grafo se dividen en TRAVERSE, READ y MATCH, y se aplican a un subgrafo.** TRAVERSE deja "encontrar" el elemento; READ deja leer propiedades; MATCH es TRAVERSE más READ. Se acotan por base (`ON GRAPH nombre`), por label (`NODES`), por tipo de relación (`RELATIONSHIPS`), por propiedad (`READ {prop}`) y por valor (`FOR (n) WHERE ...`). WRITE es aparte y no admite `FOR` por valor (OM manage-privileges). Eso permite definir un subgrafo visible por rol.

3. **GRANT y DENY no se anulan entre sí: DENY gana.** El acceso exige un GRANT y ningún DENY relevante. `DENY` no borra el `GRANT`; ambos existen y `REVOKE` quita uno u otro (OM manage-privileges). Si un rol no tiene `ACCESS` sobre una base, no ve ninguna de sus datos.

4. **Lo prohibido para leer desaparece en silencio; lo prohibido para escribir da error.** Una restricción de lectura hace que "el grafo parezca más pequeño": las consultas devuelven solo lo visible, sin error ni aviso. Una restricción de escritura falla al escribir (OM manage-privileges). Consecuencia: un conteo o un camino pueden ser distintos para dos roles sin que nada lo señale, lo que importa para pruebas y para agentes.

5. **Autenticación en una empresa: SSO OIDC con proveedores por usuario, no usuarios nativos.** Neo4j admite native, LDAP, OIDC, plugins y Kerberos (add-on). Con `dbms.security.require_local_user=true` cada usuario debe existir en la base con un proveedor asociado (OIDC se empareja por `sub` más nombre del proveedor). Los grupos del IdP se mapean a roles con `authorization.group_to_role_mapping` (OM sso-integration, auth-providers). Flujo recomendado: `pkce`; `implicit` queda deprecado desde 2026.06.

6. **ABAC (2026.03) asigna roles por atributos del token; PBAC filtra datos por valor de propiedad. No son lo mismo.** ABAC decide qué roles tiene el usuario (`CREATE AUTH RULE ... SET CONDITION abac.oidc.user_attribute('department') = 'sales'`). PBAC decide qué filas ve un rol (`GRANT READ {*} ON GRAPH * FOR (n) WHERE n.classification IN [...]`). Se pueden combinar: claim del IdP a rol, rol a regla por valor.

7. **El mapa de gobierno en Aura se parte en consola (plano de gestión) y base (plano de datos).** En consola hay roles de organización (`ORG_OWNER`, `ORG_ADMIN`, `ORG_MEMBER`) y de proyecto (`PROJECT_ADMIN`, `PROJECT_MEMBER`, `PROJECT_VIEWER`, `METRICS_READER`). En la base se aplica RBAC normal; la gestión de la consola "no reemplaza" el RBAC de la base (Aura user-management). El SSO de consola y el de instancia son configuraciones distintas, y los grupos no otorgan roles de organización.

8. **La auditoría sale por dos logs: `security.log` y `query.log`; en Aura se reenvían a Cloud Logging.** `security.log` registra logins, comandos de administración sobre `system` y fallos de autorización RBAC; `query.log` registra consultas (OM logging, EE). Aura BC y VDC reenvían ambos a Google Cloud Logging del proyecto propio por Workload Identity Federation, por el endpoint interno `logging.googleapis.com` (Aura log-forwarding).

9. **El esquema es el contrato, y desde 2026.06 hay graph types.** Constraints de unicidad no son exclusivos de EE; existencia, tipo de propiedad y clave sí. Los graph types (Cypher 25, EE, GA en 2026.06) declaran nodos, relaciones, propiedades y tipos en un solo bloque `ALTER CURRENT GRAPH TYPE SET`, abiertos: solo restringen lo que declaran (CM graph-types, constraints). La documentación recomienda graph types sobre el `CREATE CONSTRAINT` antiguo.

10. **Para IA, el control real es el rol de la base, no el prompt.** El servidor MCP oficial en modo HTTP no guarda credenciales: recibe Basic o Bearer en cada petición y los pasa a Neo4j, que aplica el RBAC de ese usuario (MCP authentication, http-configuration). `NEO4J_MCP_READ_ONLY=true` quita `write-cypher`, pero la propia doc advierte que procedimientos mal clasificados pueden saltarse el chequeo de solo lectura (README). Un rol de solo lectura limita el daño, no evita la inyección.

## 3. Lo nuevo y lo anunciado

| Tema | Estado | Versión | Edición o tier | Fuente |
|---|---|---|---|---|
| Graph types | Preview desde 2026.02, GA | 2026.06 | EE, Cypher 25 solamente. Aura: la página no lo dice | CM graph-types; blog preview https://neo4j.com/blog/developer/graph-type-schema-enforcement-made-easy-preview/ |
| ABAC con `AUTH RULE` y claims OIDC | Introducido; la página no dice "GA" ni "preview" | 2026.03 | EE, BC, VDC | OM attribute-based-access-control |
| Tags en usuarios nativos y `abac.native.user_tags()` | Introducido; sin etiqueta GA | 2026.06 (en PBAC: 2026.10 para usarla en reglas por propiedad) | EE, BC, VDC | OM ABAC y PBAC |
| Privilegios `AUTH RULE MANAGEMENT` | Introducido | 2026.03 | EE, BC, VDC | OM dbms-auth-rule-management-privileges |
| Restricción: no se puede dar DENY a un rol asignado a un auth rule | Vigente | 2026.03 | igual | OM manage-privileges |
| PBAC base | Introducción no indicada en la página | n/d | EE, BC, VDC | OM PBAC |
| PBAC con `value IN var.property` (Cypher 25) | Introducido | 2026.08 | igual | OM PBAC |
| `implicit` flow OIDC | Deprecado, se eliminará | desde 2026.06 | EE | OM sso-integration |
| `db.logs.query.obfuscate_errors` | Introducido | 2026.01 | EE | OM logging |
| Private endpoints BC | Public Preview, solo AWS en la página leída; GCP no mencionado | vigente | BC | https://neo4j.com/docs/aura/security/private-endpoints/ |
| Private endpoints VDC en GCP (PSC) | Documentado, sin etiqueta de preview | vigente | VDC (y AuraDS Enterprise) | https://neo4j.com/docs/aura/security/secure-connections/ |
| Servidor MCP oficial v2 | La página no dice "GA" | v2 (current) | todas, bearer solo con EE o Aura | MCP authentication |

Nota de coherencia con la nota C: C sitúa private endpoints y CMK en VDC; aquí se confirma. La página de private endpoints de BC existe pero describe solo AWS y preview. No presentar BC con PSC en GCP como disponible sin confirmar.

## 4. Decisiones y trade-offs

| Decisión | Opciones | Cuándo cada una |
|---|---|---|
| Aislar un dominio o tenant | (a) base por tenant; (b) labels más RBAC o PBAC en una base; (c) instancias separadas | (a) si hay pocos tenants (decenas) y quieres aislamiento fuerte de datos y privilegios sin pagar una instancia por cada uno. (b) si hay muchos tenants o consultas que cruzan dominios y aceptas que el aislamiento depende de reglas bien escritas. (c) si exiges aislamiento de cómputo, claves o red distintas |
| Dónde corre la regla de acceso | Privilegios por label y tipo; PBAC por valor de propiedad; ABAC por claim | Label y tipo por defecto (más barato). PBAC solo si la clasificación varía por fila. ABAC para elegir roles según el IdP |
| Proveedor de identidad | SSO OIDC; LDAP; native | OIDC con Entra o Google como estándar. LDAP si el directorio ya lo exige. Native solo para cuentas técnicas y emergencia |
| Identidad del agente o servicio | Cuenta de servicio con rol fijo; impersonación del usuario final; bearer del usuario en cada petición | Rol fijo de solo lectura para agentes con alcance acotado. Impersonación o bearer cuando el agente debe ver lo que ve la persona |
| Esquema | Constraints sueltas; graph type; Liquibase o neo4j-migrations | Graph type como definición declarativa en EE. Una herramienta de migraciones para versionar y revisar el cambio en git |
| Borrado de datos personales | Borrar nodo PII; separar PII en nodos propios; seudonimizar | Ver sección 8. Separar y borrar con `DETACH DELETE` más proceso sobre backups |

Límites de multi tenancy (hechos):
- Aura bases múltiples: solo BC y VDC. Máximo 5 bases por GB de RAM, tope de 100 (BC) y 250 (VDC), 20 instancias de bases múltiples por proyecto. Todas comparten cómputo y memoria. Se habilita al crear la instancia y no se cambia después; las bases solo se crean por consola o API, no con Cypher (Aura multiple-databases).
- Autenticación en Aura es "a nivel de instancia": todas las bases comparten credenciales y cadena de conexión (misma fuente). El RBAC por base sí es posible con `GRANT ACCESS ON DATABASE`, pero esa página no lo describe.
- Self managed: `dbms.max_databases` por defecto 100, cuenta bases en línea y fuera de línea, EE (OM configuration-parameters).
- Una opinión de foro dice que miles de bases son poco prácticas; no es dato oficial.

## 5. Trampas

- **Creer que DENY se puede deshacer añadiendo un GRANT.** DENY gana siempre. Si un rol tiene el DENY, ningún GRANT posterior lo supera. Alternativa: diseñar roles aditivos solo con GRANT y usar DENY para excepciones puntuales.
- **Fiarse de que "no vi el dato" significa "no existe".** Con restricción de lectura el resultado es silencioso: sin error. Un agente puede concluir que algo no existe. Alternativa: pruebas por rol en CI comparando conteos esperados y registro de qué rol ejecutó cada consulta.
- **PBAC con una propiedad que el usuario puede cambiar.** La doc lo dice: la propiedad usada en la regla no debe ser modificable por los usuarios. Alternativa: que solo la escriba el pipeline de carga, y que el rol del consumidor no tenga WRITE sobre ella.
- **DENY en PBAC que "falla abierto".** Si el criterio no se puede evaluar (propiedad ausente), la restricción no se aplica y un GRANT más amplio da acceso. Alternativa: hacer obligatoria la propiedad de clasificación con constraint de existencia o graph type, y preferir GRANT por lista blanca de valores.
- **Reglas ABAC basadas en la ausencia de una etiqueta.** Un usuario sin tags satisface la regla; la doc lo desaconseja y no permite `NOT ... IN abac.native.user_tags()` ni DENY con esa función. Con `abac.native.user_tags()` además un usuario OIDC o LDAP necesita un usuario nativo vinculado, o la regla no coincide con nadie.
- **Creer que ABAC restringe los roles RBAC.** Si un usuario recibe un rol por RBAC y por ABAC, lo conserva aunque la regla ABAC no se cumpla. Alternativa: no asignar por RBAC directo los roles que quieres condicionados.
- **Roles con DENY asignados a un auth rule.** No se permite; hay que separar roles aditivos (para reglas) de roles con denegaciones (asignación directa).
- **Granularidad fina sin medir.** El coste crece con el número de propiedades por elemento y de privilegios por valor; TRAVERSE por valor es más caro que READ; el efecto se multiplica con almacenamiento en disco y se recomienda formato `block`. Para rutas críticas, diseñar los privilegios alrededor de labels (OM PBAC). No hay cifras publicadas en la página.
- **`query.log` como fuga de PII.** Por defecto `obfuscate_literals=false` y `parameter_logging_enabled=true`; la doc recomienda `true` para literales en producción. Los parámetros se siguen registrando salvo que se desactive esa opción, y `obfuscate_literals` no oculta literales dentro de parámetros. También: consultas que no parsean no se registran con su texto, y `early_raw_logging_enabled` registra el texto crudo sin ofuscar contraseñas (OM logging).
- **Dar por hecha la retención de logs en Aura.** La página de reenvío no especifica retención ni campos; la retención la pones tú en Cloud Logging o en el sink. En self managed, `server-logs.xml` rota a 20 MB y conserva 7 archivos por defecto (OM logging), lo que es poco para auditoría.
- **Elegir CMK después.** La clave se elige al crear la instancia; cambiarla exige clonar. Si la clave se pierde, los datos y los backups quedan inaccesibles, y si se deshabilita Neo4j no puede gestionar la instancia (Aura CMK).
- **Aura Tool authentication para aplicaciones.** Sirve para personas en Query y Bloom; la página no cubre apps ni agentes y no está disponible en VDC (Aura tool-auth).
- **Credenciales de API de Aura para datos.** Las credenciales OAuth de la API de Aura (`client_credentials`, token de una hora) gestionan la plataforma, no consultan el grafo. Heredan los roles del usuario que las crea (búsqueda sobre https://neo4j.com/docs/aura/api/authentication/, no leí la página).
- **Confiar en `read-cypher` como barrera.** El servidor MCP comprueba la clase de consulta con `EXPLAIN`, pero admite que procedimientos o funciones mal clasificados pueden saltarse la validación (README neo4j/mcp). La barrera segura es el rol de base sin WRITE y sin procedimientos de riesgo.
- **Text2Cypher ejecutando lo que el LLM escribe.** Caso documentado: `Text2CypherRetriever` de neo4j-graphrag ejecutaba Cypher generado y la corrección en 1.16.0 pasó a ejecutar `EXPLAIN` primero y rechazar lo no clasificado como lectura; Langroid CVE-2026-55615 (inyección de prompt directa o por RAG, llegando a ejecución de comandos si hay APOC) y LangChain CVE-2024-8309 (resumen de búsqueda, fuentes secundarias; ver Huecos). Alternativa: plantillas Cypher parametrizadas en herramientas propias, rol de solo lectura con labels acotados y APOC sin procedimientos sin restricción.

## 6. En GCP

- **IdP.** Entra y Google son válidos para OIDC. En Aura, Entra tiene tipo propio de IdP y mapea grupos por Object ID; Google figura como IdP de login de consola, pero la página no da pasos para instancias (Aura SSO). Requisito: IdP accesible públicamente y Authorization Code Flow. Instancia SSO exige BC, VDC o AuraDS Enterprise.
- **Auditoría hacia Cloud Logging.** Aura BC y VDC reenvían `security` y `query` logs al proyecto GCP propio, y se pueden enrutar por Log Router a BigQuery, Cloud Storage o SIEM (Aura log-forwarding). Hay una guía de Google SecOps con sink a GCS que filtra `resource.type="generic_node"` (https://docs.cloud.google.com/chronicle/docs/ingestion/default-parsers/neo4j, solo resultado de búsqueda). Coste: los de seguridad "inicialmente gratuitos", los de consulta cobran egress por volumen; filtro "Remove start entries" reduce casi a la mitad. En self managed en GKE, tendrías que escribir `security.log` y `query.log` en JSON (`JsonTemplateLayout`) y recogerlos con el agente de logging que uses; la estructura de campos está en OM logging.
- **Cifrado.** TLS 1.2 y 1.3 con suites restringidas para clientes; cifrado en reposo AES-256 con claves del proveedor por defecto (Aura secure-connections y encryption). CMK con Cloud KMS: clave simétrica en la misma región, regional, y tres service accounts mostradas por Aura con los roles Encrypter/Decrypter y Viewer. CMK es VDC y AuraDS Enterprise.
- **Red.** Private endpoints en GCP con Private Service Connect para VDC. Detalle de hub and spoke ya cubierto en la nota C.
- **Dataplex y lineage.** Dataplex Universal Catalog acepta eventos OpenLineage por `ProcessOpenLineageRunEvent` (solo eventos de ejecución, versiones 1 y 2, máximo 5 MB), también de sistemas externos y pipelines propios (Dataplex open-lineage). Neo4j no aparece como productor ni conector oficial en lo que encontré.
- **Datos en BigQuery y gobierno.** El gobierno de columna y políticas de BigQuery no se hereda al grafo: lo que cargas a Neo4j es una copia y debe llevar su clasificación como propiedad o label desde la carga (inferencia de diseño, sin fuente).
- **Gateway.** Apigee delante de una API o de un servidor MCP propio, no delante de Bolt (diseño de la nota C). El servidor MCP oficial acepta bearer de IdP; el tamaño real de ese paso en un banco es decisión propia.

## 7. Dibujos candidatos

1. **Capas de acceso.** Persona o agente, IdP (claims), auth rule o group mapping, rol, privilegios (base, grafo, label, propiedad, valor), subgrafo visible. Muestra dónde actúa ABAC y dónde PBAC.
2. **El mismo grafo visto por dos roles.** Un grafo de clientes, cuentas y transacciones; el rol analista ve los nodos sin PII y con las relaciones de TRAVERSE; el rol cumplimiento ve todo. Marca los nodos que "desaparecen" y que ninguna consulta avisa.
3. **Matriz GRANT y DENY.** Tabla 2 por 2 con resultado (acceso, sin acceso) y la nota de que DENY no borra GRANT.
4. **Plano de gestión y plano de datos en Aura.** Roles de organización y proyecto arriba, roles de base abajo, flechas que no se cruzan salvo `console_<rol>_<dbid>` para tool auth.
5. **Flujo de auditoría.** Neo4j (security y query log), reenvío por Workload Identity Federation, Cloud Logging, Log Router, sink a BigQuery o SIEM.
6. **Agente con identidad.** Agente, servidor MCP en HTTP, bearer del IdP, Neo4j con SSO, rol, subgrafo; frente a la variante de cuenta de servicio fija de solo lectura.
7. **Esquema como contrato.** Git con graph type y migraciones, revisión, aplicación a la base por entorno, verificación.

## 8. Ejemplos y casos

Cypher verificado contra la sintaxis de las páginas citadas (los que no aparecen literalmente en una página se marcan).

Rol de lectura acotado a una base y a un subgrafo (forma `GRANT MATCH {*} ON GRAPH * NODE * ...` visible en OM manage-privileges; el resto sigue la plantilla de sintaxis de esa página):

```cypher
CREATE ROLE analistaRiesgo;
GRANT ACCESS ON DATABASE riesgo TO analistaRiesgo;
GRANT MATCH {*} ON GRAPH riesgo NODES Cliente, Cuenta TO analistaRiesgo;
GRANT MATCH {*} ON GRAPH riesgo RELATIONSHIPS TITULAR_DE TO analistaRiesgo;
```

Propiedad sensible solo para otro rol (plantilla de sintaxis, ejemplo propio, no literal de la página):

```cypher
DENY READ {documento} ON GRAPH riesgo NODES Cliente TO analistaRiesgo;
```

PBAC literal de OM property-based-access-control: filas por clasificación.

```cypher
DENY MATCH {*} ON GRAPH * FOR (n) WHERE n.classification <> 'UNCLASSIFIED' TO regularUsers
GRANT READ {*} ON GRAPH * FOR (n) WHERE n.classification IN ['UNCLASSIFIED', 'PUBLIC'] TO regularUsers
```

Valor en lista (Cypher 25, 2026.08), literal de la misma página:

```cypher
GRANT READ {*} ON GRAPH * FOR (n) WHERE 'EU' IN n.regions TO regularUsers
```

ABAC, literal de OM attribute-based-access-control:

```cypher
CREATE AUTH RULE salesRule SET CONDITION abac.oidc.user_attribute('department') = 'sales';
GRANT ROLE lectorVentas TO AUTH RULE salesRule;
```

Config SSO, de OM sso-integration (proveedor de ejemplo "mysso"):

```properties
dbms.security.authentication_providers=oidc-mysso,native
dbms.security.authorization_providers=oidc-mysso,native
dbms.security.oidc.mysso.authorization.group_to_role_mapping=neo4j_readonly=reader;neo4j_dba=admin
```

Graph type, literal de CM set-graph-types:

```cypher
ALTER CURRENT GRAPH TYPE SET {
    (:Person => :Resident {name :: STRING NOT NULL}),
    (:City => {name :: STRING NOT NULL, population :: INTEGER}),
    (:Resident)-[:LIVES_IN => {since :: DATE NOT NULL}]->(:City)
}
```

Notas: reemplaza cualquier graph type o constraint previo; si hay datos que lo violan no se puede fijar; requiere `CREATE CONSTRAINT` y `DROP CONSTRAINT`, más `NAME MANAGEMENT` si introduce nombres nuevos. En un script de importación completa solo se admite `SET`, desde 2026.05 (resumen de búsqueda sobre OM import).

Migraciones:
- neo4j-migrations (Labs, Michael Simons): migraciones en Cypher o Java, soporta releases 2025 y 2026, Neo4j 3.5, 4.1 a 4.4 y 5, y menciona multidatabase e impersonación (README). Versión mostrada: 4.3.1; la búsqueda daba 2.10.1 para otros artefactos, así que la versión actual queda por confirmar.
- Liquibase: extensión Neo4j versión 5.0.4.1, requiere Neo4j 4.4 o superior, Community y Enterprise (https://neo4j.com/labs/liquibase/docs). Formatos y rollback no aparecen en esa página.
- Las dos son proyectos de Labs, sin soporte de producto garantizado (neo4j-migrations lo dice; Liquibase no lo dice en la página leída).
- Lo que aplica en git: modelo como archivos (graph type, constraints, índices, roles y privilegios exportados con `SHOW PRIVILEGES AS COMMANDS`, que la doc muestra como forma de recuperar el estado) y migraciones numeradas revisadas por PR.

Dato personal y borrado (hallazgos limitados):
- La guía de Neo4j sobre GDPR es de 2018 y habla de mapear dónde vive el dato personal y su lineage; no cubre `DETACH DELETE` ni separar nodos PII (https://neo4j.com/blog/graph-database/gdpr-compliance-4-simple-steps-gdpr-solution/).
- Una fuente externa (Red Gate) señala que una marca de borrado lógico no es borrado y que los backups se pueden poner "fuera de uso" hasta que caducan (https://www.red-gate.com/simple-talk/?p=112790, resumen de búsqueda).
- Patrón sugerido, sin fuente y marcado como diseño propio: PII en nodos separados (`:PersonaPII`) enlazados a un identificador seudónimo en el nodo de negocio, con privilegio de lectura solo para un rol; el derecho al olvido borra el nodo PII con `DETACH DELETE` y deja el resto del grafo con un seudónimo huérfano. Aun así quedan copias en índices vectoriales, embeddings, backups, logs de consultas (si no se ofuscó) y en otros sistemas.

Lineage, catálogo y propiedad de datos:
- Casos publicados por Neo4j: UBS construyó una plataforma de lineage y gobierno sobre Neo4j y calcula lineage en el grafo (https://neo4j.com/blog/real-time-data-lineage-ubs/); National Mortgage Association ingiere lineage estático de AWS RDS y Collibra más eventos en tiempo real, con unos 5,6 millones de nodos y 12 millones de relaciones (https://neo4j.com/customer-stories/national-mortgage-association/); IBM Manta eligió Neo4j tras una prueba de concepto (https://neo4j.com/case-studies/ibm-manta-data-lineage/). Son casos publicados por el proveedor.
- Collibra admite OpenLineage para lineage técnico (https://www.collibra.com/blog/uncover-data-blindspots-with-openlineage); Dataplex también. No hallé un conector Neo4j a Collibra ni a Dataplex. El camino plausible es que el grafo sea consumidor y productor de metadatos por sus propias cargas, no sustituto del catálogo (inferencia).
- Propiedad de datos en un grafo empresarial compartido: modelar `DataProduct`, `Owner`, `Steward` y `Classification` como nodos o propiedades del grafo de metadatos y reflejarlos en roles (un rol por producto de datos) es diseño propio sobre las primitivas anteriores, sin fuente.

IA y agentes (servidor MCP oficial, de las páginas MCP):
- Transporte HTTP sin estado; credenciales por petición (`Authorization` Basic o Bearer) más cabecera `X-Neo4j-MCP-URI`; no se deben fijar `NEO4J_MCP_URI`, usuario ni contraseña en ese modo.
- Bearer solo con EE o Aura con SSO; Community no lo admite. Los tokens duran de 15 a 60 minutos aproximadamente.
- `tools/list` siempre exige autenticación; el ping sin autenticar está desactivado por defecto.
- TLS desactivado por defecto (`NEO4J_MCP_HTTP_TLS_ENABLED=false`), escucha en `127.0.0.1`, CORS vacío, telemetría `true` por defecto.
- La doc solo recomienda "un usuario restringido" y revisar las consultas generadas; no habla de impersonación.
- Política sugerida (sin fuente, deducida): un rol por agente, solo lectura, labels acotados, sin procedimientos fuera de una lista, y los agentes que escriben pasan por herramientas propias con plantillas parametrizadas.

## 9. Ya en el blog

Solo encabezados leídos.
- `dama-dmbok-data-governance.md`: What is DAMA?, The DAMA Wheel, Metadata Schema Design, Document Lifecycle Governance, Data Stewardship in Practice, From Governance to Code, Access Control at Retrieval Time, DAMA 3.0. Cubre el marco; el curso no debe repetirlo, solo aterrizarlo en roles y privilegios de Neo4j.
- `enterprise-graph-mcp-architecture-gcp.md`: Transversality Problem, Choosing the Graph Store Before You Commit, Building the Transversal MCP Server on Cloud Run, Failure Modes and Gotchas. Arquitectura de MCP sobre Spanner Graph; enlazar para la parte de servidor.
- `knowledge-catalog-vs-ontologies.md`: Two Different Questions, The Honest Hybrid, Anti-Patterns, A Practical Takeaway for Regulated Domains. Enlazar para catálogo contra grafo.
- `bank-grade-agent-security-iam-gateways.md` (presente): Enterprise IAM Foundations for Agents, Agent Identity on Google Cloud, MCP in the Enterprise, Zero Trust for Agents, Audit, Compliance, and Governance, Gotchas. Cubre identidad de agentes y gateways; aquí solo falta la capa de la base (RBAC de Neo4j).

## 10. Huecos

- **Certificaciones, alcance.** El Trust Center lista ISO/IEC 27001:2022, SOC 2 Type 2, SOC 3, CSA STAR Level 1, GDPR, CCPA, HIPAA, ISO 9001:2015, ISO/IEC 20243:2024, ISO/IEC 27017:2015, ISO/IEC 27018:2019, NIST AI RMF y TX-RAMP. No lista PCI DSS (la página no lo menciona). No indica a qué producto aplica cada una (Aura contra self managed) ni por tier. Pedir el informe SOC 2 y los whitepapers de VDC por el NDA.
- **Neo4j Community y RBAC.** No lo verifiqué en una página. La columna de edición de la tabla de roles no se leyó.
- **ABAC y PBAC: estado.** Las páginas no dicen si son GA o preview, y no se leyó nota de versión que lo aclare.
- **Aura y graph types.** La página de graph types no menciona Aura; falta confirmar si están en BC y VDC, y en qué versión de instancia.
- **Aura, custom roles.** La página de roles dice que se pueden crear roles con Cypher en BC y VDC; no verifiqué el RBAC por base en instancias de bases múltiples ni si ABAC está activo por defecto en Aura. El SSO de Aura sí menciona atributos ABAC de identidad (email, groups, etc.).
- **Retención de logs en Aura.** No especificada, ni el formato de campos ni descarga desde consola.
- **Cuentas de servicio en Aura.** La doc de roles menciona service accounts una vez (METRICS_READER). Cómo dar identidad no humana al plano de datos (usuario de base con rol, contra SSO con client credentials) no quedó documentado; el SSO de instancia exige IdP público y Authorization Code Flow, lo que complica identidades máquina.
- **IMPERSONATE.** Solo resumen de búsqueda, con la forma `GRANT IMPERSONATE (*) ON DBMS TO rol` y por usuario; no pude abrir la página del OM.
- **Cifras de rendimiento de RBAC fino.** La doc da dirección (más reglas, más coste) pero ningún número.
- **Servidor MCP.** `NEO4J_MCP_HTTP_ALLOWED_URIS` no apareció en las páginas leídas (la nota F lo cita como obligatorio desde v2.0.0). El estado GA del v2 no se indica. Si la impersonación se aplica con el bearer, la doc no lo afirma: depende de la configuración SSO.
- **Casos de seguridad de text2cypher.** CVE-2026-55615, CVE-2024-8309 y la corrección de neo4j-graphrag 1.16.0 proceden de resultados de búsqueda de terceros (NVD, GitLab advisories, Aikido, OSV), no de páginas leídas completas. No hallé guía oficial de Neo4j sobre text2cypher y seguridad.
- **Inyección de Cypher.** La mitigación estándar (parámetros en lugar de concatenar) es conocimiento general y no la verifiqué en una página del manual en esta ronda.
- **Lineage y catálogos.** Sin conector oficial Neo4j con Dataplex o Collibra; sin fuente sobre cómo emparejar entidades OpenLineage con entradas del catálogo.
- **GDPR en grafos.** Sin guía oficial vigente; el patrón de PII separada es diseño propio.
- **Versiones de herramientas de migración.** El README de neo4j-migrations muestra 4.3.1 y 2.10.1 en otro punto; confirmar en GitHub o Maven. Formatos y rollback de Liquibase para Neo4j sin verificar.
- **Multi tenancy en self managed.** Sin cifras oficiales actuales de rendimiento por número de bases.
