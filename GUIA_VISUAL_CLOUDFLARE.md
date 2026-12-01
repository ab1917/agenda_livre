# 📸 Guia Visual - Configuração Cloudflare

**Domínio**: voceagenda.app
**Objetivo**: Configurar Page Rules, SSL/TLS e Security

---

## 🎯 PASSO 1: Page Rules (Redirects)

### Acessar Page Rules

1. Login no Cloudflare: https://dash.cloudflare.com
2. Selecione o domínio: **voceagenda.app**
3. No menu lateral esquerdo, clique em: **Rules**
4. Clique em: **Page Rules**

### Criar Rule 1: HTTP → HTTPS

1. Clique no botão: **Create Page Rule**
2. Você verá uma lista de modelos (templates)
3. Procure e clique em: **"Redirecionar de HTTP para HTTPS"**
4. O modelo já vem pré-configurado:
   ```
   URL: http://*voceagenda.app/*
   Setting: Always Use HTTPS
   ```
5. Clique em: **Save and Deploy**

**O que você verá**:
```
┌─────────────────────────────────────────────────┐
│ Create Page Rule                                │
├─────────────────────────────────────────────────┤
│ If the URL matches:                             │
│ http://*voceagenda.app/*                        │
│                                                 │
│ Then the settings are:                          │
│ Always Use HTTPS                                │
│                                                 │
│ [Cancel]              [Save and Deploy]         │
└─────────────────────────────────────────────────┘
```

### Criar Rule 2: www → non-www

1. Clique novamente em: **Create Page Rule**
2. Procure e clique em: **"Redirecionar de WWW para raiz"**
3. O modelo já vem pré-configurado:
   ```
   URL: www.voceagenda.app/*
   Setting: Forwarding URL
   Status Code: 301 - Permanent Redirect
   Destination: https://voceagenda.app/$1
   ```
4. Clique em: **Save and Deploy**

**O que você verá**:
```
┌─────────────────────────────────────────────────┐
│ Create Page Rule                                │
├─────────────────────────────────────────────────┤
│ If the URL matches:                             │
│ www.voceagenda.app/*                            │
│                                                 │
│ Then the settings are:                          │
│ Forwarding URL                                  │
│ Status Code: 301 - Permanent Redirect           │
│ Destination URL: https://voceagenda.app/$1      │
│                                                 │
│ [Cancel]              [Save and Deploy]         │
└─────────────────────────────────────────────────┘
```

### Criar Rule 3: Domínio antigo → novo

1. Clique novamente em: **Create Page Rule**
2. Procure e clique em: **"Redirecionar para um domínio diferente"**
3. Modifique o modelo:
   ```
   URL: *agendalivre.ab7digital.com.br/*
   Setting: Forwarding URL
   Status Code: 301 - Permanent Redirect
   Destination: https://voceagenda.app/$1
   ```
4. Clique em: **Save and Deploy**

**O que você verá**:
```
┌─────────────────────────────────────────────────┐
│ Create Page Rule                                │
├─────────────────────────────────────────────────┤
│ If the URL matches:                             │
│ *agendalivre.ab7digital.com.br/*                │
│                                                 │
│ Then the settings are:                          │
│ Forwarding URL                                  │
│ Status Code: 301 - Permanent Redirect           │
│ Destination URL: https://voceagenda.app/$1      │
│                                                 │
│ [Cancel]              [Save and Deploy]         │
└─────────────────────────────────────────────────┘
```

### Resultado Final

Você verá 3 regras na lista:

```
┌────────────────────────────────────────────────────────────┐
│ Page Rules                                                 │
├────────────────────────────────────────────────────────────┤
│ Priority │ URL Pattern                      │ Status       │
├──────────┼──────────────────────────────────┼──────────────┤
│    1     │ http://*voceagenda.app/*         │ Active ✅    │
│    2     │ www.voceagenda.app/*             │ Active ✅    │
│    3     │ *agendalivre.ab7digital.com.br/* │ Active ✅    │
└────────────────────────────────────────────────────────────┘
```

---

