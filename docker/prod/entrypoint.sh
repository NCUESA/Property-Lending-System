#!/usr/bin/env bash
# 正式環境：每次容器啟動時執行。
# .env 由 compose 以唯讀方式掛進來；DB_HOST 等連線位置由 compose 的 environment 覆寫。
set -euo pipefail
cd /var/www/html

# storage 是 volume：第一次建立時會帶入 image 裡的目錄，這裡再保險補一次
mkdir -p storage/app/public storage/app/private \
    storage/framework/cache/data storage/framework/sessions storage/framework/views \
    storage/logs

if ! grep -qE '^APP_KEY=base64:' .env 2>/dev/null; then
    echo "[entrypoint] .env 沒有 APP_KEY，請先產生後再啟動（見 docker/README.md）" >&2
    exit 1
fi

# 只有 app 服務會設 RUN_MIGRATIONS=true，避免 queue / scheduler 同時跑 migration
if [ "${RUN_MIGRATIONS:-false}" = "true" ]; then
    php artisan migrate --force --ansi
fi

# config / route / view / event 快取；.env 改了要重啟容器才會生效
php artisan optimize --ansi

exec "$@"
