# Frente C. Arquitectura, despliegue, operación y escala

Fecha de la investigación: 2026-11-28. Última versión vista: 2026.10.2 (6 nov 2026). Abreviaturas: OM = Operations Manual, VDC = Virtual Dedicated Cloud, BC = Business Critical.

## 1. Fuentes revisadas

| URL | Qué es | Versión o fecha |
|---|---|---|
| https://neo4j.com/pricing/ | Tabla de tiers de Aura (precio, tamaño, SLA, backups) | consultada 2026-11-28 |
| https://neo4j.com/blog/graph-database/neo4j-google-cloud-marketplace-listings/ | Listados en Google Cloud Marketplace | 17 abr 2026 |
| https://neo4j.com/docs/aura/security/secure-connections/ | Private endpoints de Aura en GCP (PSC) | vigente |
| https://neo4j.com/docs/aura/security/customer-managed-keys/ | CMK en Aura | vigente |
| https://neo4j.com/blog/developer/build-a-private-network-path-to-aura/ | Pasos PSC + Cloud DNS con Terraform | vigente |
| https://neo4j.com/docs/operations-manual/current/clustering/introduction/ | Clustering: servers, primaries, secondaries, Raft | 2026.10 |
| https://neo4j.com/docs/operations-manual/current/clustering/setup/routing/ | Routing cliente y servidor | 2026.10 |
| https://neo4j.com/docs/operations-manual/current/clustering/disaster-recovery/ | Recuperación ante desastre | 2026.10 |
| https://neo4j.com/docs/operations-manual/current/clustering/replicating-databases-across-clusters/ | Cross-cluster database replication (CCDR) | 2026.08 |
| https://neo4j.com/docs/operations-manual/current/database-administration/composite-databases/ | Composite databases | 2026.10 |
| https://neo4j.com/docs/operations-manual/current/backup-restore/online-backup/ | Backup online | 2026.10 |
| https://neo4j.com/docs/operations-manual/current/performance/memory-configuration/ | Memoria | 2026.10 |
| https://neo4j.com/docs/operations-manual/current/database-internals/store-formats/ | Store formats (la copia vista es de la rama 5.x) | 5.26 / 2026.x |
| https://neo4j.com/docs/operations-manual/current/kubernetes/ y `/persistent-volumes/` y `/quickstart-cluster/` | Helm charts, volúmenes, cluster de 3 servers | 2026.10 |
| https://neo4j.com/docs/operations-manual/current/scalability/sharded-property-databases/overview/ | Infinigraph (property sharding) | desde 2025.12 |
| https://neo4j.com/release-notes/database/neo4j-2025-12/ y `neo4j-2026-10-0/` | Release notes | 16 ene 2026 y 20 oct 2026 |
| https://neo4j.com/blog/graph-database/property-sharding-infinigraph/ | Blog de diseño de property sharding (escrito en Early Access) | sep 2025 |
| https://www.theregister.com/2025/09/11/neo4j_property_sharding_to_address_scalability_challenge/ | Crítica de analista | 11 sep 2025 |
| https://neo4j.com/docs/cypher-manual/current/planning-and-tuning/runtimes/concepts/ | Runtimes slotted, pipelined, parallel | 2026.10 |
| https://neo4j.com/docs/cypher-manual/current/planning-and-tuning/query-tuning/using/ | Hints USING | 2026.10 |
| https://neo4j.com/docs/data-ingestion-guide/best-practices/optimized-cypher/ (vista solo en resultados de búsqueda) | Eager en ingesta | vigente |
| https://support.neo4j.com/s/article/115013134648-Neo4j-Supported-Versions/ | Versiones soportadas y fechas | 2026.10.2 |
| https://neo4j.com/docs/upgrade-migration-guide/current/ | Rutas de upgrade, LTS | 2026.10 |
| https://graphacademy.neo4j.com/courses/ | Catálogo GraphAcademy (solo títulos) | 2026-11-28 |
| https://cloud.google.com/blog/products/data-analytics/bigquery-graph-connecting-data-and-ai-at-scale/ | BigQuery Graph GA | 1 sep 2026 |

## 2. Ideas esenciales