## 🔒 PASSO 2: SSL/TLS - Configurações Adicionais

### Acessar SSL/TLS

1. No menu lateral esquerdo, clique em: **SSL/TLS**
2. Clique em: **Edge Certificates**

### Ativar Always Use HTTPS

1. Procure a opção: **Always Use HTTPS**
2. Clique no toggle para ativar (deve ficar azul/verde)

**O que você verá**:
```
┌─────────────────────────────────────────────────┐
│ Always Use HTTPS                                │
│ Redirect all requests with scheme "http" to     │
│ "https". This applies to all http requests to   │
│ the zone.                                       │
│                                                 │
│ [Toggle: ON ✅]                                 │
└─────────────────────────────────────────────────┘
```

### Ativar TLS 1.3

1. Procure a opção: **TLS 1.3**
2. Clique no toggle para ativar

**O que você verá**:
```
┌─────────────────────────────────────────────────┐
│ TLS 1.3                                         │
│ Enable TLS 1.3 for improved performance and     │
│ security.                                       │
│                                                 │
│ [Toggle: ON ✅]                                 │
└─────────────────────────────────────────────────┘
```

### Ativar Automatic HTTPS Rewrites

1. Procure a opção: **Automatic HTTPS Rewrites**
2. Clique no toggle para ativar

**O que você verá**:
```
┌─────────────────────────────────────────────────┐
│ Automatic HTTPS Rewrites                        │
│ Automatically rewrite insecure URLs to secure   │
│ URLs.                                           │
│                                                 │
│ [Toggle: ON ✅]                                 │
└─────────────────────────────────────────────────┘
```

### Configurar Minimum TLS Version

1. Procure a opção: **Minimum TLS Version**
2. Clique no dropdown
3. Selecione: **TLS 1.2**

**O que você verá**:
```
┌─────────────────────────────────────────────────┐
│ Minimum TLS Version                             │
│ Only allow HTTPS connections from visitors that │
│ support the selected TLS protocol version or    │
│ newer.                                          │
│                                                 │
│ [Dropdown: TLS 1.2 ▼]                           │
│   - TLS 1.0                                     │
│   - TLS 1.1                                     │
│   - TLS 1.2 ✅                                  │
│   - TLS 1.3                                     │
└─────────────────────────────────────────────────┘
```

### Ativar Opportunistic Encryption

1. Procure a opção: **Opportunistic Encryption**
2. Clique no toggle para ativar

**O que você verá**:
```
┌─────────────────────────────────────────────────┐
│ Opportunistic Encryption                        │
│ Allow browsers to benefit from the improved     │
│ performance of HTTP/2 by letting them know that │
│ your site is available over an encrypted        │
│ connection.                                     │
│                                                 │
│ [Toggle: ON ✅]                                 │
└─────────────────────────────────────────────────┘
```

### ⚠️ HSTS (Fazer por ÚLTIMO)

**NÃO ATIVE AGORA!** Só ative após testar tudo funcionando.

Quando estiver pronto:

1. Procure a opção: **HTTP Strict Transport Security (HSTS)**
2. Clique em: **Enable HSTS**
3. Configure:
   - **Max Age**: 6 months (15552000)
   - **Include subdomains**: ✅ Yes
   - **Preload**: ✅ Yes
   - **No-Sniff Header**: ✅ Yes
4. Leia o aviso de segurança
5. Digite: **I understand** (se solicitado)
6. Clique em: **Save**

**O que você verá**:
```
┌─────────────────────────────────────────────────┐
│ HTTP Strict Transport Security (HSTS)           │
│                                                 │
│ ⚠️ WARNING: HSTS is irreversible!               │
│                                                 │
│ Max Age: [15552000] seconds (6 months)          │
│ Include subdomains: [✅]                        │
│ Preload: [✅]                                   │
│ No-Sniff Header: [✅]                           │
│                                                 │
│ Type "I understand" to confirm:                 │
│ [________________]                              │
│                                                 │
│ [Cancel]                        [Save]          │
└─────────────────────────────────────────────────┘
```

---

