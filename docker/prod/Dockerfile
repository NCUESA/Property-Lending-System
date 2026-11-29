# syntax=docker/dockerfile:1
# 正式環境 image。build context 是專案根目錄（見 compose.prod.yaml）。
#
#   target app ：php-fpm，程式碼、vendor、前端 build 結果都打包在 image 裡（app／queue／scheduler 共用）
#   target web ：nginx，只放 public/，PHP 請求轉給 app:9000

FROM node:22-bookworm-slim AS node

# ---------------------------------------------------------------------------
# PHP 基底：正式執行與前端建置共用同一套擴充
# ---------------------------------------------------------------------------
FROM php:8.4-fpm-bookworm AS php-base

RUN apt-get update && apt-get install -y --no-install-recommends \
        unzip \
        libpq-dev libicu-dev libzip-dev \
        libpng-dev libjpeg62-turbo-dev libfreetype6-dev libwebp-dev \
    && docker-php-ext-configure gd --with-freetype --with-jpeg --with-webp \
    && docker-php-ext-install -j"$(nproc)" pdo_pgsql pgsql gd intl zip bcmath pcntl exif opcache \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/*

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer
WORKDIR /var/www/html

# ---------------------------------------------------------------------------
# Composer 依賴（不含 dev）
# ---------------------------------------------------------------------------
FROM php-base AS vendor

# 先只複製 composer 檔，程式碼改動時這一層可以沿用快取
COPY composer.json composer.lock ./
RUN composer install --no-dev --no-scripts --no-autoloader --no-interaction --prefer-dist --no-progress

COPY . .
# 會觸發 package:discover；AppServiceProvider 開機時不連資料庫，所以這裡不需要 DB
RUN composer dump-autoload --optimize --no-dev

# ---------------------------------------------------------------------------
# 前端建置：Wayfinder 的 vite plugin 會在 build 時執行 php artisan wayfinder:generate，
# 所以要在有 PHP 與 vendor 的環境裡 build
# ---------------------------------------------------------------------------
FROM vendor AS assets

COPY --from=node /usr/local/bin/node /usr/local/bin/node
COPY --from=node /usr/local/lib/node_modules /usr/local/lib/node_modules
RUN ln -s ../lib/node_modules/npm/bin/npm-cli.js /usr/local/bin/npm \
    && ln -s ../lib/node_modules/npm/bin/npx-cli.js /usr/local/bin/npx

# 注意：VITE_* 在這一步就會被寫死進 bundle，而 .env 不在 build context 裡
# （見 .dockerignore）。所以前端不要依賴 VITE_* 放逐環境會變的值。
RUN npm ci --no-audit --no-fund && npm run build

# ---------------------------------------------------------------------------
# app：php-fpm
# ---------------------------------------------------------------------------
FROM php-base AS app

RUN rm /usr/bin/composer \
    && cp "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini"
COPY docker/prod/php.ini "$PHP_INI_DIR/conf.d/99-app.ini"

COPY --from=vendor --chown=www-data:www-data /var/www/html /var/www/html
COPY --from=assets --chown=www-data:www-data /var/www/html/public/build /var/www/html/public/build

# public/storage → storage/app/public（器材照片）；storage 之後會掛 volume
RUN ln -sfn ../storage/app/public public/storage \
    && mkdir -p storage/app/public storage/app/private \
        storage/framework/cache/data storage/framework/sessions storage/framework/views \
        storage/logs bootstrap/cache \
    && chown -R www-data:www-data storage bootstrap/cache

COPY docker/prod/entrypoint.sh /usr/local/bin/entrypoint
RUN chmod +x /usr/local/bin/entrypoint

USER www-data

ENTRYPOINT ["entrypoint"]
CMD ["php-fpm"]

# ---------------------------------------------------------------------------
# web：nginx
# ---------------------------------------------------------------------------
FROM nginx:1.28-bookworm AS web

COPY docker/prod/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=app /var/www/html/public /var/www/html/public
# 照片走 storage volume（compose 以唯讀掛在同一路徑），連結指過去
RUN ln -sfn ../storage/app/public /var/www/html/public/storage
