---
name: deploy-ec2
description: Deploy Reselly to AWS EC2 with Docker Compose, Nginx, and a Let's Encrypt (Certbot) certificate over HTTPS. Use for any deployment, domain, or certificate task.
---

# AWS EC2 deployment checklist (required: HTTPS, valid cert, DEBUG=False)

1. **EC2**: Ubuntu t3.small+, security group inbound 22 (your IP only), 80, 443. Attach an Elastic IP.
2. **Domain**: A record -> Elastic IP (a free DuckDNS subdomain works). Wait for DNS before Certbot.
3. **Server setup**: install Docker + compose plugin, `git clone` the repo, create `.env` on the server (never commit): `DEBUG=False`, strong `SECRET_KEY`, `ALLOWED_HOSTS=<domain>`, `CSRF_TRUSTED_ORIGINS=https://<domain>`, strong `POSTGRES_PASSWORD`, API keys.
4. **Cert (first time)**: start Nginx on port 80 with the `/.well-known/acme-challenge/` location, then
   `docker run --rm -v ./certbot/conf:/etc/letsencrypt -v ./certbot/www:/var/www/certbot certbot/certbot certonly --webroot -w /var/www/certbot -d <domain> --email <you> --agree-tos`.
5. **Nginx**: enable the 443 server block in `nginx/default.conf` (cert paths under `/etc/letsencrypt/live/<domain>/`), redirect 80 -> 443, keep `X-Forwarded-Proto` so Django sees HTTPS.
6. `docker compose up -d --build`; verify `https://<domain>` loads, the padlock is valid, register/login/CRUD work, `docker compose logs backend` is clean.
7. **Renewal**: cron `certbot renew` + `docker compose exec nginx nginx -s reload`.
8. Do not expose Postgres/Redis ports publicly (no `ports:` on db/redis).