## 🛡️ PASSO 3: Security Settings

### Acessar Security

1. No menu lateral esquerdo, clique em: **Security**
2. Clique em: **Settings**

### Configurar Security Level

1. Procure a opção: **Security Level**
2. Selecione: **Medium**

**O que você verá**:
```
┌─────────────────────────────────────────────────┐
│ Security Level                                  │
│ Choose the security level for your site.        │
│                                                 │
│ ○ Essentially Off                               │
│ ○ Low                                           │
│ ● Medium ✅ (Recommended)                       │
│ ○ High                                          │
│ ○ I'm Under Attack!                             │
└─────────────────────────────────────────────────┘
```

### Ativar Bot Fight Mode

1. Procure a opção: **Bot Fight Mode**
2. Clique no toggle para ativar

**O que você verá**:
```
┌─────────────────────────────────────────────────┐
│ Bot Fight Mode                                  │
│ Cloudflare will use various signals to detect   │
│ and mitigate automated traffic.                 │
│                                                 │
│ [Toggle: ON ✅]                                 │
└─────────────────────────────────────────────────┘
```

### Configurar Challenge Passage

1. Procure a opção: **Challenge Passage**
2. Selecione: **30 minutes**

**O que você verá**:
```
┌─────────────────────────────────────────────────┐
│ Challenge Passage                               │
│ Specify how long a visitor who passed a         │
│ challenge should be able to access your site    │
│ before being challenged again.                  │
│                                                 │
│ [Dropdown: 30 minutes ▼]                        │
│   - 5 minutes                                   │
│   - 15 minutes                                  │
│   - 30 minutes ✅                               │
│   - 1 hour                                      │
│   - 2 hours                                     │
└─────────────────────────────────────────────────┘
```

### Ativar Browser Integrity Check

1. Procure a opção: **Browser Integrity Check**
2. Clique no toggle para ativar

**O que você verá**:
```
┌─────────────────────────────────────────────────┐
│ Browser Integrity Check                         │
│ Evaluate HTTP headers from your visitors        │
│ browser for threats.                            │
│                                                 │
│ [Toggle: ON ✅]                                 │
└─────────────────────────────────────────────────┘
```

---

## ⚡ PASSO 4: Speed & Performance

### Acessar Speed

1. No menu lateral esquerdo, clique em: **Speed**
2. Clique em: **Optimization**

### Ativar Auto Minify

1. Procure a opção: **Auto Minify**
2. Marque as 3 checkboxes:
   - ✅ JavaScript
   - ✅ CSS
   - ✅ HTML

**O que você verá**:
```
┌─────────────────────────────────────────────────┐
│ Auto Minify                                     │
│ Reduce the file size of source code on your    │
│ website.                                        │
│                                                 │
│ ☑ JavaScript                                    │
│ ☑ CSS                                           │
│ ☑ HTML                                          │
└─────────────────────────────────────────────────┘
```

### Ativar Brotli

1. Procure a opção: **Brotli**
2. Clique no toggle para ativar

**O que você verá**:
```
┌─────────────────────────────────────────────────┐
│ Brotli                                          │
│ Speed up page load times for your visitor's    │
│ HTTPS traffic by applying Brotli compression.   │
│                                                 │
│ [Toggle: ON ✅]                                 │
└─────────────────────────────────────────────────┘
```

### Desativar Rocket Loader

1. Procure a opção: **Rocket Loader**
2. Certifique-se que está DESATIVADO (toggle OFF)

**O que você verá**:
```
┌─────────────────────────────────────────────────┐
│ Rocket Loader                                   │
│ Improve the paint time for pages that include   │
│ JavaScript.                                     │
│                                                 │
│ [Toggle: OFF ❌] (Recomendado para React)      │
└─────────────────────────────────────────────────┘
```

### Ativar Mirage

1. Procure a opção: **Mirage**
2. Clique no toggle para ativar (se disponível no seu plano)

**O que você verá**:
```
┌─────────────────────────────────────────────────┐
│ Mirage                                          │
│ Optimize image loading for your visitors on     │
│ mobile devices.                                 │
│                                                 │
│ [Toggle: ON ✅]                                 │
└─────────────────────────────────────────────────┘
```

