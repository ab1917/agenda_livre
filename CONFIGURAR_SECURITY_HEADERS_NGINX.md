# 🔒 Configurar Security Headers no Nginx

**Objetivo**: Adicionar headers CSP e Permissions-Policy no Nginx para alcançar score A+ no Security Headers

**Domínio**: voceagenda.app
**Data**: 22 de fevereiro de 2026

---

## 📋 O Que Vamos Fazer

Atualmente você tem score B no Security Headers porque faltam:
- ❌ Content-Security-Policy (como HTTP header)
- ❌ Permissions-Policy

O CSP já existe no `index.html` como meta tag, mas precisa ser enviado como HTTP header pelo servidor.

---

## 🚀 Passo a Passo

### 1. Conectar ao Servidor

```bash
# SSH no servidor
ssh root@91.108.124.160

# Ou se usar outro usuário
ssh usuario@91.108.124.160
```

### 2. Verificar Configuração Atual do Nginx

```bash
# Listar sites disponíveis
ls -la /etc/nginx/sites-available/

# Verificar se já existe configuração para voceagenda.app
cat /etc/nginx/sites-available/voceagenda.app

# Se não existir, verificar configuração padrão
cat /etc/nginx/sites-available/default
```

### 3. Criar/Editar Configuração do Nginx

```bash
# Criar backup da configuração atual (se existir)
sudo cp /etc/nginx/sites-available/voceagenda.app /etc/nginx/sites-available/voceagenda.app.backup.$(date +%Y%m%d_%H%M%S)

# Editar configuração
sudo nano /etc/nginx/sites-available/voceagenda.app
```

### 4. Adicionar Security Headers

Cole esta configuração completa no arquivo:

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
    
    # ========================================
    # SECURITY HEADERS - CRÍTICO
    # ========================================
    
    # Content Security Policy
    add_header Content-Security-Policy "default-src 'self'; connect-src 'self' https://api.supabase.co https://*.supabase.co https://*.stripe.com https://checkout.stripe.com https://js.stripe.com https://hooks.stripe.com https://api.mercadopago.com https://*.mercadopago.com wss://localhost:* ws://localhost:* wss://voceagenda.app:* ws://voceagenda.app:*; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://*.stripe.com https://js.stripe.com https://*.js.stripe.com https://checkout.stripe.com; script-src-elem 'self' 'unsafe-inline' 'unsafe-eval' https://*.stripe.com https://js.stripe.com https://*.js.stripe.com https://checkout.stripe.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: https://* https://*.stripe.com; frame-src 'self' https://*.stripe.com https://checkout.stripe.com https://hooks.stripe.com; worker-src 'self' blob: https://m.stripe.network;" always;
    
    # Permissions Policy
    add_header Permissions-Policy "geolocation=(), microphone=(), camera=(), payment=(self)" always;
    
    # HTTP Strict Transport Security (HSTS)
    add_header Strict-Transport-Security "max-age=15552000; includeSubDomains; preload" always;
    
    # X-Frame-Options
    add_header X-Frame-Options "SAMEORIGIN" always;
    
    # X-Content-Type-Options
    add_header X-Content-Type-Options "nosniff" always;
    
    # X-XSS-Protection
    add_header X-XSS-Protection "1; mode=block" always;
    
    # Referrer Policy
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
    
    # ========================================
    # CLOUDFLARE REAL IP
    # ========================================
    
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
    
    # ========================================
    # ROOT DIRECTORY
    # ========================================
    
    root /var/www/voceagenda.app/dist;
    index index.html;
    
    # ========================================
    # GZIP COMPRESSION
    # ========================================
    
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types text/plain text/css text/xml text/javascript application/x-javascript application/xml+rss application/json application/javascript;
    
    # ========================================
    # SPA ROUTING
    # ========================================
    
    location / {
        try_files $uri $uri/ /index.html;
    }
    
    # ========================================
    # CACHE STATIC ASSETS
    # ========================================
    
    location ~* \.(jpg|jpeg|png|gif|ico|css|js|svg|woff|woff2|ttf|eot)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
    
    # ========================================
    # SECURITY: BLOCK SENSITIVE FILES
    # ========================================
    
    location ~ /\. {
        deny all;
    }
    
    location ~ \.(env|git|gitignore|md)$ {
        deny all;
    }
}
```

**Salvar e sair**:
- Pressione `Ctrl + O` para salvar
- Pressione `Enter` para confirmar
- Pressione `Ctrl + X` para sair

### 5. Criar Symlink (se não existir)

```bash
# Verificar se symlink já existe
ls -la /etc/nginx/sites-enabled/ | grep voceagenda.app

# Se não existir, criar
sudo ln -s /etc/nginx/sites-available/voceagenda.app /etc/nginx/sites-enabled/

# Remover configuração default se existir
sudo rm /etc/nginx/sites-enabled/default
```

### 6. Testar Configuração do Nginx

```bash
# Testar sintaxe
sudo nginx -t

# Deve retornar:
# nginx: the configuration file /etc/nginx/nginx.conf syntax is ok
# nginx: configuration file /etc/nginx/nginx.conf test is successful
```

**Se houver erro**:
- Verifique a sintaxe do arquivo
- Verifique se os caminhos dos certificados SSL estão corretos
- Verifique se o diretório root existe: `/var/www/voceagenda.app/dist`

### 7. Reload Nginx

```bash
# Reload (sem downtime)
sudo systemctl reload nginx

# Ou restart (com downtime mínimo)
sudo systemctl restart nginx

# Verificar status
sudo systemctl status nginx
```

### 8. Verificar Logs (se houver problema)

```bash
# Ver últimas linhas do log de erro
sudo tail -f /var/log/nginx/error.log

