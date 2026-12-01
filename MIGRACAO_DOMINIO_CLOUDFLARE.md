# Migração de Domínio: voceagenda.app → voceagenda.app

## Data da Migração

22 de fevereiro de 2026

## Objetivo

Migrar completamente de `https://voceagenda.app/` para `https://voceagenda.app/` com configurações de segurança no Cloudflare e proxy ativado.

---

## PARTE 1: Configuração do Cloudflare

### 1.1. Adicionar Domínio ao Cloudflare

1. **Acessar Cloudflare Dashboard**:
   - Login em https://dash.cloudflare.com
   - Clicar em "Add a Site"
   - Inserir: `voceagenda.app`
   - Selecionar plano (Free ou Pro)

2. **Configurar Nameservers**:
   - Cloudflare fornecerá 2 nameservers (ex: `ns1.cloudflare.com`, `ns2.cloudflare.com`)
   - Ir ao registrador do domínio (Registro.br, GoDaddy, etc)
   - Substituir nameservers atuais pelos da Cloudflare
   - Aguardar propagação (pode levar até 24h, geralmente 1-2h)

### 1.2. Configurar DNS Records

**Records necessários**:

```
Type    Name    Content                         Proxy   TTL
----    ----    -------                         -----   ---
A       @       [IP_DO_SERVIDOR]                ✅      Auto
A       www     [IP_DO_SERVIDOR]                ✅      Auto
CNAME   api     voceagenda.app                  ✅      Auto
CNAME   n8n     [SERVIDOR_N8N]                  ✅      Auto
TXT     @       [VERIFICACAO_DOMINIO]           ❌      Auto
```

**Importante**:
- ✅ = Proxy ativado (nuvem laranja) - Recomendado para segurança
- ❌ = DNS only (nuvem cinza) - Apenas para records de verificação

**Como ativar o Proxy**:
1. Na lista de DNS records
2. Clicar no ícone de nuvem ao lado de cada record
3. Nuvem laranja = Proxy ativado ✅
4. Nuvem cinza = DNS only

### 1.3. Configurar SSL/TLS

**Modo SSL/TLS**:
1. Ir em `SSL/TLS` > `Overview`
2. Selecionar: **Full (strict)** ⭐ RECOMENDADO
   - Cloudflare ↔ Servidor: SSL verificado
   - Mais seguro

**Opções**:
- Off: Sem SSL ❌
- Flexible: SSL apenas Cloudflare ↔ Cliente ⚠️
- Full: SSL Cloudflare ↔ Servidor (sem verificação) ⚠️
- Full (strict): SSL Cloudflare ↔ Servidor (verificado) ✅

**Edge Certificates**:
1. Ir em `SSL/TLS` > `Edge Certificates`
2. Ativar:
   - ✅ Always Use HTTPS
   - ✅ HTTP Strict Transport Security (HSTS)
   - ✅ Minimum TLS Version: 1.2
   - ✅ Opportunistic Encryption
   - ✅ TLS 1.3
   - ✅ Automatic HTTPS Rewrites

**HSTS Settings** (Recomendado):
```
Max Age: 6 months
Include subdomains: Yes
Preload: Yes
No-Sniff Header: Yes
```

### 1.4. Configurar Page Rules

**Rule 1: Redirect HTTP to HTTPS**
```
URL: http://*voceagenda.app/*
Setting: Always Use HTTPS
```

**Rule 2: Redirect www to non-www**
```
URL: www.voceagenda.app/*
Setting: Forwarding URL (301 - Permanent Redirect)
Destination: https://voceagenda.app/$1
```

**Rule 3: Redirect domínio antigo**
```
URL: *voceagenda.app/*
Setting: Forwarding URL (301 - Permanent Redirect)
Destination: https://voceagenda.app/$1
```

### 1.5. Configurar Firewall Rules

**Rule 1: Bloquear países suspeitos** (Opcional)
```
Field: Country
Operator: does not equal
Value: BR, US, PT, ES, AR, CL, MX
Action: Block
```

**Rule 2: Rate Limiting**
```
Field: Requests
Operator: greater than
Value: 100 requests per 10 minutes
Action: Challenge (CAPTCHA)
```

**Rule 3: Bloquear bots maliciosos**
```
Field: Known Bots
Operator: equals
Value: Bad Bots
Action: Block
```

### 1.6. Configurar Security Settings

**Security Level**: Medium (ou High para mais proteção)

**Bot Fight Mode**: ✅ Ativado

**Challenge Passage**: 30 minutes

**Browser Integrity Check**: ✅ Ativado

**Privacy Pass Support**: ✅ Ativado

### 1.7. Configurar Speed Settings

**Auto Minify**:
- ✅ JavaScript
- ✅ CSS
- ✅ HTML

