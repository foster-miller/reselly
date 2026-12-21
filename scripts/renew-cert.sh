#!/bin/sh
# Renew the Let's Encrypt certificate (webroot) and reload Nginx. Run from the repo root on the EC2 host.
# Cron example (twice daily): 0 3,15 * * * cd /home/ubuntu/reselly && ./scripts/renew-cert.sh >> renew.log 2>&1
set -e
docker run --rm \
  -v "$PWD/certbot/conf:/etc/letsencrypt" \
  -v "$PWD/certbot/www:/var/www/certbot" \
  certbot/certbot renew --webroot -w /var/www/certbot --quiet
docker compose -f docker-compose.yml -f docker-compose.prod.yml exec -T nginx nginx -s reload