---

## 🌐 PASSO 5: Verificar DNS Records

### Acessar DNS

1. No menu lateral esquerdo, clique em: **DNS**
2. Clique em: **Records**

### Verificar Proxy Ativado

Você deve ver algo assim:

```
┌──────────────────────────────────────────────────────────────────┐
│ DNS Records                                                      │
├──────┬──────┬────────────────────┬──────────────┬────────────────┤
│ Type │ Name │ Content            │ Proxy status │ TTL            │
├──────┼──────┼────────────────────┼──────────────┼────────────────┤
│ A    │ @    │ 91.108.124.160     │ 🟠 Proxied   │ Auto           │
│ A    │ www  │ 91.108.124.160     │ 🟠 Proxied   │ Auto           │
│ CNAME│ api  │ voceagenda.app     │ 🟠 Proxied   │ Auto           │
└──────┴──────┴────────────────────┴──────────────┴────────────────┘
```

**Importante**:
- 🟠 **Nuvem laranja** = Proxy ativado ✅
- ⚪ **Nuvem cinza** = DNS only (sem proxy)

Se algum record estiver com nuvem cinza, clique nele para ativar o proxy.

---

## ✅ Checklist Visual

Marque conforme for completando:

### Page Rules
- [ ] Rule 1: HTTP → HTTPS (Active ✅)
- [ ] Rule 2: www → non-www (Active ✅)
- [ ] Rule 3: Domínio antigo → novo (Active ✅)

### SSL/TLS
- [ ] Always Use HTTPS (ON ✅)
- [ ] TLS 1.3 (ON ✅)
- [ ] Automatic HTTPS Rewrites (ON ✅)
- [ ] Minimum TLS Version: 1.2 ✅
- [ ] Opportunistic Encryption (ON ✅)
- [ ] HSTS (⚠️ Fazer por ÚLTIMO)

### Security
- [ ] Security Level: Medium ✅
- [ ] Bot Fight Mode (ON ✅)
- [ ] Challenge Passage: 30 minutes ✅
- [ ] Browser Integrity Check (ON ✅)

### Speed
- [ ] Auto Minify: JS, CSS, HTML ✅
- [ ] Brotli (ON ✅)
- [ ] Rocket Loader (OFF ❌)
- [ ] Mirage (ON ✅)

### DNS
- [ ] Record @ (Proxy 🟠)
- [ ] Record www (Proxy 🟠)
- [ ] Record api (Proxy 🟠)

---

## 🧪 Testar Configurações

Após completar, execute no terminal:

```bash
# 1. Testar redirects
curl -I http://voceagenda.app
# Deve retornar: 301 Moved Permanently
# Location: https://voceagenda.app/

curl -I https://www.voceagenda.app
# Deve retornar: 301 Moved Permanently
# Location: https://voceagenda.app/

# 2. Verificar HTTPS forçado
curl -I https://voceagenda.app | grep -i "strict-transport-security"
# Deve aparecer se HSTS estiver ativo

# 3. Verificar Cloudflare
curl -I https://voceagenda.app | grep -i "cf-ray"
# Deve retornar: cf-ray: [ID]
```

---

## 🎯 Ordem Recomendada

1. **PRIMEIRO**: Page Rules (Redirects)
2. **SEGUNDO**: SSL/TLS (exceto HSTS)
3. **TERCEIRO**: Security Settings
4. **QUARTO**: Speed & Performance
5. **QUINTO**: Verificar DNS
6. **POR ÚLTIMO**: HSTS (após testar tudo)

---

## 📞 Precisa de Ajuda?

Se não encontrar alguma opção:
- Verifique se está no domínio correto (voceagenda.app)
- Algumas opções podem estar em locais diferentes dependendo do plano
- Consulte: https://support.cloudflare.com

---

**Tempo estimado**: 30-60 minutos
**Dificuldade**: Fácil (interface visual)
**Status**: 📋 Pronto para executar