**Brotli**: ✅ Ativado

**Rocket Loader**: ⚠️ Testar (pode causar problemas com React)

**Mirage**: ✅ Ativado (otimiza imagens)

**Polish**: Lossless (ou Lossy para mais compressão)

---

## PARTE 2: Configuração do Servidor

### 2.1. Atualizar Nginx/Apache

**Nginx** (`/etc/nginx/sites-available/voceagenda.app`):

```nginx
# Redirect HTTP to HTTPS
server {
    listen 80;
    listen [::]:80;
    server_name voceagenda.app www.voceagenda.app;
    return 301 https://voceagenda.app$request_uri;
}

# Redirect www to non-www
server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name www.voceagenda.app;
    
    ssl_certificate /etc/letsencrypt/live/voceagenda.app/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/voceagenda.app/privkey.pem;
    
    return 301 https://voceagenda.app$request_uri;
}

# Main server block
server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name voceagenda.app;
    
    # SSL Configuration
    ssl_certificate /etc/letsencrypt/live/voceagenda.app/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/voceagenda.app/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;
    ssl_prefer_server_ciphers on;
    
    # Security Headers
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains; preload" always;
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
    add_header Permissions-Policy "geolocation=(), microphone=(), camera=()" always;
    
    # Cloudflare Real IP
    set_real_ip_from 173.245.48.0/20;
    set_real_ip_from 103.21.244.0/22;
    set_real_ip_from 103.22.200.0/22;
    set_real_ip_from 103.31.4.0/22;
    set_real_ip_from 141.101.64.0/18;
    set_real_ip_from 108.162.192.0/18;
    set_real_ip_from 190.93.240.0/20;
    set_real_ip_from 188.114.96.0/20;
    set_real_ip_from 197.234.240.0/22;
    set_real_ip_from 198.41.128.0/17;
    set_real_ip_from 162.158.0.0/15;
    set_real_ip_from 104.16.0.0/13;
    set_real_ip_from 104.24.0.0/14;
    set_real_ip_from 172.64.0.0/13;
    set_real_ip_from 131.0.72.0/22;
    set_real_ip_from 2400:cb00::/32;
    set_real_ip_from 2606:4700::/32;
    set_real_ip_from 2803:f800::/32;
    set_real_ip_from 2405:b500::/32;
    set_real_ip_from 2405:8100::/32;
    set_real_ip_from 2a06:98c0::/29;
    set_real_ip_from 2c0f:f248::/32;
    real_ip_header CF-Connecting-IP;
    
    # Root directory
    root /var/www/voceagenda.app/dist;
    index index.html;
    
    # Gzip
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types text/plain text/css text/xml text/javascript application/x-javascript application/xml+rss application/json application/javascript;
    
    # SPA routing
    location / {
        try_files $uri $uri/ /index.html;
    }
    
    # Cache static assets
    location ~* \.(jpg|jpeg|png|gif|ico|css|js|svg|woff|woff2|ttf|eot)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
    
    # Security: Block access to sensitive files
    location ~ /\. {
        deny all;
    }
    
    location ~ \.(env|git|gitignore|md)$ {
        deny all;
    }
}

# Redirect old domain
server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name voceagenda.app;
    
    ssl_certificate /etc/letsencrypt/live/voceagenda.app/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/voceagenda.app/privkey.pem;
    
    return 301 https://voceagenda.app$request_uri;
}
```

**Ativar configuração**:
```bash
sudo ln -s /etc/nginx/sites-available/voceagenda.app /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

### 2.2. Gerar Certificado SSL (Let's Encrypt)

```bash
# Instalar Certbot
sudo apt update
sudo apt install certbot python3-certbot-nginx

# Gerar certificado
sudo certbot --nginx -d voceagenda.app -d www.voceagenda.app

# Renovação automática (já configurado pelo certbot)
sudo certbot renew --dry-run
```

---

## PARTE 3: Atualizar Código da Aplicação

### 3.1. Atualizar Variáveis de Ambiente

**Arquivo**: `.env`

```bash
# Domínio principal
VITE_APP_URL=https://voceagenda.app
VITE_API_URL=https://voceagenda.app/api

# Supabase (manter)
VITE_SUPABASE_URL=https://oujlbmfqsgwsxddgualz.supabase.co
VITE_SUPABASE_ANON_KEY=[sua-chave]

# N8N (atualizar se necessário)
VITE_N8N_WEBHOOK_URL=https://n8n.voceagenda.app/webhook

