# 🚀 Próximos Passos - Configuração Cloudflare

**Data**: 22 de fevereiro de 2026
**Domínio**: voceagenda.app

---

## ✅ O que já está configurado

- ✅ SSL/TLS no modo "Completo" (Full)
- ✅ DNS propagado (IP: 91.108.124.160)
- ✅ Certificado SSL válido
- ✅ Código migrado para novo domínio

---

## 🎯 Próximas Configurações (em ordem de prioridade)

### 1️⃣ PRIORIDADE ALTA: Page Rules (Redirects)

**Por que é importante**: Garante que todos os acessos sejam redirecionados corretamente (HTTP→HTTPS, www→non-www, domínio antigo→novo)

**Como fazer**:

1. No Cloudflare Dashboard, vá em: `Rules` > `Page Rules`
2. Clique em `Create Page Rule`
3. Crie as 3 regras abaixo (nessa ordem):

#### Rule 1: HTTP → HTTPS
```
URL Pattern: http://*voceagenda.app/*
Setting: Always Use HTTPS
```
👉 **Use o modelo**: "Redirecionar de HTTP para HTTPS"

#### Rule 2: www → non-www
```
URL Pattern: www.voceagenda.app/*
Setting: Forwarding URL
Status Code: 301 - Permanent Redirect
Destination URL: https://voceagenda.app/$1
```
👉 **Use o modelo**: "Redirecionar de WWW para raiz"

#### Rule 3: Domínio antigo → novo
```
URL Pattern: *agendalivre.ab7digital.com.br/*
Setting: Forwarding URL
Status Code: 301 - Permanent Redirect
Destination URL: https://voceagenda.app/$1
```
👉 **Use o modelo**: "Redirecionar para um domínio diferente"

**Testar após criar**:
```bash
# Testar HTTP → HTTPS
curl -I http://voceagenda.app

# Testar www → non-www
curl -I https://www.voceagenda.app

# Testar domínio antigo
curl -I https://agendalivre.ab7digital.com.br
```

---

### 2️⃣ PRIORIDADE ALTA: SSL/TLS - Configurações Adicionais

**Por que é importante**: Força HTTPS em todas as conexões e adiciona camadas extras de segurança

**Como fazer**:

1. No Cloudflare Dashboard, vá em: `SSL/TLS` > `Edge Certificates`
2. Ative as seguintes opções:

#### Always Use HTTPS
- ✅ **Ativar**: Força todas as requisições HTTP para HTTPS
- Localização: `SSL/TLS` > `Edge Certificates` > `Always Use HTTPS`

#### HTTP Strict Transport Security (HSTS)
- ✅ **Ativar** com as seguintes configurações:
  - **Max Age**: 6 months (15552000 segundos)
  - **Include subdomains**: ✅ Yes
  - **Preload**: ✅ Yes
  - **No-Sniff Header**: ✅ Yes
- Localização: `SSL/TLS` > `Edge Certificates` > `HTTP Strict Transport Security (HSTS)`

⚠️ **IMPORTANTE**: HSTS é irreversível por 6 meses! Só ative após confirmar que tudo está funcionando com HTTPS.

#### Minimum TLS Version
- Selecione: **TLS 1.2** (ou superior)
- Localização: `SSL/TLS` > `Edge Certificates` > `Minimum TLS Version`

#### TLS 1.3
- ✅ **Ativar**: Usa a versão mais recente e segura do TLS
- Localização: `SSL/TLS` > `Edge Certificates` > `TLS 1.3`

#### Automatic HTTPS Rewrites
- ✅ **Ativar**: Reescreve automaticamente URLs HTTP para HTTPS
- Localização: `SSL/TLS` > `Edge Certificates` > `Automatic HTTPS Rewrites`

#### Opportunistic Encryption
- ✅ **Ativar**: Permite criptografia oportunística
- Localização: `SSL/TLS` > `Edge Certificates` > `Opportunistic Encryption`

---

### 3️⃣ PRIORIDADE MÉDIA: DNS Records (Verificar Proxy)

**Por que é importante**: O proxy do Cloudflare (nuvem laranja) ativa proteção DDoS, cache e otimizações

**Como fazer**:

1. No Cloudflare Dashboard, vá em: `DNS` > `Records`
2. Verifique se os seguintes records existem e têm o proxy ativado:

| Type | Name | Content | Proxy Status |
|------|------|---------|--------------|
| A | @ | 91.108.124.160 | 🟠 Proxied (nuvem laranja) |
| A | www | 91.108.124.160 | 🟠 Proxied (nuvem laranja) |
| CNAME | api | voceagenda.app | 🟠 Proxied (nuvem laranja) |

**Como ativar o proxy**:
- Clique no ícone de nuvem ao lado de cada record
- 🟠 Nuvem laranja = Proxy ativado ✅
- ⚪ Nuvem cinza = DNS only (sem proxy)

---

### 4️⃣ PRIORIDADE MÉDIA: Security Settings

**Por que é importante**: Adiciona proteção contra bots, ataques e tráfego malicioso

**Como fazer**:

1. No Cloudflare Dashboard, vá em: `Security` > `Settings`
2. Configure:

#### Security Level
- Selecione: **Medium** (ou High para mais proteção)
- Recomendado: Medium (bom equilíbrio entre segurança e usabilidade)

#### Bot Fight Mode
- ✅ **Ativar**: Bloqueia bots maliciosos automaticamente
- Gratuito no plano Free

#### Challenge Passage
- Selecione: **30 minutes**
- Usuários que passam no desafio não precisam fazer novamente por 30 minutos

