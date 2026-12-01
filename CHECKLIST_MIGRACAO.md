# ✅ Checklist de Migração: voceagenda.app

## 📋 Pré-Migração

- [ ] Backup completo do servidor
- [ ] Backup do banco de dados Supabase
- [ ] Backup dos arquivos da aplicação
- [ ] Documentar configurações atuais
- [ ] Testar em ambiente local
- [ ] Avisar usuários (se necessário)

---

## 🌐 Cloudflare - Configuração DNS

- [ ] Criar conta no Cloudflare (se não tiver)
- [ ] Adicionar domínio `voceagenda.app`
- [ ] Anotar nameservers fornecidos
- [ ] Atualizar nameservers no registrador do domínio
- [ ] Aguardar propagação DNS (1-24h)
- [ ] Verificar status: `dig voceagenda.app`

### DNS Records

- [ ] Record A: `@` → `[IP_SERVIDOR]` (Proxy ✅)
- [ ] Record A: `www` → `[IP_SERVIDOR]` (Proxy ✅)
- [ ] Record CNAME: `api` → `voceagenda.app` (Proxy ✅)
- [ ] Verificar todos os records estão com proxy ativado (nuvem laranja)

---

## 🔒 Cloudflare - SSL/TLS

- [ ] Modo SSL: **Full (strict)**
- [ ] Always Use HTTPS: ✅
- [ ] HTTP Strict Transport Security (HSTS): ✅
  - [ ] Max Age: 6 months
  - [ ] Include subdomains: Yes
  - [ ] Preload: Yes
- [ ] Minimum TLS Version: **1.2**
- [ ] Opportunistic Encryption: ✅
- [ ] TLS 1.3: ✅
- [ ] Automatic HTTPS Rewrites: ✅

---

## 📄 Cloudflare - Page Rules

- [ ] Rule 1: HTTP → HTTPS
  - URL: `http://*voceagenda.app/*`
  - Action: Always Use HTTPS

- [ ] Rule 2: www → non-www
  - URL: `www.voceagenda.app/*`
  - Action: Forwarding URL (301)
  - Destination: `https://voceagenda.app/$1`

- [ ] Rule 3: Redirect domínio antigo
  - URL: `*voceagenda.app/*`
  - Action: Forwarding URL (301)
  - Destination: `https://voceagenda.app/$1`

---

## 🛡️ Cloudflare - Firewall & Security

### Firewall Rules

- [ ] Rate Limiting configurado
- [ ] Block bad bots configurado
- [ ] (Opcional) Geo-blocking configurado

### Security Settings

- [ ] Security Level: **Medium** (ou High)
- [ ] Bot Fight Mode: ✅
- [ ] Challenge Passage: **30 minutes**
- [ ] Browser Integrity Check: ✅
- [ ] Privacy Pass Support: ✅

---

## ⚡ Cloudflare - Speed & Performance

- [ ] Auto Minify:
  - [ ] JavaScript: ✅
  - [ ] CSS: ✅
  - [ ] HTML: ✅
- [ ] Brotli: ✅
- [ ] Rocket Loader: ❌ (pode causar problemas com React)
- [ ] Mirage: ✅
- [ ] Polish: **Lossless**

---

## 🖥️ Servidor - Nginx

- [ ] Criar arquivo de configuração: `/etc/nginx/sites-available/voceagenda.app`
- [ ] Copiar configuração do guia
- [ ] Atualizar IP ranges do Cloudflare (set_real_ip_from)
- [ ] Criar symlink: `ln -s /etc/nginx/sites-available/voceagenda.app /etc/nginx/sites-enabled/`
- [ ] Testar configuração: `sudo nginx -t`
- [ ] Reload Nginx: `sudo systemctl reload nginx`

---

## 🔐 Servidor - SSL Certificate

