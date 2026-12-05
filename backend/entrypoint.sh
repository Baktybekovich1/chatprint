#!/bin/sh
set -e

mkdir -p "${UPLOAD_DIR:-/data/uploads}"

case "$1" in
  web)
    python manage.py migrate --noinput
    python manage.py collectstatic --noinput
    exec gunicorn config.wsgi -b 0.0.0.0:8000 -w "${GUNICORN_WORKERS:-3}" --worker-class gthread --threads 4 --timeout 900
    ;;
  worker)
    exec celery -A config worker -l info --concurrency=1 --max-tasks-per-child=20
    ;;
  beat)
    exec celery -A config beat -l info --schedule /tmp/celerybeat-schedule
    ;;
  *)
    exec "$@"
    ;;
esac