#### Browser Integrity Check
- ✅ **Ativar**: Verifica se o navegador é legítimo

#### Privacy Pass Support
- ✅ **Ativar**: Permite tokens de privacidade

---

### 5️⃣ PRIORIDADE BAIXA: Speed & Performance

**Por que é importante**: Melhora velocidade de carregamento e experiência do usuário

**Como fazer**:

1. No Cloudflare Dashboard, vá em: `Speed` > `Optimization`

#### Auto Minify
- ✅ **JavaScript**: Ativar
- ✅ **CSS**: Ativar
- ✅ **HTML**: Ativar

#### Brotli
- ✅ **Ativar**: Compressão melhor que Gzip

#### Rocket Loader
- ❌ **DESATIVAR**: Pode causar problemas com React/Vite

#### Mirage
- ✅ **Ativar**: Otimiza carregamento de imagens

#### Polish
- Selecione: **Lossless** (compressão sem perda de qualidade)

---

### 6️⃣ OPCIONAL: Firewall Rules

**Por que é importante**: Proteção adicional contra ataques e abuso

**Como fazer**:

1. No Cloudflare Dashboard, vá em: `Security` > `WAF` > `Firewall Rules`
2. Clique em `Create Firewall Rule`

#### Rule 1: Rate Limiting (Proteção contra abuso)
```
Rule name: Rate Limiting API
Field: Requests
Operator: greater than
Value: 100 requests per 10 minutes
Action: Challenge (CAPTCHA)
```

#### Rule 2: Block Bad Bots
```
Rule name: Block Bad Bots
Field: Known Bots
Operator: equals
Value: Bad Bots
Action: Block
```

⚠️ **Nota**: Firewall Rules podem ter limite no plano Free. Priorize Rate Limiting.

---

## 📋 Checklist Rápido

Marque conforme for completando:

### Prioridade Alta (Fazer AGORA)
- [ ] Page Rule 1: HTTP → HTTPS
- [ ] Page Rule 2: www → non-www
- [ ] Page Rule 3: Domínio antigo → novo
- [ ] Always Use HTTPS
- [ ] TLS 1.3
- [ ] Automatic HTTPS Rewrites

### Prioridade Média (Fazer HOJE)
- [ ] HSTS (⚠️ só após testar tudo)
- [ ] Minimum TLS Version: 1.2
- [ ] Opportunistic Encryption
- [ ] Verificar DNS Records (proxy ativado)
- [ ] Security Level: Medium
- [ ] Bot Fight Mode
- [ ] Browser Integrity Check

### Prioridade Baixa (Fazer ESTA SEMANA)
- [ ] Auto Minify (JS, CSS, HTML)
- [ ] Brotli
- [ ] Mirage
- [ ] Polish: Lossless
- [ ] Firewall Rules (opcional)

---

## 🧪 Testes Após Configurações

Execute estes comandos para validar:

```bash
# 1. Testar redirects
curl -I http://voceagenda.app
curl -I https://www.voceagenda.app
curl -I https://agendalivre.ab7digital.com.br

# 2. Verificar HTTPS forçado
curl -I https://voceagenda.app | grep -i "strict-transport-security"

# 3. Verificar Cloudflare ativo
curl -I https://voceagenda.app | grep -i "cf-ray"

# 4. Testar SSL
echo | openssl s_client -connect voceagenda.app:443 -servername voceagenda.app 2>/dev/null | openssl x509 -noout -dates
```

**Testes Online**:
- SSL Labs: https://www.ssllabs.com/ssltest/analyze.html?d=voceagenda.app
- Security Headers: https://securityheaders.com/?q=voceagenda.app
- PageSpeed: https://pagespeed.web.dev/?url=https://voceagenda.app

---

## ⚠️ Avisos Importantes

### HSTS (HTTP Strict Transport Security)
- ⚠️ **NÃO ATIVE HSTS** até ter certeza que tudo está funcionando com HTTPS
- Uma vez ativado, não pode ser desativado por 6 meses
- Teste tudo antes: login, agendamentos, pagamentos, WhatsApp
- Só ative HSTS como ÚLTIMO passo

### Page Rules
- Ordem importa! Crie na ordem especificada (1, 2, 3)
- Use redirect 301 (permanente) para SEO
- Teste cada redirect após criar

### Proxy (Nuvem Laranja)
- Sempre ative proxy nos records principais (@, www, api)
- Não ative proxy em records de verificação (TXT)
- Proxy ativado = Proteção DDoS + Cache + Otimizações

---

## 📞 Precisa de Ajuda?

Se encontrar problemas:

1. **Verifique os logs**: `COMANDOS_UTEIS_MIGRACAO.md`
2. **Consulte o guia completo**: `MIGRACAO_DOMINIO_CLOUDFLARE.md`
3. **Checklist detalhado**: `CHECKLIST_MIGRACAO.md`
4. **Suporte Cloudflare**: https://support.cloudflare.com

---

## 🎯 Próximo Passo Recomendado

**COMECE AGORA**: Configure as Page Rules (Redirects)

1. Acesse Cloudflare Dashboard
2. Vá em `Rules` > `Page Rules`
3. Crie as 3 regras usando os modelos disponíveis
4. Teste os redirects com os comandos curl acima

Isso garantirá que todos os acessos sejam redirecionados corretamente! 🚀

---

**Status**: 📋 Aguardando configuração
**Tempo estimado**: 30-60 minutos
**Dificuldade**: Fácil (interface visual do Cloudflare)
