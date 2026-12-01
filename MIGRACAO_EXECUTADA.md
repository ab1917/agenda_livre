# ✅ Migração de Domínio Executada

**Data**: 22 de fevereiro de 2026
**Status**: Código migrado com sucesso ✅
**Domínio Antigo**: `agendalivre.ab7digital.com.br`
**Domínio Novo**: `voceagenda.app`

---

## 📦 O Que Foi Feito

### 1. Código Atualizado ✅

Todos os arquivos do código foram atualizados automaticamente pelo script `migrate-domain.sh`:

- ✅ Arquivos TypeScript/React em `src/`
- ✅ Arquivos de configuração (`.env`, `index.html`, `manifest.json`)
- ✅ Workflows N8N em `n8n/`
- ✅ Arquivos públicos em `public/`
- ✅ Build executado com sucesso

### 2. Backup Criado ✅

- ✅ Backup do `.env` criado: `.env.backup.[timestamp]`

### 3. Verificações Realizadas ✅

- ✅ DNS configurado e propagado (IP: 91.108.124.160)
- ✅ Certificado SSL válido
- ✅ Build sem erros

---

## 🚀 Próximos Passos (MANUAL)

### PARTE 1: Cloudflare (CRÍTICO)

#### 1.1. Adicionar Domínio ao Cloudflare

1. Acessar: https://dash.cloudflare.com
2. Clicar em "Add a Site"
3. Inserir: `voceagenda.app`
4. Selecionar plano (Free ou Pro)
5. Anotar os nameservers fornecidos

#### 1.2. Atualizar Nameservers no Registrador

1. Ir ao registrador do domínio (Registro.br, GoDaddy, etc)
2. Substituir nameservers pelos da Cloudflare
3. Aguardar propagação (1-24h)

#### 1.3. Configurar DNS Records

Criar os seguintes records no Cloudflare:

```
Type    Name    Content              Proxy   TTL
----    ----    -------              -----   ---
A       @       91.108.124.160       ✅      Auto
A       www     91.108.124.160       ✅      Auto
CNAME   api     voceagenda.app       ✅      Auto
```

**IMPORTANTE**: Ativar proxy (nuvem laranja) em todos os records!

#### 1.4. Configurar SSL/TLS

1. Ir em `SSL/TLS` > `Overview`
2. Selecionar: **Full (strict)**
3. Ir em `SSL/TLS` > `Edge Certificates`
4. Ativar:
   - ✅ Always Use HTTPS
   - ✅ HTTP Strict Transport Security (HSTS)
   - ✅ Minimum TLS Version: 1.2
   - ✅ TLS 1.3
   - ✅ Automatic HTTPS Rewrites

#### 1.5. Configurar Page Rules

**Rule 1: HTTP → HTTPS**
```
URL: http://*voceagenda.app/*
Action: Always Use HTTPS
```

**Rule 2: www → non-www**
```
URL: www.voceagenda.app/*
Action: Forwarding URL (301)
Destination: https://voceagenda.app/$1
```

**Rule 3: Redirect domínio antigo**
```
URL: *agendalivre.ab7digital.com.br/*
Action: Forwarding URL (301)
Destination: https://voceagenda.app/$1
```

#### 1.6. Configurar Security

1. Security Level: **Medium**
2. Bot Fight Mode: ✅
3. Browser Integrity Check: ✅

#### 1.7. Configurar Speed

1. Auto Minify: ✅ JS, CSS, HTML
2. Brotli: ✅
3. Rocket Loader: ❌ (pode causar problemas com React)

---

### PARTE 2: Servidor (CRÍTICO)

#### 2.1. Criar Configuração Nginx

```bash
sudo nano /etc/nginx/sites-available/voceagenda.app
```

Copiar a configuração completa do arquivo `MIGRACAO_DOMINIO_CLOUDFLARE.md` (Parte 2.1)

#### 2.2. Ativar Configuração

```bash
sudo ln -s /etc/nginx/sites-available/voceagenda.app /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

#### 2.3. Gerar Certificado SSL

```bash
sudo certbot --nginx -d voceagenda.app -d www.voceagenda.app
```

---

### PARTE 3: Integrações (IMPORTANTE)

#### 3.1. Stripe

1. Acessar: https://dashboard.stripe.com
2. Ir em: `Developers` > `Webhooks`
3. Atualizar endpoint:
   - De: `https://agendalivre.ab7digital.com.br/api/stripe/webhook`
   - Para: `https://voceagenda.app/api/stripe/webhook`
4. Atualizar URLs de retorno:
   - Success: `https://voceagenda.app/subscription/success`
   - Cancel: `https://voceagenda.app/subscription/cancel`

#### 3.2. Mercado Pago

