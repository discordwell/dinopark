#!/bin/bash
# note.sh "<heading>" : appends a dated heading and then standard input to notes.md
{ printf '\n## %s %s\n\n' "$(date -u +%FT%H:%MZ)" "$1"; cat; } >> ~/coordinator/notes.md
