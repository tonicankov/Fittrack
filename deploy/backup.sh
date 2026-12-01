#!/bin/bash
# Dumps the FitTrack database to /backups once a day and keeps the newest 14 dumps.
# Runs in the "backup" service of docker-compose.prod.yml. For a backup right now:
#   docker compose -f docker-compose.yml -f docker-compose.prod.yml exec backup bash /backup.sh once
set -euo pipefail

keep=14

backup() {
  local file="/backups/fittrack-$(date -u +%Y%m%d-%H%M%S).sql"
  mysqldump -h db -u root --single-transaction --no-tablespaces --databases fittrack > "$file.partial"
  mv "$file.partial" "$file"
  echo "Backup written: $file"

  local files=(/backups/fittrack-*.sql)
  local excess=$(( ${#files[@]} - keep ))
  for (( i = 0; i < excess; i++ )); do
    rm -- "${files[$i]}"
    echo "Removed old backup: ${files[$i]}"
  done
}

if [[ "${1:-}" == "once" ]]; then
  backup
  exit 0
fi

while true; do
  backup || echo "Backup failed, trying again tomorrow" >&2
  sleep 86400
done
