#!/bin/sh
# Lecture seule. Usage : sh bourse.sh <dossier des scripts> <dossiers d'archives extraites...>
S="$1"; shift
node "$S/bourse.mjs" '^(defull|pipi|defull2|defulloffshore|leo|yanis)$' $(for a in "$@"; do find "$a" -name samiria.json; done | sort) /var/lib/samiria/samiria.json
