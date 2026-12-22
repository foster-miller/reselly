---
name: deploy-ec2
description: Deploy Reselly to AWS EC2 with Docker Compose, Nginx, and a Let's Encrypt (Certbot) certificate over HTTPS. Use for any deployment, domain, or certificate task.
---

# AWS EC2 deployment checklist (required: HTTPS, valid cert, DEBUG=False)

1. **EC2**: Ubuntu t3.small+ (t3.micro needs a 2 GB swapfile), **20 GB root disk** (8 GB default fills up from image builds: `df -h /`; free space with `docker builder prune -f` / `docker image prune -a -f`, never `docker volume prune` or `down -v`), security group inbound 22 (your IP only), 80, 443. Attach an Elastic IP. If you resize the volume, check the console region matches the instance, then `sudo growpart /dev/nvme0n1 1 && sudo resize2fs /dev/nvme0n1p1`.
2. **Domain**: A record -> Elastic IP (a free DuckDNS subdomain works). Wait for DNS before Certbot.
3. **Server setup**: install Docker + compose plugin, `git clone` the repo, create `.env` on the server (never commit): `DEBUG=False`, strong `SECRET_KEY`, `ALLOWED_HOSTS=<domain>`, `CSRF_TRUSTED_ORIGINS=https://<domain>`, strong `POSTGRES_PASSWORD`, API keys.
4. **Cert (first time)**: `docker compose up -d --build` (dev HTTP config serves the `/.well-known/acme-challenge/` location), then
   `docker run --rm -v "$PWD/certbot/conf:/etc/letsencrypt" -v "$PWD/certbot/www:/var/www/certbot" certbot/certbot certonly --webroot -w /var/www/certbot --cert-name reselly -d <domain> --email <you> --agree-tos --no-eff-email`.
   The cert name MUST be `reselly` (`nginx/prod.conf` hardcodes `/etc/letsencrypt/live/reselly/`).
5. **Nginx**: `nginx/prod.conf` (already written) redirects 80 -> 443 and keeps `X-Forwarded-Proto` so Django sees HTTPS. Switch to it with the override file.
6. `docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build`; verify `https://<domain>` loads, the padlock is valid, register/login/CRUD work, `docker compose logs backend` is clean.
7. **Renewal**: cron (twice daily) runs `scripts/renew-cert.sh` (`certbot renew` via webroot, then `nginx -s reload`).
8. Do not expose Postgres/Redis ports publicly (no `ports:` on db/redis).
