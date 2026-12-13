#!/bin/bash
set -e

# Copy .env.example to .env if .env doesn't exist
if [ ! -f /var/www/html/.env ]; then
    echo "No .env file found, copying from .env.example..."
    cp /var/www/html/.env.example /var/www/html/.env
fi

APP_KEY_FILE=/var/www/html/storage/app/docker/app-key
mkdir -p "$(dirname "$APP_KEY_FILE")"

if [ -z "${APP_KEY:-}" ]; then
    if [ -s "$APP_KEY_FILE" ]; then
        export APP_KEY="$(cat "$APP_KEY_FILE")"
    else
        APP_KEY="$(php artisan key:generate --show)"
        umask 077
        printf '%s\n' "$APP_KEY" > "$APP_KEY_FILE"
        export APP_KEY
    fi
fi

# Run migrations
php artisan migrate --force
php artisan storage:link --force

# Fix permissions
chown -R www-data:www-data /var/www/html/storage /var/www/html/bootstrap/cache

# Start Apache
exec apache2-foreground