# Evolution API (manter)
VITE_EVOLUTION_API_URL=https://evo.ab7digital.com.br
```

### 3.2. Atualizar index.html

**Arquivo**: `index.html`

```html
<!-- Atualizar Content-Security-Policy -->
<meta http-equiv="Content-Security-Policy" content="
  default-src 'self'; 
  connect-src 'self' 
    https://api.supabase.co 
    https://*.supabase.co 
    https://voceagenda.app 
    https://*.voceagenda.app 
    https://*.stripe.com 
    https://api.mercadopago.com 
    wss://localhost:* 
    ws://localhost:*; 
  script-src 'self' 'unsafe-inline' 'unsafe-eval' https://*.stripe.com; 
  style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; 
  font-src 'self' data: https://fonts.gstatic.com; 
  img-src 'self' data: https://*; 
  frame-src 'self' https://*.stripe.com;
" />

<!-- Atualizar Open Graph URL -->
<meta property="og:url" content="https://voceagenda.app" />
```

### 3.3. Atualizar Manifest PWA

**Arquivo**: `public/manifest.json`

```json
{
  "name": "Você Agenda",
  "short_name": "Você Agenda",
  "start_url": "https://voceagenda.app/",
  "scope": "https://voceagenda.app/",
  "protocol_handlers": [
    {
      "protocol": "web+voceagenda",
      "url": "https://voceagenda.app/agenda/%s"
    }
  ]
}
```

### 3.4. Atualizar Robots.txt

**Arquivo**: `public/robots.txt`

```
User-agent: *
Allow: /

Sitemap: https://voceagenda.app/sitemap.xml

# Block old domain
User-agent: *
Disallow: https://voceagenda.app/
```

### 3.5. Criar Sitemap

**Arquivo**: `public/sitemap.xml`

```xml
<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://voceagenda.app/</loc>
    <lastmod>2026-02-22</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>https://voceagenda.app/login</loc>
    <lastmod>2026-02-22</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>
  <url>
    <loc>https://voceagenda.app/plans</loc>
    <lastmod>2026-02-22</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
  </url>
</urlset>
```

---

## PARTE 4: Atualizar Integrações

### 4.1. Stripe

1. **Dashboard Stripe** (https://dashboard.stripe.com)
2. Ir em `Developers` > `Webhooks`
3. Atualizar endpoint:
   - De: `https://voceagenda.app/api/stripe/webhook`
   - Para: `https://voceagenda.app/api/stripe/webhook`
4. Atualizar URLs de retorno:
   - Success URL: `https://voceagenda.app/subscription/success`
   - Cancel URL: `https://voceagenda.app/subscription/cancel`

### 4.2. Mercado Pago

1. **Dashboard Mercado Pago**
2. Ir em `Suas integrações` > `Webhooks`
3. Atualizar URL:
   - De: `https://voceagenda.app/api/mercadopago/webhook`
   - Para: `https://voceagenda.app/api/mercadopago/webhook`
4. Atualizar Redirect URIs:
   - `https://voceagenda.app/mercadopago/callback`

### 4.3. N8N Workflows

**Atualizar todos os workflows que referenciam o domínio antigo**:

```bash
# Buscar workflows com domínio antigo
grep -r "voceagenda.app" n8n/

# Substituir em todos os arquivos
find n8n/ -type f -name "*.json" -exec sed -i 's|voceagenda.app|voceagenda.app|g' {} +
```

**Workflows principais a verificar**:
- Confirmação de Agendamento WhatsApp
- Lembrete de Agendamento
- Criação de Instância WhatsApp
- Webhooks Evolution API

### 4.4. Supabase Edge Functions

**Atualizar variáveis de ambiente no Supabase**:

```bash
# Listar secrets atuais
supabase secrets list

# Atualizar APP_URL
supabase secrets set APP_URL=https://voceagenda.app

# Atualizar WEBHOOK_URL se necessário
supabase secrets set WEBHOOK_URL=https://voceagenda.app/api/webhook
```

### 4.5. Evolution API

**Atualizar webhooks**:

1. Para cada instância WhatsApp ativa
2. Atualizar webhook URL:
   - De: `https://voceagenda.app/api/evolution/webhook`
   - Para: `https://voceagenda.app/api/evolution/webhook`

**Script de atualização** (se necessário):

```sql
-- Atualizar webhooks no banco de dados
UPDATE whatsapp_connection 
SET webhook_url = REPLACE(webhook_url, 'voceagenda.app', 'voceagenda.app')
WHERE webhook_url LIKE '%voceagenda.app%';
```

---

## PARTE 5: Testes e Validação

### 5.1. Checklist de Testes

