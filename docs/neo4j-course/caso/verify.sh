#!/usr/bin/env bash
# Rebuilds Kestrel Bank from scratch on the local course server and runs every check.
# Needs the server running (see README.md). NEO4J_COURSE_HOME defaults to ~/envs/neo4j.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
HOME_DIR="${NEO4J_COURSE_HOME:-$HOME/envs/neo4j}"
CS="$HOME_DIR/cs.sh"
IMPORT="$(ls -d "$HOME_DIR"/server/neo4j-*/import)"
win() { cygpath -w "$1" 2>/dev/null || echo "$1"; }

python -I "$HERE/generate.py" "$IMPORT"
"$CS" -f "$(win "$HERE/00-reset.cypher")" > /dev/null
"$CS" -f "$(win "$HERE/01-schema.cypher")" > /dev/null
"$CS" --param "runId => 'run-001'" -f "$(win "$HERE/02-load.cypher")" > /dev/null
"$CS" -f "$(win "$HERE/03-checks.cypher")" --format plain
"$CS" -f "$(win "$HERE/04-gds.cypher")" --format plain