1. **Desde 2025.01 la versión es calendario: 2025.x y 2026.x.** Los releases mensuales solo reciben hotfix hasta que sale el siguiente. LTS es la excepción: 5.26 LTS (6 dic 2024) tiene hotfixes hasta el 6 jun 2028 y 4.4 LTS terminó el 30 nov 2025 (https://support.neo4j.com/s/article/115013134648-Neo4j-Supported-Versions/). Las notas 2026.10.0 hablan de "el próximo LTS" sin darle fecha, así que a hoy 5.26 es el único LTS vigente (https://neo4j.com/release-notes/database/neo4j-2026-10-0/). Regla de producción: o LTS, o seguir el ritmo mensual con pipeline de pruebas.

2. **Cluster = servers desacoplados de databases.** Un server no tiene rol fijo; cada database tiene su propia topología. Un primary participa en las escrituras (Raft, un writer elegido, replicación síncrona entre primaries); un secondary recibe transaction logs de forma asíncrona y solo sirve lecturas. Tres primaries toleran una falla, cinco toleran dos; máximo 11 primaries y 20 secondaries por database (https://neo4j.com/docs/operations-manual/current/clustering/introduction/). Se escala lectura con secondaries, no escritura: hay un solo writer por database.

3. **El routing es una decisión del driver, no del balanceador.** Solo `neo4j://` enruta (client-side con routing table, o server-side si `dbms.routing.enabled=true`); `bolt://` va directo al host dado. Los bookmarks dan causal consistency (leer lo que escribiste) (https://neo4j.com/docs/operations-manual/current/clustering/setup/routing/). Consecuencia en GCP: un Internal Load Balancer delante de un cluster solo sirve para `bolt://` o para descubrimiento; para el resto hay que anunciar direcciones alcanzables por cada member.

4. **Multi database y composite databases resuelven aislamiento y federación, no escala de un grafo.** Una composite database no guarda datos: agrupa aliases locales o remotos hacia constituents y permite una consulta sobre varios grafos. Las relaciones no cruzan grafos (se usa un proxy node con un id), una transacción lee de varios y escribe en uno solo, y no hay gestión de índices ni privilegios sobre la composite (https://neo4j.com/docs/operations-manual/current/database-administration/composite-databases/). Es Enterprise y no existe en Aura.

5. **Backup: full más diferenciales, hacia `gs://`.** `neo4j-admin database backup` (Enterprise, no Aura) tiene `--type=FULL|DIFF|AUTO`; con `--prefer-diff-as-parent` (2025.04) la cadena de diferenciales permite restaurar a cualquier punto en el tiempo. Acepta `gs://` con service account, pero exige espacio temporal local del tamaño de la base. Desde 2026.02 el primer diferencial puede solaparse con el full, así que full (RTO) y diferenciales (RPO) se programan por separado (https://neo4j.com/docs/operations-manual/current/backup-restore/online-backup/). En un cluster se hace backup desde un secondary.

6. **Memoria: tres cubos y el resto es del sistema operativo.** Heap (`initial_size` igual a `max_size`), page cache (`server.memory.pagecache.size`) y memoria de transacciones (`dbms.memory.transaction.total.max`, `db.memory.transaction.total.max`, `db.memory.transaction.max`; al pasarse, la transacción muere y el servidor no) (https://neo4j.com/docs/operations-manual/current/performance/memory-configuration/). Regla del manual: page cache = (datos más índices nativos) x 1,2 como punto de partida; `neo4j-admin server memory-recommendation` da la distribución inicial. Los vector indexes viven en memoria del SO, fuera del page cache: dejar hueco.

7. **Block format es el formato por defecto para bases nuevas y el que hay que usar.** Guarda propiedades junto a nodos y relaciones y evita saltos de puntero. Límites: nodos 2^48, relaciones y propiedades sin tope práctico. `standard` y `high_limit` están deprecated desde 5.23, y el próximo LTS será el último que abra `high_limit` (https://neo4j.com/docs/operations-manual/current/database-internals/store-formats/ y notas 2026.10.0). Migrar es offline y reescribe todo.

8. **Infinigraph (property sharding) escala propiedades, no topología.** El grafo (nodos y relaciones sin propiedades) vive entero en un único graph shard (un Raft group normal); las propiedades se reparten por hash en N property shards con réplicas. Las travesías corren en el graph shard y las propiedades se buscan en lote al final (https://neo4j.com/docs/operations-manual/current/scalability/sharded-property-databases/overview/ y https://neo4j.com/blog/graph-database/property-sharding-infinigraph/). Ayuda cuando las propiedades son anchas o hay vector indexes pesados; no reparte la estructura.

9. **Aura es un producto, no "Neo4j hospedado": cambia qué puedes operar.** En Aura no hay backup con `neo4j-admin`, ni composite databases, ni CCDR, ni Infinigraph, ni control de memoria. A cambio: backups gestionados, SLA y mantenimiento. Elegir Aura o self managed es elegir el conjunto de herramientas de operación.

10. **Tuning: PROFILE, cardinalidad, Eager.** `PROFILE` ejecuta y muestra filas estimadas contra reales, db hits y memoria; `EXPLAIN` no ejecuta. Señales de alarma: `CartesianProduct` ("ought to be avoided if possible", Cypher Manual), `Eager` en cargas de escritura (materializa todo en memoria antes de continuar) y estimaciones de filas muy lejos de las reales. Los hints `USING INDEX|SCAN|JOIN ON` son para expertos y siempre se verifican con PROFILE (https://neo4j.com/docs/cypher-manual/current/planning-and-tuning/query-tuning/using/).

## 3. Lo nuevo y lo anunciado

| Cosa | Estado | Versión y fecha | Fuente |
|---|---|---|---|
| Property sharding / Infinigraph | GA, "left preview and is now ready for production usage". Requiere suscripción Infinigraph, no incluida en Enterprise estándar. No disponible en Aura | 2025.12 (16 ene 2026). Anunciado 4 sep 2025 | notas 2025.12; overview del OM; https://neo4j.com/press-releases/neo4j-launches-infinigraph/ |
| Infinigraph: endurecimiento posterior | 2026.01.3 pone la base en solo lectura si las réplicas de shard se atrasan (evita corrupción); 2026.07.0 agrega privilegio READ por propiedades (PBAC) para Infinigraph; 2026.10.0 arregla degradación de escritura con secondary graph shard | 2026.01.3, 2026.07.0, 2026.10.0 | resultados de búsqueda de release notes (títulos y snippets; no leí cada página) |
| Cross-cluster database replication (CCDR) | GA, "officially released" | 2026.08 | https://neo4j.com/docs/operations-manual/current/clustering/replicating-databases-across-clusters/ |
| Composite databases | GA, Enterprise, no Aura | vigente | OM composite databases |
| Runtime parallel | GA, Enterprise, solo lectura | vigente | Cypher Manual runtimes |
| Backup: `--remote-address-resolution` 2025.09, `--parallel-download` 2025.11, diferencial solapado 2026.02, `--skip-empty-diffs` 2026.08, split archive 2026.09 | GA | indicadas | OM online backup |
| Cypher 25: `CALL { } IN CONCURRENT TRANSACTIONS ... DISJOINT BY`, PROFILE reporta concurrencia lograda | GA | 2026.10.0 | notas 2026.10.0 |
| 2026.08.0 | Neo4j dice no usarla (resultado de búsqueda sobre su página) | 10 sep 2026 | https://neo4j.com/release-notes/database/neo4j-2026-08/ (no confirmé el texto exacto) |
| Próximo LTS | Anunciado sin fecha en las notas; fin de `high_limit` y cambios de defaults (log JSON, contraseña mínima de 16) llegan con él | por confirmar | notas 2026.10.0 |
| Legacy Browser | Se elimina en 2026.11.0 | por confirmar | resumen de búsqueda sobre notas 2026.10.0 |

Aura Graph Analytics (sesiones serverless efímeras, aisladas de la base, cobradas mientras están activas) es la vía para GDS en Aura; la fuente es documentación y blog de Neo4j (https://neo4j.com/docs/graph-data-science/current/aura-graph-analytics/). Pertenece al frente E.

## 4. Decisiones y trade-offs

| Decisión | Opciones | Cuándo cada una |
|---|---|---|
| Dónde corre | Aura Professional / BC / VDC; Enterprise self managed en GKE; VM con Terraform del Marketplace | Aura si no quieres operar y no necesitas CCDR, composite ni Infinigraph. Self managed si necesitas control de red, memoria, backups propios o esas funciones. Banco con requisitos de CMK y red privada: VDC o self managed |
| Tier de Aura | Professional (un solo AZ, $0,09 por GB por hora, hasta 128 GB RAM); BC (multi zona, SLA 99,95%, $0,20 por GB por hora, backup horario con point in time); VDC (multi zona, 99,95%, infraestructura dedicada, venta por contacto) | Professional para dev y pruebas. BC para producción con SLA. VDC si exiges private endpoints, CMK y aislamiento (https://neo4j.com/pricing/) |
| Escalar lectura | Más secondaries; réplicas CCDR en otra región; analytics cluster con un primary y N secondaries (quickstart de Helm) | Secondaries dentro de la región; CCDR para lecturas cerca del usuario y DR |
| Escalar escritura | Subir hardware del writer; sharding por composite database (lógico, a mano); Infinigraph | Casi siempre hardware. Composite si el modelo se parte por dominio. Infinigraph solo si las propiedades son el cuello |
| DR entre regiones | CCDR (2026.08) con red directa o con backup pulling vía object storage; restaurar backup de `gs://` en cluster nuevo | CCDR si el RTO debe ser bajo; backup a bucket multirregional si basta con horas |
| Store format | block (defecto nuevo), aligned (defecto en Community), high_limit (deprecated) | block salvo razón fuerte; migrar high_limit antes del próximo LTS |
| Runtime | pipelined (defecto Enterprise y Aura), slotted (defecto Community), parallel | parallel solo para lecturas analíticas largas (regla del manual: más de unos 500 ms); no para OLTP concurrente |
| Versión | 5.26 LTS; calendario mensual; esperar próximo LTS | 5.26 para quien no puede seguir el ritmo; mensual con pruebas si se quiere 2026.x (Infinigraph, CCDR) |
| Community o Enterprise | ver trampas | Community (GPLv3) es instancia única para aprender; producción es Enterprise (cluster, backup online, RBAC, LDAP). Infinigraph es una edición Enterprise aparte con suscripción propia (https://neo4j.com/docs/operations-manual/current/introduction/) |

## 5. Trampas

- **Poner un load balancer HTTP/TCP genérico delante de un cluster y usar `neo4j://`.** El driver recibe direcciones anunciadas de cada server; si no son alcanzables desde el cliente, falla. Alternativa: anunciar direcciones accesibles por member (Helm lo expone con servicios por server) o usar `bolt://` hacia un server concreto y renunciar a routing.
- **Creer que más primaries escalan escritura.** Más primaries suben tolerancia a fallos y latencia de commit (replicación síncrona), no throughput. Tres es lo normal.
- **Composite database como sharding transparente.** No hay relaciones entre grafos ni escritura en varios, y la composite no administra índices. Alternativa: modelar por dominio o usar Infinigraph si el problema son propiedades.
- **Infinigraph como solución a grafos de estructura enorme.** El graph shard es uno solo; hay un único Raft group para la estructura. El tope práctico lo da una máquina para la estructura. Además: número de shards fijo al crear, sin rebalanceo en la primera versión según el blog de diseño (escrito en Early Access, verificar si cambió), requiere suscripción, y no es compatible como upstream de CCDR ni en composite (OM de CCDR).
- **Los números de Infinigraph.** El "100TB y más" es afirmación del comunicado; no encontré benchmark publicado ni cifras en el blog de diseño ni en The Register.
- **Backup a `gs://` sin disco temporal.** Pide espacio local al menos del tamaño de la base (`--temp-path`).
- **Backup desde el writer.** Mejor desde secondaries; `--remote-address-resolution` (2025.09) lo elige solo.
- **Ignorar la memoria fuera del heap.** Vector indexes y Lucene viven fuera del page cache; con contenedores en GKE, el límite de memoria del pod debe cubrir heap, page cache y ese hueco, o el kernel mata el pod.
- **Persistent disks lentos.** El manual de Helm exige SSD y notar que en algunas nubes los IOPS crecen con el tamaño del volumen; usar `pd-ssd` con StorageClass dedicada y `Retain` (https://neo4j.com/docs/operations-manual/current/kubernetes/persistent-volumes/). Los tipos `gcePersistentDisk` en árbol ya no se soportan: CSI.
- **Parallel runtime como acelerador general.** Solo lectura, puede ser más lento en consultas cortas, y baja el throughput bajo concurrencia.
- **Perseguir el Eager por reflejo.** Importa cuando hay presión de memoria, sobre todo en cargas con MERGE de relación entre dos nodos recién creados; arreglo oficial: hacer MATCH de los extremos y luego MERGE de la relación (guía de ingesta, snippet de búsqueda).
- **Actualizar sin plan de vuelta.** No hay downgrade; el rollback es restaurar el backup. Clusters admiten rolling upgrade; standalone requiere downtime; hay que pasar por cada LTS intermedio (guía de upgrade).
- **Elegir una versión mensual sin vigilar notas.** 2026.08.0 tiene advertencia de no usar; 2025.11 introdujo un bug con labels y tipos dinámicos en índices compuestos, arreglado en 2026.01.4 (notas 2025.12).
- **Creer que CMK se agrega después.** En Aura la clave se elige al crear la instancia; cambiarla exige clonar. Debe estar en la misma región (https://neo4j.com/docs/aura/security/customer-managed-keys/).

## 6. En GCP

**Aura.** Está en Google Cloud Marketplace: Professional y BC en el listado público con facturación pay as you go por el mecanismo de Google; VDC solo con ofertas privadas y compromiso anual. Los listados self managed (Community pay as you go, Enterprise con licencia propia) traen una UI sobre un módulo Terraform público (https://neo4j.com/blog/graph-database/neo4j-google-cloud-marketplace-listings/). La lista de regiones de Aura en GCP no la pude verificar. La página de precios dice más de 60 regiones entre las tres nubes.

**Red privada.** Private endpoints en GCP con Private Service Connect están documentados para VDC (y AuraDS Enterprise). Requisitos: la instancia y la VPC en la misma región, una conexión por región, un service attachment y un FQDN que se leen en la consola de Aura (Project, Settings, Private Endpoints). Pasos: reservar IP interna con propósito `GCE_ENDPOINT`, crear forwarding rule hacia el service attachment, y una Cloud DNS response policy que resuelva el FQDN de Aura a esa IP (https://neo4j.com/blog/developer/build-a-private-network-path-to-aura/). VPC peering no aparece en la documentación revisada. En hub and spoke: el endpoint PSC y la response policy se crean en la VPC donde viven los clientes; los spokes lo alcanzan si la response policy se adjunta a las VPC de los spokes (o vía DNS peering) y el enrutamiento llega a la subred del endpoint. Esa parte es inferencia de arquitectura GCP, no está en las páginas de Neo4j. Con tráfico público desactivado, Query y Bloom se alcanzan por HTTPS 443 o VPN usando la Private URI.

**Co-ubicación con BigQuery.** Poner la instancia en la misma región que el dataset evita egress y reduce latencia en cargas masivas. El requisito de misma región ya es duro para PSC y CMK. Cloud Run y GKE en esa región consumen por el endpoint PSC; Cloud Run necesita acceso a la VPC (Direct VPC egress o conector) para llegar a la IP del endpoint.

**CMK.** Aura exige llave simétrica de Cloud KMS en la misma región; tras añadirla, Aura muestra tres service accounts a las que hay que dar los roles Cloud KMS CryptoKey Encrypter/Decrypter y Viewer. Soportado en VDC (según la página, junto con AuraDS Enterprise). La disponibilidad de la llave depende de ti.

**Self managed en GKE.** Los Helm charts oficiales (`neo4j/neo4j`, un release por server, un `values.yaml` por member para un cluster de tres) son la vía recomendada y reemplazan a los charts de Labs (https://neo4j.com/docs/operations-manual/current/kubernetes/). Los quickstarts cubren standalone, cluster y analytics cluster en GKE, EKS y AKS. Volúmenes: PVC dinámico con `pd.csi.storage.gke.io` y `pd-ssd`, política `Retain`. Mounts del chart: backups, data, import, licenses, logs, metrics. Ubicación en hub and spoke: un spoke dedicado a datos (subred privada, sin salida a internet), con ILB o acceso por servicio interno hacia las apps; los Cloud Run y GKE de otros spokes entran por Private Service Connect "publicado" desde el spoke de datos, o por VPC peering si el diseño ya lo usa. Apigee queda delante de la API que usa Neo4j, no delante de Bolt. Esto último es diseño propio a validar, no cita.

**Backup y DR.** Backup directo a `gs://` con service account; bucket multirregional o replicado a otra región más CCDR (2026.08) a un segundo cluster en otra región. En Aura BC hay backup diario con 30 días y restauración horaria al punto en el tiempo; VDC backup horario con 60 días (https://neo4j.com/pricing/).

**Drivers de costo.** En Aura, GB de RAM por hora ($0,09 Professional, $0,20 BC según precios públicos); el almacenamiento y el tamaño están atados al tamaño de instancia. En self managed: nodos GKE con RAM suficiente para page cache, discos SSD, 3 servers mínimos para escritura tolerante, secondaries para lectura, egress entre regiones por CCDR y backups, y la licencia Enterprise por BYOL. Infinigraph suma suscripción propia.

**Alternativas GCP.** BigQuery Graph está GA desde el 1 sep 2026: define property graphs sobre tablas existentes (incluidas Iceberg de otras nubes) y consulta con GQL sin ETL, con seguridad de filas y columnas, y afirma escala de petabytes sin cifras de nodos ni aristas (https://cloud.google.com/blog/products/data-analytics/bigquery-graph-connecting-data-and-ai-at-scale/). Spanner Graph da transaccionalidad distribuida (ver post en el blog). No encontré benchmarks comparables entre Neo4j y ninguno de los dos.

## 7. Dibujos candidatos

1. **Cluster de servers y databases.** Tres servers como cajas; dentro, copias de db1 (P, P, P) y db2 (P, S, S); flecha de escritura al writer y de log shipping a secondaries. Responde la idea 2.
2. **Routing.** Cliente con driver `neo4j://`, routing table, flechas a writer y readers; al lado `bolt://` apuntando a un solo host. Idea 3.
3. **Hub and spoke con Aura.** Spoke de apps (Cloud Run, GKE, Apigee), spoke de datos con endpoint PSC, service attachment de Aura al otro lado, response policy de DNS. Sección 6.
4. **Hub and spoke con cluster en GKE.** Tres pods en tres zonas, StorageClass `pd-ssd` con Retain, backups a `gs://`, CCDR a otra región.
5. **Infinigraph.** Un graph shard (estructura) en el centro y N property shards con réplicas; travesía dentro del graph shard, lote de lectura de propiedades al final. Idea 8.
6. **Los tres cubos de memoria.** RAM del servidor como barra: SO, heap, page cache, transacciones, vector index fuera del page cache.
7. **Escalera de escala.** Un server, cluster con secondaries, composite, Infinigraph, y qué escala en cada peldaño (lectura, propiedades, dominios).
8. **Plan de PROFILE leído.** Un plan pequeño con una flecha en Eager y otra en CartesianProduct.

## 8. Ejemplos y casos

Cypher verificado con la documentación (sintaxis del Cypher Manual):

```cypher
// runtime paralelo, solo lecturas largas
CYPHER runtime = parallel
MATCH (a:Account)-[:SENT]->(t:Tx) RETURN count(t);

// hint de índice, verificar con PROFILE
PROFILE MATCH (p:Pioneer) USING INDEX p:Pioneer(born) WHERE p.born = 1900 RETURN p;
```

```bash
# backup a Google Cloud Storage (OM online backup)
neo4j-admin database backup --to-path=gs://myBucket/myDirectory/ mydatabase
```

Casos y críticas con fuente: Jaguar Land Rover eligió TigerGraph sobre Neo4j en 2021 citando escalabilidad, y la NASA migró de Neo4j a Memgraph citando costo, ambos citados en The Register (https://www.theregister.com/2025/09/11/neo4j_property_sharding_to_address_scalability_challenge/). El analista de Gartner Robin Schumacher dice que la "historical reputation" de Neo4j es de dificultad de escalado y que Infinigraph busca atenderla. No encontré en esta ronda un caso público de producción con Infinigraph (hueco).

Límites reales del store: block admite 2^48 nodos y relaciones sin tope; aligned 2^35 (~34 mil millones) (store formats). Estos son límites de formato, no de lo que rinde en práctica.

GraphAcademy (solo títulos, no abrí cursos): Aura In Production (https://graphacademy.neo4j.com/courses/aura-administration, 120 min), AuraDB Fundamentals, Getting Started with the Aura CLI, Neo4j Administration Workshop (240 min), Neo4j Management, Optimization, and Refactoring Workshop (240 min), Cypher Indexes and Constraints, Running Neo4j in Docker (cluster), Role-Based Access Control in Neo4j. No hay curso de Kubernetes según el listado.

## 9. Ya en el blog

Ruta: `front/public/blog/posts/field-notes/`.

- `graph-engine-internals-index-free-adjacency.md`: Index-Free Adjacency, Inside the Store Files, The Price You Pay, The Other Architectures. Cubre por qué la travesía es barata y el layout del store; enlazar para la idea 7 y el costo de salto.
- `choosing-a-graph-engine-2026.md`: secciones Native LPG servers, Managed cloud graph services, Graph-on-relational, The cost nobody budgets for. Enlazar para el "cuándo no Neo4j".
- `spanner-graph-for-knowledge-and-agents.md`: Spanner Graph, What Spanner Does NOT Solve and Cost Reality. Enlazar para la comparación de escala.
- `enterprise-graph-mcp-architecture-gcp.md`: Choosing the Graph Store Before You Commit, Cost and Scaling, Failure Modes. Enlazar para el patrón de servidor MCP sobre Cloud Run, que aquí ya existe con Spanner.
- `production-graph-stack-agents-mcp-ontologies.md`: capa semántica y MCP; no cubre operación de Neo4j.

No hay post sobre clustering, backup, memoria, Aura ni Infinigraph: ese espacio es el del curso.

## 10. Huecos

- Regiones exactas de Aura en GCP y qué tiers soportan private endpoints: la documentación revisada nombra VDC; la página de precios no deja claro Private Link ni CMK por tier. Confirmar con Neo4j o en la consola.
- Aura y VPC peering: no apareció en la documentación leída.
- Hub and spoke con PSC de Aura (DNS peering, response policy en varios spokes): inferencia, no hay guía de Neo4j.
- Página de planes de Aura en el sitio de docs: dos URLs dieron 404; la comparación de tiers viene de la página de precios.
- Detalles de PSC para el uso de Aura desde Cloud Run (Direct VPC egress): propio de GCP, no probado.
- Infinigraph: tamaño máximo probado, número máximo de shards, rebalanceo actual, soporte de rolling upgrade y de backup detallado (existe `neo4j-admin backup validate` para sharded databases desde 2025.12). Sin benchmarks independientes. El blog de diseño dice Early Access y la documentación dice GA desde 2025.12: prevalece la documentación.
- Precio de la suscripción Infinigraph y de la licencia Enterprise: no publicados.
- Si 2026.10.x o la siguiente versión es el próximo LTS y fecha de fin de soporte de las versiones mensuales: no confirmado.
- Texto exacto de la advertencia contra 2026.08.0 y fecha de 2026.11.0: solo vi snippets de búsqueda.
- Historial real de tamaños de grafos de clientes (miles de millones de nodos): sin fuente verificada en esta ronda.
- Spanner Graph: límites de escala no consultados; BigQuery Graph no publica cuotas en el post de GA.
- Diferencias exactas Community y Enterprise (tabla del manual llegó sin marcas); para Community solo está confirmado: GPLv3, instancia única según el texto, runtime slotted y formato aligned por defecto en 5.x.
- Monitoreo: la página de métricas solo confirma NOM, CSV, JMX y exportadores como Prometheus y Graphite; no verifiqué métricas clave ni endpoint Prometheus.
- Block format: la página consultada es de la rama 5.x; los límites de la tabla de entidades hay que revalidar contra 2026.x.
- Eager: la sección del Cypher Manual no se pudo leer; la explicación viene de la guía de ingesta y de resultados de búsqueda.
