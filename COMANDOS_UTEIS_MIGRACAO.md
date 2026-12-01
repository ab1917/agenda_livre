# 🛠️ Comandos Úteis para Migração

## Verificação DNS

```bash
# Verificar DNS básico
dig voceagenda.app

# Verificar DNS com detalhes
dig voceagenda.app +trace

# Verificar DNS específico
nslookup voceagenda.app

# Verificar propagação DNS global
curl -s "https://dns.google/resolve?name=voceagenda.app&type=A" | jq

# Verificar nameservers
dig NS voceagenda.app
```

## Verificação SSL

```bash
# Verificar certificado SSL
openssl s_client -connect voceagenda.app:443 -servername voceagenda.app

# Verificar data de expiração
echo | openssl s_client -connect voceagenda.app:443 -servername voceagenda.app 2>/dev/null | openssl x509 -noout -dates

# Verificar emissor do certificado
echo | openssl s_client -connect voceagenda.app:443 -servername voceagenda.app 2>/dev/null | openssl x509 -noout -issuer

# Testar SSL Labs (via curl)
curl -s "https://api.ssllabs.com/api/v3/analyze?host=voceagenda.app" | jq
```

## Verificação de Headers

```bash
# Ver todos os headers
curl -I https://voceagenda.app

# Verificar header específico
curl -I https://voceagenda.app | grep -i "strict-transport-security"

# Verificar se Cloudflare está ativo
curl -I https://voceagenda.app | grep -i "cf-ray"

# Verificar headers de segurança
curl -I https://voceagenda.app | grep -E "X-Frame-Options|X-Content-Type-Options|X-XSS-Protection"
```

## Teste de Redirects

```bash
# Testar redirect HTTP → HTTPS
curl -I http://voceagenda.app

# Testar redirect www → non-www
curl -I https://www.voceagenda.app

# Testar redirect domínio antigo
curl -I https://voceagenda.app

# Seguir redirects automaticamente
curl -L -I http://voceagenda.app
```

## Nginx

```bash
# Testar configuração
sudo nginx -t

# Reload (sem downtime)
sudo systemctl reload nginx

# Restart (com downtime)
sudo systemctl restart nginx

# Ver status
sudo systemctl status nginx

# Ver logs em tempo real
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log

# Ver últimas 100 linhas
sudo tail -n 100 /var/log/nginx/access.log

# Buscar erros específicos
sudo grep "error" /var/log/nginx/error.log | tail -n 50

# Ver configuração ativa
sudo nginx -T

# Verificar sintaxe de arquivo específico
sudo nginx -t -c /etc/nginx/sites-available/voceagenda.app
```

## Certbot (Let's Encrypt)

```bash
# Gerar novo certificado
sudo certbot --nginx -d voceagenda.app -d www.voceagenda.app

# Renovar certificados
sudo certbot renew

# Testar renovação (dry-run)
sudo certbot renew --dry-run

# Listar certificados
sudo certbot certificates

# Revogar certificado
sudo certbot revoke --cert-path /etc/letsencrypt/live/voceagenda.app/cert.pem

# Ver logs
sudo tail -f /var/log/letsencrypt/letsencrypt.log
```

## Cloudflare CLI (se instalado)

```bash
# Instalar Cloudflare CLI
npm install -g cloudflare-cli

# Login
cloudflare login

# Listar zonas
cloudflare zones

# Listar DNS records
cloudflare dns list voceagenda.app

# Adicionar DNS record
cloudflare dns create voceagenda.app A @ [IP] --proxied

# Purge cache
cloudflare cache purge voceagenda.app
```

## Testes de Performance

```bash
# Tempo de resposta
curl -o /dev/null -s -w "Time: %{time_total}s\n" https://voceagenda.app

# Teste de carga simples (Apache Bench)
ab -n 100 -c 10 https://voceagenda.app/

# Teste com curl detalhado
curl -w "@curl-format.txt" -o /dev/null -s https://voceagenda.app

# Criar arquivo curl-format.txt:
cat > curl-format.txt << 'EOF'
    time_namelookup:  %{time_namelookup}s\n
       time_connect:  %{time_connect}s\n
    time_appconnect:  %{time_appconnect}s\n
   time_pretransfer:  %{time_pretransfer}s\n
      time_redirect:  %{time_redirect}s\n
 time_starttransfer:  %{time_starttransfer}s\n
                    ----------\n
         time_total:  %{time_total}s\n
EOF
```

## Monitoramento de Logs

```bash
# Monitorar access log com filtro
sudo tail -f /var/log/nginx/access.log | grep "voceagenda.app"

# Contar requests por status code
sudo awk '{print $9}' /var/log/nginx/access.log | sort | uniq -c | sort -rn

# Ver IPs mais frequentes
sudo awk '{print $1}' /var/log/nginx/access.log | sort | uniq -c | sort -rn | head -20

# Ver URLs mais acessadas
sudo awk '{print $7}' /var/log/nginx/access.log | sort | uniq -c | sort -rn | head -20

# Ver erros 500
sudo grep " 500 " /var/log/nginx/access.log | tail -n 20

# Ver erros 404
sudo grep " 404 " /var/log/nginx/access.log | tail -n 20
```

## Banco de Dados (Supabase)