- [ ] Instalar Certbot: `sudo apt install certbot python3-certbot-nginx`
- [ ] Gerar certificado: `sudo certbot --nginx -d voceagenda.app -d www.voceagenda.app`
- [ ] Verificar renovação automática: `sudo certbot renew --dry-run`
- [ ] Testar SSL: https://www.ssllabs.com/ssltest/

---

## 💻 Código - Atualizar Aplicação

### Executar Script

- [ ] Executar: `./migrate-domain.sh`
- [ ] Verificar output do script
- [ ] Corrigir erros se houver

### Arquivos Principais

- [ ] `.env` - Variáveis de ambiente
- [ ] `index.html` - Meta tags e CSP
- [ ] `public/manifest.json` - PWA manifest
- [ ] `public/robots.txt` - SEO
- [ ] `public/sitemap.xml` - Sitemap

### Build

- [ ] Executar: `npm run build`
- [ ] Verificar sem erros
- [ ] Deploy para servidor

---

## 🔗 Integrações - Atualizar Webhooks

### Stripe

- [ ] Acessar: https://dashboard.stripe.com
- [ ] Ir em: Developers > Webhooks
- [ ] Atualizar endpoint: `https://voceagenda.app/api/stripe/webhook`
- [ ] Atualizar Success URL: `https://voceagenda.app/subscription/success`
- [ ] Atualizar Cancel URL: `https://voceagenda.app/subscription/cancel`
- [ ] Testar webhook

### Mercado Pago

- [ ] Acessar dashboard Mercado Pago
- [ ] Ir em: Suas integrações > Webhooks
- [ ] Atualizar URL: `https://voceagenda.app/api/mercadopago/webhook`
- [ ] Atualizar Redirect URI: `https://voceagenda.app/mercadopago/callback`
- [ ] Testar webhook

### N8N

- [ ] Atualizar workflows (já feito pelo script)
- [ ] Verificar workflows principais:
  - [ ] Confirmação Agendamento WhatsApp
  - [ ] Lembrete de Agendamento
  - [ ] Criação Instância WhatsApp
- [ ] Testar execução dos workflows

### Supabase

- [ ] Acessar: https://supabase.com/dashboard
- [ ] Ir em: Settings > Edge Functions
- [ ] Atualizar secrets:
  - [ ] `APP_URL=https://voceagenda.app`
  - [ ] `WEBHOOK_URL=https://voceagenda.app/api/webhook`
- [ ] Redeploy functions se necessário

### Evolution API

- [ ] Atualizar webhooks das instâncias ativas
- [ ] Executar SQL:
  ```sql
  UPDATE whatsapp_connection 
  SET webhook_url = REPLACE(webhook_url, 'voceagenda.app', 'voceagenda.app')
  WHERE webhook_url LIKE '%voceagenda.app%';
  ```
- [ ] Verificar instâncias conectadas

---

## 🧪 Testes - Validação Completa

### Testes Básicos

- [ ] DNS propagado: `nslookup voceagenda.app`
- [ ] SSL ativo: Acessar `https://voceagenda.app` (cadeado verde)
- [ ] Redirect HTTP→HTTPS: `curl -I http://voceagenda.app`
- [ ] Redirect www→non-www: `curl -I https://www.voceagenda.app`
- [ ] Redirect domínio antigo: `curl -I https://voceagenda.app`
- [ ] Cloudflare Proxy ativo: `curl -I https://voceagenda.app | grep cf-ray`

### Testes de Segurança

- [ ] Security Headers: https://securityheaders.com
- [ ] SSL Labs: https://www.ssllabs.com/ssltest/
- [ ] Verificar HSTS: `curl -I https://voceagenda.app | grep -i strict`

### Testes de Funcionalidade

- [ ] **Login/Cadastro**:
  - [ ] Login com email/senha
  - [ ] Login com Google
  - [ ] Cadastro novo usuário
  - [ ] Recuperação de senha

- [ ] **Agendamentos**:
  - [ ] Criar agendamento
  - [ ] Visualizar agendamentos
  - [ ] Reagendar agendamento
  - [ ] Cancelar agendamento

