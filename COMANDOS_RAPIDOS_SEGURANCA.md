# ⚡ Comandos Rápidos - Melhorias de Segurança

> Referência rápida de comandos para configurar security headers

---

## 🚀 Execução Rápida (Script Automatizado)

```bash
# 1. Copiar script para o servidor
scp configure-nginx-security.sh root@91.108.124.160:/root/

# 2. Conectar ao servidor
ssh root@91.108.124.160

# 3. Executar script
cd /root
chmod +x configure-nginx-security.sh
sudo ./configure-nginx-security.sh
```

---

## 🧪 Testar Security Headers

```bash
# Copiar script de teste
scp test-security-headers.sh root@91.108.124.160:/root/

# No servidor
chmod +x test-security-headers.sh
./test-security-headers.sh
```

---

## 🔧 Comandos Nginx

### Testar Configuração
```bash
sudo nginx -t
```

### Reload Nginx (sem downtime)
```bash
sudo systemctl reload nginx
```

### Restart Nginx (com downtime mínimo)
```bash
sudo systemctl restart nginx
```

### Status do Nginx
```bash
sudo systemctl status nginx
```

### Ver Logs de Erro
```bash
sudo tail -f /var/log/nginx/error.log
```

### Ver Logs de Acesso
```bash
sudo tail -f /var/log/nginx/access.log
```

---

## 🔍 Verificar Headers

### Verificar Todos os Headers
```bash
curl -I https://voceagenda.app
```

### Verificar Headers Específicos
```bash
curl -I https://voceagenda.app | grep -i "content-security-policy\|permissions-policy\|strict-transport"
```

### Verificar CSP
```bash
curl -I https://voceagenda.app | grep -i "content-security-policy"
```

### Verificar Permissions-Policy
```bash
curl -I https://voceagenda.app | grep -i "permissions-policy"
```

### Verificar HSTS
```bash
curl -I https://voceagenda.app | grep -i "strict-transport-security"
```

### Verificar Cloudflare
```bash
curl -I https://voceagenda.app | grep -i "cf-ray"
```

---

## 🔄 Backup e Restore

### Criar Backup Manual
```bash
sudo mkdir -p /etc/nginx/backups
sudo cp /etc/nginx/sites-available/voceagenda.app /etc/nginx/backups/voceagenda.app.backup.$(date +%Y%m%d_%H%M%S)
```

### Listar Backups
```bash
ls -la /etc/nginx/backups/
```

### Restaurar Backup (substitua TIMESTAMP)
```bash
sudo cp /etc/nginx/backups/voceagenda.app.backup.TIMESTAMP /etc/nginx/sites-available/voceagenda.app
sudo nginx -t
sudo systemctl reload nginx
```

---

## 🌐 Testes Online

### Security Headers
```bash
# Abrir no navegador
https://securityheaders.com/?q=voceagenda.app
```

### SSL Labs
```bash
# Abrir no navegador
https://www.ssllabs.com/ssltest/analyze.html?d=voceagenda.app
```

### Mozilla Observatory
```bash
# Abrir no navegador
https://observatory.mozilla.org/analyze/voceagenda.app
```

### PageSpeed Insights
```bash
# Abrir no navegador
https://pagespeed.web.dev/analysis?url=https://voceagenda.app
```

---

## 🔍 Diagnóstico

### Verificar Porta 443
```bash
sudo netstat -tlnp | grep :443
```

### Verificar Certificados SSL
```bash
sudo certbot certificates
```

### Verificar Configuração Ativa
```bash
sudo nginx -T | grep "add_header"
```

### Verificar Sites Habilitados
```bash
ls -la /etc/nginx/sites-enabled/
```

### Verificar Sintaxe do Arquivo
```bash
sudo nginx -t -c /etc/nginx/sites-available/voceagenda.app
```

---

## 📊 Monitoramento

### Ver Últimas 50 Linhas do Log de Erro
```bash
sudo tail -n 50 /var/log/nginx/error.log
```