```bash
# Conectar via psql (se tiver acesso direto)
psql "postgresql://postgres:[PASSWORD]@db.[PROJECT].supabase.co:5432/postgres"

# Atualizar webhooks Evolution API
psql -c "UPDATE whatsapp_connection SET webhook_url = REPLACE(webhook_url, 'voceagenda.app', 'voceagenda.app') WHERE webhook_url LIKE '%voceagenda.app%';"

# Verificar webhooks atualizados
psql -c "SELECT id, instance_name, webhook_url FROM whatsapp_connection WHERE webhook_url LIKE '%voceagenda.app%';"
```

## Git

```bash
# Ver arquivos modificados
git status

# Ver diferenças
git diff

# Commit das mudanças
git add .
git commit -m "feat: migração para domínio voceagenda.app"

# Push para repositório
git push origin main

# Criar tag de versão
git tag -a v2.0.0 -m "Migração para voceagenda.app"
git push origin v2.0.0

# Criar branch de backup
git checkout -b backup-pre-migration
git push origin backup-pre-migration
```

## NPM/Node

```bash
# Limpar cache
npm cache clean --force

# Reinstalar dependências
rm -rf node_modules package-lock.json
npm install

# Build
npm run build

# Build com análise
npm run build -- --analyze

# Verificar vulnerabilidades
npm audit

# Corrigir vulnerabilidades
npm audit fix
```

## Backup e Restore

```bash
# Backup do código
tar -czf backup-codigo-$(date +%Y%m%d).tar.gz /var/www/voceagenda.app/

# Backup do Nginx
sudo tar -czf backup-nginx-$(date +%Y%m%d).tar.gz /etc/nginx/

# Backup do SSL
sudo tar -czf backup-ssl-$(date +%Y%m%d).tar.gz /etc/letsencrypt/

# Restore do código
tar -xzf backup-codigo-20260222.tar.gz -C /

# Listar backups
ls -lh backup-*.tar.gz
```

## Verificação de Portas

```bash
# Ver portas em uso
sudo netstat -tulpn | grep LISTEN

# Verificar porta 80
sudo netstat -tulpn | grep :80

# Verificar porta 443
sudo netstat -tulpn | grep :443

# Testar conexão em porta específica
nc -zv voceagenda.app 443
```

## Systemd

```bash
# Ver status de serviços
sudo systemctl status nginx
sudo systemctl status postgresql

# Reiniciar serviço
sudo systemctl restart nginx

# Habilitar serviço no boot
sudo systemctl enable nginx

# Ver logs de serviço
sudo journalctl -u nginx -f

# Ver logs com filtro de tempo
sudo journalctl -u nginx --since "1 hour ago"
```

## Troubleshooting

```bash
# Verificar conectividade
ping voceagenda.app

# Traceroute
traceroute voceagenda.app

# Verificar DNS de diferentes servidores
dig @8.8.8.8 voceagenda.app
dig @1.1.1.1 voceagenda.app

# Verificar se porta está aberta
telnet voceagenda.app 443

# Verificar processos do Nginx
ps aux | grep nginx

# Verificar uso de memória
free -h

# Verificar uso de disco
df -h

# Verificar uso de CPU
top -bn1 | head -20
```

## Limpeza

```bash
# Limpar logs antigos do Nginx
sudo find /var/log/nginx/ -name "*.gz" -mtime +30 -delete

# Limpar cache do NPM
npm cache clean --force

# Limpar builds antigos
rm -rf dist/ build/

# Limpar arquivos temporários
sudo apt clean
sudo apt autoclean
```

## Aliases Úteis (adicionar ao ~/.bashrc)

```bash
# Adicionar ao ~/.bashrc
alias nginx-reload='sudo systemctl reload nginx'
alias nginx-test='sudo nginx -t'
alias nginx-logs='sudo tail -f /var/log/nginx/access.log'
alias nginx-errors='sudo tail -f /var/log/nginx/error.log'
alias ssl-check='echo | openssl s_client -connect voceagenda.app:443 -servername voceagenda.app 2>/dev/null | openssl x509 -noout -dates'
alias dns-check='dig voceagenda.app +short'

# Recarregar bashrc
source ~/.bashrc
```

## Scripts de Monitoramento

```bash
# Script de monitoramento contínuo
cat > monitor.sh << 'EOF'
#!/bin/bash
while true; do
    clear
    echo "=== Status do Sistema ==="
    echo "Data: $(date)"
    echo ""
    echo "=== Nginx ==="
    sudo systemctl status nginx | grep Active
    echo ""
    echo "=== SSL ==="
    echo | openssl s_client -connect voceagenda.app:443 -servername voceagenda.app 2>/dev/null | openssl x509 -noout -dates | grep notAfter
    echo ""
    echo "=== Últimos Acessos ==="
    sudo tail -n 5 /var/log/nginx/access.log
    echo ""
    echo "=== Últimos Erros ==="
    sudo tail -n 5 /var/log/nginx/error.log
    sleep 10
done
EOF

chmod +x monitor.sh
./monitor.sh
```

---

## 📚 Recursos Adicionais

- **Cloudflare Docs**: https://developers.cloudflare.com
- **Nginx Docs**: https://nginx.org/en/docs/
- **Let's Encrypt**: https://letsencrypt.org/docs/
- **Curl Docs**: https://curl.se/docs/
- **OpenSSL Docs**: https://www.openssl.org/docs/

---

**Dica**: Salve os comandos mais usados em um arquivo para referência rápida!
