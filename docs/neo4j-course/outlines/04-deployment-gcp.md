# Post 4: Deploying Neo4j on GCP

- **Slug**: `neo4j-deployment-on-gcp`
- **Archivo**: `front/public/blog/posts/field-notes/neo4j-deployment-on-gcp.md`
- **Fecha**: 2029-04-26
- **Título**: "Deploying Neo4j on GCP: Aura, GKE, and the Choices in Between"
- **Tags**: `["Neo4j", "GCP", "Kubernetes", "Infrastructure", "Cloud Computing", "Data Architecture", "Graph Databases", "Enterprise Architecture", "Banking", "Best Practices"]`
- **Notas**: C (ideas 1 a 5, 7, 9; secciones 4, 5, 6), D (7: planos de Aura), G (3, 7).
- **Lugar en la serie**: cuarto; abre la parte "empresa". Enlaza posts 1 a 3.
- **Verificación**: casi nada de este post corre en Community local (clúster, enrutamiento, respaldo
  en línea, Helm). Lo que sí se puede mostrar en local: `SHOW SERVERS`, `SHOW DATABASES`,
  `dbms.components()`, la configuración de memoria en `neo4j.conf`, el apagado de
  `dbms.usage_report.enabled`. El resto sale de la documentación y se marca como Enterprise o Aura.

## Lo que el lector podrá decidir

1. Aura (qué plan) o autogestionado en GKE, para un banco con red privada y llaves propias.
2. Cuántos servidores, qué topología por base y cómo llegan los clientes.
3. Qué versión correr y cómo respaldar y recuperar.

## Ideas

1. **Aura is a product, not hosted Neo4j.** Lo que ganas (respaldos gestionados, SLA,
   mantenimiento) y lo que no puedes operar (sin `neo4j-admin backup`, sin bases compuestas, sin
   CCDR, sin Infinigraph, sin control de memoria). Tabla de planes con lo verificado en la nota G:
   Professional (una zona), Business Critical (multi zona, SLA 99,95%, reenvío de logs), VDC (red
   privada con PSC en GCP, CMK, infraestructura dedicada, venta por contacto). En GCP, PSC y CMK solo
   están documentados para VDC; el endpoint privado de Business Critical es preview y solo en AWS.
   Precios públicos por GB de RAM por hora como orden de magnitud, sin prometer cifras.
2. **Self managed on GKE.** Helm charts oficiales (un release por servidor), `pd-ssd` con
   `Retain`, tres zonas, mounts del chart. Community es instancia única (GPLv3): producción es
   Enterprise. Dibujo: clúster en GKE en tres zonas con respaldo a `gs://` y CCDR a otra región.
3. **Servers are not databases.** El clúster separa servidores de bases; cada base tiene su
   topología; un escritor por base (Raft); primarios para tolerancia, secundarios para leer; tres
   primarios es lo normal; máximo 11 primarios y 20 secundarios por base. Dibujo: tres servidores
   con copias de dos bases (P, P, P y P, S, S).
4. **Routing belongs to the driver.** Solo `neo4j://` enruta; tabla de enrutamiento; direcciones
   anunciadas que el cliente debe alcanzar; bookmarks para leer lo que escribiste. Un balanceador
   genérico delante rompe el enrutamiento. Dibujo: driver con tabla de rutas frente a `bolt://`.
5. **Where Neo4j sits in a hub and spoke.** Con Aura VDC: endpoint PSC en la VPC de los clientes,
   response policy de Cloud DNS, Cloud Run con Direct VPC egress. Autogestionado: spoke de datos sin
   salida a internet. Apigee va delante de la API que usa el grafo (o del servidor MCP), no delante
   de Bolt. Decir que la topología es diseño propio sobre docs de GCP y de Neo4j, no una guía de
   Neo4j. Co-ubicar con BigQuery en la misma región. Dibujo: `architecture-beta` del hub and spoke
   con Aura.
6. **Backups, DR, and the absence of downgrade.** Autogestionado: full más diferenciales a `gs://`
   (pide disco temporal del tamaño de la base), desde un secundario; CCDR (GA 2026.08) para DR entre
   regiones. Aura BC y VDC: respaldos gestionados con restauración a punto en el tiempo. No hay
   downgrade: el rollback es restaurar.
7. **Versions: monthly or LTS.** Calendario mensual (cada release solo recibe hotfix hasta el
   siguiente) frente a 5.26 LTS (hasta junio de 2028); hay un "2026.LTS" mencionado sin número ni
   fecha. Vigilar notas: 2026.08.0 dice "please do not use". En un banco: LTS salvo que necesites
   algo de 2026.x (Infinigraph, CCDR, graph types).
8. **Small defaults a bank changes on day one.** Reporte de uso apagado
   (`dbms.usage_report.enabled=false`), descubrimiento de Fleet revisado, TLS en Bolt, memoria
   fijada (heap inicial igual al máximo), store format block. Mostrar el fragmento de
   `neo4j.conf` (lo del reporte de uso está probado en el servidor local).

## Diagramas (cinco a siete)

1. The map.
2. Árbol Aura o autogestionado (flowchart con decisiones).
3. Clúster: servidores y bases.
4. Enrutamiento del driver.
5. Hub and spoke con Aura VDC (`architecture-beta`).
6. GKE en tres zonas con respaldo y CCDR (`architecture-beta` o block).

## Traps

Balanceador delante de `neo4j://`; más primarios para escribir más; CMK "después" (se elige al
crear); respaldo a `gs://` sin disco temporal; respaldo desde el escritor; actualizar sin plan de
vuelta; versión mensual sin leer notas; discos lentos en GKE; memoria del pod que no cubre lo que
vive fuera del heap (índices vectoriales y Lucene).

## Decisions

Dónde corre; plan de Aura; DR (CCDR o restaurar desde bucket); versión; Community o Enterprise.

## Ya en el blog

`enterprise-graph-mcp-architecture-gcp`, `production-graph-stack-agents-mcp-ontologies`,
`choosing-a-graph-engine-2026`.
