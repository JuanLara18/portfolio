# Kestrel Bank, el caso conductor

Banco ficticio que recorre los diez posts. Todo el Cypher que aparezca en un post se prueba aquí
antes de publicarse. Datos sintéticos, deterministas (semilla 42), solo biblioteca estándar.

## Entorno local

Neo4j Community 2026.10.2 con GDS 2026.10.2 y JDK 21 (Temurin 21.0.13), portables, en
`C:\Users\LaraJ\envs\neo4j\` (fuera del Drive y de OneDrive; nada instalado en el sistema).
Escucha solo en `localhost`; el reporte de uso a Neo4j está apagado en `conf/neo4j.conf`.

```bash
~/envs/neo4j/start.sh                      # servidor en primer plano (o en segundo plano)
~/envs/neo4j/cs.sh -q 'MATCH (n) RETURN count(n);' --format plain
~/envs/neo4j/cs.sh -f archivo.cypher       # correr un archivo
./verify.sh                                # reconstruye todo y corre las comprobaciones (~50 s)
```

`cs.sh` necesita que `-q` o `-f` vaya primero. Neo4j 2026.x admite Java 21 o 25; el JDK 24 del
sistema no sirve, por eso el wrapper fija el 21.

## Archivos

| Archivo | Qué hace |
|---|---|
| `generate.py` | escribe los CSV en la carpeta `import/` del servidor |
| `00-reset.cypher` | borra los datos por lotes (Community no tiene `CREATE OR REPLACE DATABASE`) |
| `01-schema.cypher` | restricciones de unicidad, índices range, text, full-text (con plegado de tildes) y vectorial |
| `02-load.cypher` | carga re-ejecutable: `MERGE` por llave, lotes `CALL () {} IN TRANSACTIONS`, `ON ERROR` y `REPORT STATUS`, etiquetas dinámicas, procedencia por corrida |
| `03-checks.cypher` | diez comprobaciones: cada patrón sembrado se encuentra |
| `04-gds.cypher` | estimar, proyección Cypher, WCC, limpiar |
| `verify.sh` | todo lo anterior en orden (77.002 nodos y 144.251 relaciones) |

## Modelo

```
(:Customer:Person|:Company {customerId, name, segment, riskRating, pep, country, createdAt})
  -[:HOLDS]->(:Account {accountId, openedAt, status, currency})-[:OF_PRODUCT]->(:Product)
  -[:MANAGED_BY]->(:Employee)-[:WORKS_AT]->(:Branch)      (:Employee)-[:REPORTS_TO]->(:Employee)
  -[:OWNS {share}]->(:Company)
  -[:HAS_PHONE|HAS_EMAIL|HAS_ADDRESS]->(:Phone|:Email|:Address {value})     PII aparte
  -[:USES {firstSeen}]->(:Device)
  -[:HAS_RISK_STATE]->(:RiskState {rating, validFrom, validTo})   y  -[:CURRENT_RISK]->
(:Account)-[:SENT]->(:Transfer {txId, amount, currency, at, channel})-[:TO]->(:Account)
(:Chunk {chunkId, seq, text, embedding})-[:PART_OF]->(:Document)   -[:NEXT_CHUNK]->   -[:MENTIONS]->(:Product)
(:LoadRun {runId, startedAt, finishedAt})   cada nodo cargado lleva loadRunId
```

Decisiones de modelo que los posts explican: la transferencia es nodo intermedio (tiene identidad,
tiempo y casos asociados); el canal y el país son propiedades, no nodos (baja cardinalidad, serían
supernodos); los datos de contacto son nodos (lo compartido se vuelve visible y la PII queda aparte).

## Lo sembrado y lo que debe salir

| Patrón | Para qué post | Resultado esperado |
|---|---|---|
| Anillo de fraude: 6 clientes, 2 dispositivos, 1 dirección, ciclo de transferencias | 1, 3, 7 | dispositivos `DEV00000001` y `DEV00000002` con 3 clientes cada uno; ciclo de 6 saltos desde `A003621` a `A003626`; WCC: un grupo de 6 |
| Cadena de beneficiario final de una PEP | 1, 5, 7 | 2 empresas, participación efectiva 0,42, 5 transferencias de 480 millones |
| Nodo denso: cuenta de tesorería que paga nóminas | 2, 6 | `A900000` con 33.000 envíos (el siguiente tiene 19) |
| 15 registros duplicados con nombre sin tildes, mismo teléfono y correo | 3, 7 | 15 pares; WCC: 15 grupos de 2 |
| Historia de riesgo versionada | 2 | 240 estados; 69 clientes con estado vigente al 2025-06-30 |
| Grafo léxico con vectores de juguete (16 dimensiones) | 8, 9 | `SEARCH` devuelve `D01-1`, `D03-2`, `D03-3`; D01 menciona 3 productos |

Los vectores son un hash de palabras, no un modelo semántico: sirven para probar índices y la
cláusula `SEARCH`, no para juzgar calidad de recuperación.

## Lo que Community no cubre

Solo Enterprise (o Aura): restricciones de existencia, tipo y llave; graph types; RBAC fino, ABAC y
PBAC; clúster y enrutamiento; CDC; respaldo en línea; bases compuestas. Para los posts 2, 3, 4 y 5
ese Cypher se escribe contra la documentación y se marca como no ejecutado aquí, salvo que se
monte Enterprise en evaluación (pide aceptar su licencia).

## Trampas encontradas al montar el caso

- El analizador full-text por defecto no pliega tildes: `Maria~` no encuentra `María`. Usar
  `standard-folding` (o `spanish`) al crear el índice.
- `MATCH` de un patrón con `{n}` repetido devuelve una fila por camino: el ciclo del anillo sale
  varias veces sin `DISTINCT`.
- `loadRunId` solo queda en las entidades: `Device`, `Phone`, `Email`, `Address` y `RiskState` no
  lo llevan. Se deja así a propósito: el post 3 lo usa como hallazgo de la consulta de auditoría.
- `DISJOINT BY AUTO` (Cypher 25) infiere la llave en una carga simple de `Device`, pero en la de
  transferencias no infiere nada y no avisa: hay que leer el plan o declarar las llaves.
- Hay 422 pares de clientes con el mismo nombre y ninguno comparte teléfono ni correo: resolver por
  nombre fusionaría personas distintas.
- El servidor manda datos de uso a Neo4j y difunde descubrimiento de Fleet en la red local por
  defecto. En un banco se apaga el primero (`dbms.usage_report.enabled=false`) y se revisa el
  segundo.