1. Acessar dashboard Mercado Pago
2. Ir em: `Suas integrações` > `Webhooks`
3. Atualizar URL:
   - De: `https://agendalivre.ab7digital.com.br/api/mercadopago/webhook`
   - Para: `https://voceagenda.app/api/mercadopago/webhook`
4. Atualizar Redirect URI:
   - `https://voceagenda.app/mercadopago/callback`

#### 3.3. N8N Workflows

Os workflows já foram atualizados automaticamente pelo script. Verificar:

1. Acessar: https://n8n.ab7digital.com.br
2. Verificar workflows:
   - Confirmação Agendamento WhatsApp
   - Lembrete de Agendamento
   - Criação Instância WhatsApp
3. Testar execução

#### 3.4. Supabase Edge Functions

```bash
# Atualizar secrets
supabase secrets set APP_URL=https://voceagenda.app
supabase secrets set WEBHOOK_URL=https://voceagenda.app/api/webhook
```

#### 3.5. Evolution API

Atualizar webhooks das instâncias WhatsApp:

```sql
UPDATE whatsapp_connection 
SET webhook_url = REPLACE(webhook_url, 'agendalivre.ab7digital.com.br', 'voceagenda.app')
WHERE webhook_url LIKE '%agendalivre.ab7digital.com.br%';
```

---

### PARTE 4: Deploy (CRÍTICO)

#### 4.1. Deploy do Build

```bash
# O build já foi gerado em dist/
# Copiar para o servidor web
sudo cp -r dist/* /var/www/voceagenda.app/
sudo chown -R www-data:www-data /var/www/voceagenda.app/
```

---

### PARTE 5: Testes (OBRIGATÓRIO)

#### 5.1. Testes Básicos

```bash
# DNS
dig voceagenda.app

# SSL
curl -I https://voceagenda.app

# Redirects
curl -I http://voceagenda.app
curl -I https://www.voceagenda.app
curl -I https://agendalivre.ab7digital.com.br

# Cloudflare
curl -I https://voceagenda.app | grep cf-ray
```

#### 5.2. Testes de Funcionalidade

- [ ] Acessar `https://voceagenda.app`
- [ ] Login/Cadastro funciona
- [ ] Criar agendamento
- [ ] Reagendar agendamento
- [ ] Cancelar agendamento
- [ ] WhatsApp envia mensagens
- [ ] Pagamentos funcionam (modo teste)
- [ ] PWA instala no mobile

#### 5.3. Testes de Segurança

- [ ] Security Headers: https://securityheaders.com
- [ ] SSL Labs: https://www.ssllabs.com/ssltest/
- [ ] PageSpeed: https://pagespeed.web.dev

---

## 📊 Checklist de Execução

### Cloudflare
- [ ] Domínio adicionado
- [ ] Nameservers atualizados
- [ ] DNS records criados
- [ ] Proxy ativado (nuvem laranja)
- [ ] SSL/TLS configurado (Full strict)
- [ ] Page Rules criadas
- [ ] Security configurado
- [ ] Speed otimizado

### Servidor
- [ ] Nginx configurado
- [ ] Certificado SSL gerado
- [ ] Build deployado

### Integrações
- [ ] Stripe webhooks atualizados
- [ ] Mercado Pago webhooks atualizados
- [ ] N8N workflows verificados
- [ ] Supabase secrets atualizados
- [ ] Evolution API webhooks atualizados

### Testes
- [ ] DNS propagado
- [ ] SSL válido
- [ ] Redirects funcionando
- [ ] Login funciona
- [ ] Agendamentos funcionam
- [ ] WhatsApp funciona
- [ ] Pagamentos funcionam

---

## 🔄 Rollback (Se Necessário)

Se algo der errado:

1. **Reverter DNS no Cloudflare**
   - Apontar de volta para IP antigo
   
2. **Reverter Nginx**
   ```bash
   sudo rm /etc/nginx/sites-enabled/voceagenda.app
   sudo systemctl reload nginx
   ```

3. **Reverter .env**
   ```bash
   cp .env.backup.[timestamp] .env
   npm run build
   ```

---

## 📚 Documentação Completa

Para detalhes completos, consulte:
- `MIGRACAO_DOMINIO_CLOUDFLARE.md` - Guia completo
- `CHECKLIST_MIGRACAO.md` - Checklist detalhado
- `COMANDOS_UTEIS_MIGRACAO.md` - Comandos úteis

---

## 📞 Suporte

Em caso de problemas:
- Cloudflare: https://support.cloudflare.com
- Supabase: https://supabase.com/support
- Stripe: https://support.stripe.com

---

**Status Atual**: ✅ Código migrado, aguardando configuração de infraestrutura
**Próximo Passo**: Configurar Cloudflare DNS
**Tempo Estimado**: 2-4 horas (incluindo propagação DNS)