# Ver últimas linhas do log de acesso
sudo tail -f /var/log/nginx/access.log
```

---

## ✅ Testar Security Headers

### Teste 1: Verificar Headers com curl

```bash
curl -I https://voceagenda.app
```

**Deve retornar**:
```
HTTP/2 200
content-security-policy: default-src 'self'; ...
permissions-policy: geolocation=(), microphone=(), camera=(), payment=(self)
strict-transport-security: max-age=15552000; includeSubDomains; preload
x-frame-options: SAMEORIGIN
x-content-type-options: nosniff
x-xss-protection: 1; mode=block
referrer-policy: strict-origin-when-cross-origin
```

### Teste 2: Security Headers Score

Acesse: https://securityheaders.com/?q=voceagenda.app

**Score esperado**: A+ ✅

### Teste 3: SSL Labs

Acesse: https://www.ssllabs.com/ssltest/analyze.html?d=voceagenda.app

**Score esperado**: A+ ✅

---

## 🔧 Troubleshooting

### Problema: Nginx não inicia

```bash
# Ver erro detalhado
sudo nginx -t

# Ver logs
sudo journalctl -u nginx -n 50
```

**Soluções comuns**:
- Verificar sintaxe do arquivo de configuração
- Verificar se porta 443 está disponível: `sudo netstat -tlnp | grep :443`
- Verificar se certificados SSL existem: `ls -la /etc/letsencrypt/live/voceagenda.app/`

### Problema: Headers não aparecem

```bash
# Verificar se configuração está ativa
sudo nginx -T | grep "add_header"

# Verificar se site está habilitado
ls -la /etc/nginx/sites-enabled/
```

**Solução**:
- Verificar se symlink existe
- Fazer reload do Nginx: `sudo systemctl reload nginx`
- Limpar cache do navegador

### Problema: Certificado SSL não encontrado

```bash
# Verificar certificados
sudo certbot certificates

# Gerar novo certificado
sudo certbot --nginx -d voceagenda.app -d www.voceagenda.app
```

### Problema: CSP bloqueia recursos

Se o site não carregar corretamente após adicionar CSP:

1. Abrir DevTools do navegador (F12)
2. Ver erros no Console
3. Ajustar CSP conforme necessário

**Exemplo de erro**:
```
Refused to load the script 'https://example.com/script.js' because it violates the following Content Security Policy directive: "script-src 'self'"
```

**Solução**: Adicionar `https://example.com` ao `script-src` no CSP

---

## 📊 Resultado Esperado

Após configurar corretamente:

| Teste | Score Antes | Score Depois |
|-------|-------------|--------------|
| Security Headers | B | A+ ✅ |
| SSL Labs | A+ | A+ ✅ |
| Mozilla Observatory | - | A+ ✅ |

---

## 🎯 Checklist Final

- [ ] Conectar ao servidor via SSH
- [ ] Criar backup da configuração atual
- [ ] Editar `/etc/nginx/sites-available/voceagenda.app`
- [ ] Adicionar security headers
- [ ] Criar symlink (se necessário)
- [ ] Testar configuração: `sudo nginx -t`
- [ ] Reload Nginx: `sudo systemctl reload nginx`
- [ ] Testar headers: `curl -I https://voceagenda.app`
- [ ] Verificar Security Headers: https://securityheaders.com
- [ ] Verificar SSL Labs: https://www.ssllabs.com/ssltest/
- [ ] Testar site no navegador
- [ ] Verificar que tudo funciona (login, agendamentos, pagamentos)

---

## ⚠️ Avisos Importantes

### Antes de Aplicar

1. **Backup**: Sempre faça backup antes de modificar configurações
2. **Teste**: Use `sudo nginx -t` antes de reload
3. **Horário**: Faça em horário de baixo tráfego (se possível)
4. **Monitoramento**: Monitore logs após aplicar

### Após Aplicar

1. **Teste completo**: Verifique todas as funcionalidades
2. **CSP**: Pode bloquear recursos não autorizados (isso é bom!)
3. **Cache**: Limpe cache do navegador para ver mudanças
4. **Usuários**: Peça feedback se algo não funcionar

### Rollback

Se algo der errado:

```bash
# Restaurar backup
sudo cp /etc/nginx/sites-available/voceagenda.app.backup.YYYYMMDD_HHMMSS /etc/nginx/sites-available/voceagenda.app

# Testar
sudo nginx -t

# Reload
sudo systemctl reload nginx
```

---

## 📚 Recursos Adicionais

### Documentação

- **Nginx Security Headers**: https://nginx.org/en/docs/http/ngx_http_headers_module.html
- **CSP Reference**: https://developer.mozilla.org/en-US/docs/Web/HTTP/CSP
- **Permissions Policy**: https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Permissions-Policy

### Ferramentas

- **Security Headers**: https://securityheaders.com
- **SSL Labs**: https://www.ssllabs.com/ssltest/
- **Mozilla Observatory**: https://observatory.mozilla.org
- **CSP Evaluator**: https://csp-evaluator.withgoogle.com

---

## 🎉 Resumo

**O que fizemos**:
1. Adicionamos Content-Security-Policy como HTTP header
2. Adicionamos Permissions-Policy
3. Configuramos todos os security headers recomendados
4. Mantivemos compatibilidade com Stripe, Supabase, Mercado Pago

**Benefícios**:
- ✅ Score A+ no Security Headers
- ✅ Proteção contra XSS (Cross-Site Scripting)
- ✅ Proteção contra clickjacking
- ✅ Proteção contra MIME sniffing
- ✅ Controle de features do navegador
- ✅ HSTS para forçar HTTPS

**Tempo estimado**: 15-30 minutos

---

**Criado em**: 22/02/2026
**Status**: 📋 Pronto para execução
**Complexidade**: Baixa
**Risco**: Baixo (com backup e testes)