- [ ] **WhatsApp**:
  - [ ] Conectar instância
  - [ ] Enviar mensagem teste
  - [ ] Receber confirmação
  - [ ] Verificar lembretes

- [ ] **Pagamentos**:
  - [ ] Acessar página de planos
  - [ ] Iniciar checkout (modo teste)
  - [ ] Processar pagamento teste
  - [ ] Verificar webhook recebido

- [ ] **PWA**:
  - [ ] Instalar no mobile
  - [ ] Funciona offline
  - [ ] Notificações (se aplicável)

### Testes de Performance

- [ ] Google PageSpeed Insights: https://pagespeed.web.dev
- [ ] GTmetrix: https://gtmetrix.com
- [ ] Cloudflare Speed Test: https://speed.cloudflare.com
- [ ] Tempo de carregamento < 3s
- [ ] Score > 90 no PageSpeed

---

## 📊 Monitoramento - Primeiras 24h

### Logs do Servidor

- [ ] Monitorar access log: `tail -f /var/log/nginx/access.log`
- [ ] Monitorar error log: `tail -f /var/log/nginx/error.log`
- [ ] Verificar sem erros 500/502/503

### Cloudflare Analytics

- [ ] Verificar tráfego
- [ ] Verificar requests
- [ ] Verificar bandwidth
- [ ] Verificar threats blocked

### Supabase

- [ ] Verificar logs de autenticação
- [ ] Verificar logs de database
- [ ] Verificar logs de edge functions
- [ ] Verificar sem erros

### N8N

- [ ] Verificar executions
- [ ] Verificar workflows ativos
- [ ] Verificar sem falhas

---

## 📢 Comunicação

- [ ] Atualizar Google Search Console
- [ ] Atualizar Google Analytics (se usar)
- [ ] Atualizar Facebook Business (se usar)
- [ ] Atualizar Instagram Bio
- [ ] Atualizar LinkedIn
- [ ] Atualizar materiais de marketing
- [ ] Enviar email aos usuários (se necessário)
- [ ] Postar nas redes sociais

---

## 📝 Documentação

- [ ] Atualizar README.md
- [ ] Atualizar documentação técnica
- [ ] Documentar problemas encontrados
- [ ] Documentar soluções aplicadas
- [ ] Criar post-mortem (se necessário)

---

## 🎯 Pós-Migração (Primeira Semana)

- [ ] Monitorar taxa de erro diariamente
- [ ] Verificar performance diariamente
- [ ] Coletar feedback de usuários
- [ ] Verificar SEO no Google Search Console
- [ ] Verificar posicionamento no Google
- [ ] Ajustar configurações se necessário

---

## 🔄 Rollback (Se Necessário)

### Preparação

- [ ] Manter backup acessível
- [ ] Documentar estado atual
- [ ] Ter plano B pronto

### Execução (Se necessário)

- [ ] Reverter DNS no Cloudflare
- [ ] Reverter Nginx
- [ ] Reverter código (.env)
- [ ] Reverter integrações
- [ ] Rebuild aplicação
- [ ] Testar funcionamento
- [ ] Comunicar usuários

---

## ✅ Conclusão

- [ ] Todos os testes passaram
- [ ] Sem erros críticos
- [ ] Performance adequada
- [ ] Usuários satisfeitos
- [ ] Documentação completa
- [ ] **Migração concluída com sucesso! 🎉**

---

## 📞 Contatos de Emergência

- **Cloudflare Support**: https://support.cloudflare.com
- **Supabase Support**: https://supabase.com/support
- **Stripe Support**: https://support.stripe.com
- **Mercado Pago**: https://www.mercadopago.com.br/developers/pt/support

---

**Data de Início**: ___/___/______
**Data de Conclusão**: ___/___/______
**Responsável**: _________________
**Status**: 🟡 Em Progresso / 🟢 Concluído / 🔴 Problemas