### Monitorar Logs em Tempo Real
```bash
sudo tail -f /var/log/nginx/error.log
```

### Ver Logs do Systemd
```bash
sudo journalctl -u nginx -n 50
```

### Ver Logs do Systemd em Tempo Real
```bash
sudo journalctl -u nginx -f
```

---

## 🔧 Edição Manual

### Editar Configuração do Nginx
```bash
sudo nano /etc/nginx/sites-available/voceagenda.app
```

### Criar Symlink
```bash
sudo ln -s /etc/nginx/sites-available/voceagenda.app /etc/nginx/sites-enabled/
```

### Remover Symlink
```bash
sudo rm /etc/nginx/sites-enabled/voceagenda.app
```

---

## 🧹 Limpeza

### Remover Configuração Default
```bash
sudo rm /etc/nginx/sites-enabled/default
```

### Limpar Logs Antigos
```bash
sudo find /var/log/nginx/ -name "*.log.*" -mtime +30 -delete
```

---

## 🔐 Certificados SSL

### Gerar Certificado Let's Encrypt
```bash
sudo certbot --nginx -d voceagenda.app -d www.voceagenda.app
```

### Renovar Certificados
```bash
sudo certbot renew
```

### Testar Renovação
```bash
sudo certbot renew --dry-run
```

### Listar Certificados
```bash
sudo certbot certificates
```

---

## 📦 Instalação de Dependências

### Instalar Certbot
```bash
sudo apt update
sudo apt install certbot python3-certbot-nginx
```

### Instalar Nginx (se necessário)
```bash
sudo apt update
sudo apt install nginx
```

---

## 🔄 Serviços

### Iniciar Nginx
```bash
sudo systemctl start nginx
```

### Parar Nginx
```bash
sudo systemctl stop nginx
```

### Reiniciar Nginx
```bash
sudo systemctl restart nginx
```

### Recarregar Nginx
```bash
sudo systemctl reload nginx
```

### Habilitar Nginx no Boot
```bash
sudo systemctl enable nginx
```

### Desabilitar Nginx no Boot
```bash
sudo systemctl disable nginx
```

---

## 🧪 Testes de Conectividade

### Testar HTTPS
```bash
curl -I https://voceagenda.app
```

### Testar HTTP (deve redirecionar)
```bash
curl -I http://voceagenda.app
```

### Testar www (deve redirecionar)
```bash
curl -I https://www.voceagenda.app
```

### Testar DNS
```bash
dig voceagenda.app
nslookup voceagenda.app
```

### Testar SSL
```bash
openssl s_client -connect voceagenda.app:443 -servername voceagenda.app
```

---

## 📝 Atalhos Úteis

### Ver Configuração Completa do Nginx
```bash
sudo nginx -T
```

### Ver Versão do Nginx
```bash
nginx -v
```

### Ver Informações do Sistema
```bash
uname -a
```

### Ver Uso de Disco
```bash
df -h
```

### Ver Uso de Memória
```bash
free -h
```

### Ver Processos do Nginx
```bash
ps aux | grep nginx
```

---

## 🎯 Comandos Mais Usados

```bash
# Testar configuração
sudo nginx -t

# Reload Nginx
sudo systemctl reload nginx

# Ver logs de erro
sudo tail -f /var/log/nginx/error.log

# Verificar headers
curl -I https://voceagenda.app

# Testar Security Headers
https://securityheaders.com/?q=voceagenda.app
```

---

## 📚 Referência Rápida

| Comando | Descrição |
|---------|-----------|
| `nginx -t` | Testar configuração |
| `systemctl reload nginx` | Recarregar sem downtime |
| `systemctl restart nginx` | Reiniciar com downtime |
| `systemctl status nginx` | Ver status |
| `tail -f /var/log/nginx/error.log` | Ver logs em tempo real |
| `curl -I https://voceagenda.app` | Ver headers |
| `certbot renew` | Renovar certificados |

---

**Criado em**: 22/02/2026
**Versão**: 1.0