- [ ] **DNS Propagado**: `nslookup voceagenda.app`
- [ ] **SSL Ativo**: Acessar `https://voceagenda.app` (cadeado verde)
- [ ] **Redirect HTTP→HTTPS**: Testar `http://voceagenda.app`
- [ ] **Redirect www→non-www**: Testar `https://www.voceagenda.app`
- [ ] **Redirect domínio antigo**: Testar `https://voceagenda.app`
- [ ] **Cloudflare Proxy**: Verificar IP resolve para Cloudflare
- [ ] **Headers de Segurança**: Verificar com https://securityheaders.com
- [ ] **SSL Labs**: Testar com https://www.ssllabs.com/ssltest/
- [ ] **Login funciona**: Testar autenticação
- [ ] **Agendamentos funcionam**: Criar agendamento teste
- [ ] **WhatsApp funciona**: Enviar mensagem teste
- [ ] **Pagamentos funcionam**: Testar checkout (modo teste)
- [ ] **PWA instala**: Testar instalação no mobile
- [ ] **Performance**: Testar com Google PageSpeed Insights

### 5.2. Comandos de Teste

```bash
# Verificar DNS
dig voceagenda.app
nslookup voceagenda.app

# Verificar SSL
openssl s_client -connect voceagenda.app:443 -servername voceagenda.app

# Verificar headers
curl -I https://voceagenda.app

# Verificar redirect
curl -I http://voceagenda.app
curl -I https://www.voceagenda.app
curl -I https://voceagenda.app

# Verificar Cloudflare
curl -I https://voceagenda.app | grep -i cf-ray
```

### 5.3. Monitoramento Pós-Migração

**Primeiras 24 horas**:
- Monitorar logs do servidor: `tail -f /var/log/nginx/access.log`
- Monitorar erros: `tail -f /var/log/nginx/error.log`
- Verificar Cloudflare Analytics
- Verificar Supabase logs
- Verificar n8n executions

**Primeira semana**:
- Monitorar taxa de erro
- Verificar performance
- Coletar feedback de usuários
- Verificar SEO (Google Search Console)

---

## PARTE 6: Rollback Plan

### Se algo der errado:

1. **Reverter DNS no Cloudflare**:
   - Apontar de volta para IP antigo
   - Aguardar propagação (5-10 minutos com Cloudflare)

2. **Reverter Nginx**:
   ```bash
   sudo rm /etc/nginx/sites-enabled/voceagenda.app
   sudo systemctl reload nginx
   ```

3. **Reverter variáveis de ambiente**:
   - Restaurar `.env` anterior
   - Rebuild: `npm run build`

4. **Reverter integrações**:
   - Stripe: Restaurar webhooks antigos
   - Mercado Pago: Restaurar webhooks antigos
   - N8N: Restaurar workflows antigos

---

## PARTE 7: Checklist Final

### Antes do Deploy

- [ ] Backup completo do servidor
- [ ] Backup do banco de dados
- [ ] Backup dos arquivos da aplicação
- [ ] Documentar configurações atuais
- [ ] Testar em ambiente de staging
- [ ] Avisar usuários sobre manutenção (se necessário)

### Durante o Deploy

- [ ] Configurar Cloudflare DNS
- [ ] Aguardar propagação DNS
- [ ] Configurar SSL no servidor
- [ ] Atualizar Nginx
- [ ] Atualizar código da aplicação
- [ ] Atualizar integrações (Stripe, Mercado Pago, etc)
- [ ] Testar funcionalidades críticas

### Após o Deploy

- [ ] Verificar todos os testes (Parte 5.1)
- [ ] Monitorar logs por 24h
- [ ] Atualizar Google Search Console
- [ ] Atualizar Google Analytics (se usar)
- [ ] Atualizar links em redes sociais
- [ ] Atualizar materiais de marketing
- [ ] Comunicar mudança aos usuários

---

## Recursos Úteis

### Ferramentas de Teste

- **SSL Labs**: https://www.ssllabs.com/ssltest/
- **Security Headers**: https://securityheaders.com
- **DNS Checker**: https://dnschecker.org
- **PageSpeed Insights**: https://pagespeed.web.dev
- **GTmetrix**: https://gtmetrix.com
- **Cloudflare Speed Test**: https://speed.cloudflare.com

### Documentação

- **Cloudflare Docs**: https://developers.cloudflare.com
- **Nginx Docs**: https://nginx.org/en/docs/
- **Let's Encrypt**: https://letsencrypt.org/docs/
- **Stripe Webhooks**: https://stripe.com/docs/webhooks
- **Mercado Pago**: https://www.mercadopago.com.br/developers

---

## Suporte

Em caso de problemas:

1. Verificar logs do Cloudflare
2. Verificar logs do Nginx
3. Verificar logs do Supabase
4. Consultar documentação do Cloudflare
5. Contatar suporte técnico se necessário

---

**Status**: 📋 Guia completo pronto para execução
**Tempo estimado**: 2-4 horas (incluindo propagação DNS)
**Complexidade**: Média
**Risco**: Baixo (com rollback plan)
