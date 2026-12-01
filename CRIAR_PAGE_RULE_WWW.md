# 📝 Guia Passo a Passo - Criar Page Rule www → non-www

**Objetivo**: Redirecionar `https://www.voceagenda.app` para `https://voceagenda.app`
**Tempo estimado**: 2-3 minutos
**Dificuldade**: Fácil

---

## 🎯 Passo 1: Acessar o Cloudflare Dashboard

1. Abra seu navegador
2. Acesse: **https://dash.cloudflare.com**
3. Faça login com suas credenciais
4. Você verá a lista de domínios

---

## 🎯 Passo 2: Selecionar o Domínio

1. Na lista de domínios, clique em: **voceagenda.app**
2. Você será levado para o dashboard do domínio

**O que você verá**:
```
┌─────────────────────────────────────────────────┐
│ Cloudflare Dashboard                            │
├─────────────────────────────────────────────────┤
│ Sites                                           │
│                                                 │
│ ○ voceagenda.app                    [Clique]    │
│   Active                                        │
│                                                 │
└─────────────────────────────────────────────────┘
```

---

## 🎯 Passo 3: Acessar Page Rules

1. No menu lateral esquerdo, procure por: **Rules**
2. Clique em **Rules**
3. No submenu que aparecer, clique em: **Page Rules**

**Caminho**: `Rules` > `Page Rules`

**O que você verá**:
```
┌─────────────────────────────────────────────────┐
│ Menu Lateral                                    │
├─────────────────────────────────────────────────┤
│ ○ Analytics                                     │
│ ○ DNS                                           │
│ ○ SSL/TLS                                       │
│ ▼ Rules                          [Clique]       │
│   ○ Page Rules                   [Clique]       │
│   ○ Configuration Rules                         │
│   ○ Transform Rules                             │
│ ○ Speed                                         │
│ ○ Caching                                       │
│ ○ Workers & Pages                               │
│ ○ Security                                      │
└─────────────────────────────────────────────────┘
```

---

## 🎯 Passo 4: Criar Nova Page Rule

1. Na página de Page Rules, clique no botão: **Create Page Rule**
2. Você verá uma tela com modelos (templates) disponíveis

**O que você verá**:
```
┌─────────────────────────────────────────────────┐
│ Page Rules                                      │
├─────────────────────────────────────────────────┤
│ Page Rules allow you to customize Cloudflare's │
│ behavior for specific URLs.                     │
│                                                 │
│ [Create Page Rule]              [Clique]        │
│                                                 │
│ You have 3 Page Rules available                 │
└─────────────────────────────────────────────────┘
```

---

## 🎯 Passo 5: Escolher o Modelo (Template)

1. Após clicar em "Create Page Rule", você verá uma lista de modelos
2. Procure pelo modelo: **"Redirecionar de WWW para raiz"** ou **"Redirect from WWW to root"**
3. Clique nesse modelo

**Modelos disponíveis**:
```
┌─────────────────────────────────────────────────┐
│ Choose a template or create from scratch        │
├─────────────────────────────────────────────────┤
│                                                 │
│ ○ Redirecionar de HTTP para HTTPS              │
│   Force all traffic to use HTTPS                │
│                                                 │
│ ○ Redirecionar de WWW para raiz    [Clique]    │
│   Redirect www subdomain to root domain         │
│                                                 │
│ ○ Redirecionar para um domínio diferente       │
│   Redirect to a different domain                │
│                                                 │
│ ○ Create from scratch                           │
│   Build a custom page rule                      │
│                                                 │
└─────────────────────────────────────────────────┘
```

---

## 🎯 Passo 6: Configurar a Page Rule

Após selecionar o modelo, você verá um formulário pré-preenchido. Verifique se está assim:

### Campo 1: URL Pattern (If the URL matches)

**Digite exatamente**:
```
www.voceagenda.app/*
```

**Importante**:
- Não coloque `http://` ou `https://`
- Não esqueça o `/*` no final
- Use exatamente esse formato

### Campo 2: Setting (Then the settings are)

**Configuração**:
- **Setting**: `Forwarding URL` (já deve estar selecionado)
- **Status Code**: `301 - Permanent Redirect` (já deve estar selecionado)
- **Destination URL**: Digite exatamente:
  ```
  https://voceagenda.app/$1
  ```

**Importante**:
- Use `https://` no início
- Não esqueça o `$1` no final (isso preserva o caminho da URL)

**O que você verá**:
```
┌─────────────────────────────────────────────────┐
│ Create Page Rule                                │
├─────────────────────────────────────────────────┤
│                                                 │
│ If the URL matches:                             │
│ ┌─────────────────────────────────────────────┐ │
│ │ www.voceagenda.app/*                        │ │
│ └─────────────────────────────────────────────┘ │
│                                                 │
│ Then the settings are:                          │
│                                                 │
│ Setting: [Forwarding URL ▼]                     │
│                                                 │
│ Status Code: [301 - Permanent Redirect ▼]       │
│                                                 │
│ Destination URL:                                │
│ ┌─────────────────────────────────────────────┐ │
│ │ https://voceagenda.app/$1                   │ │
│ └─────────────────────────────────────────────┘ │
│                                                 │
│ [Cancel]              [Save and Deploy]         │
│                                                 │
└─────────────────────────────────────────────────┘
```

---

## 🎯 Passo 7: Salvar a Page Rule

1. Revise todas as configurações:
   - ✅ URL: `www.voceagenda.app/*`
   - ✅ Setting: `Forwarding URL`
   - ✅ Status Code: `301 - Permanent Redirect`
   - ✅ Destination: `https://voceagenda.app/$1`

2. Clique no botão: **Save and Deploy**

3. Aguarde a confirmação (aparecerá uma mensagem de sucesso)

**Mensagem de sucesso**:
```
┌─────────────────────────────────────────────────┐
│ ✅ Success!                                     │
│ Page Rule created successfully                  │
└─────────────────────────────────────────────────┘
```

---

## 🎯 Passo 8: Verificar a Page Rule Criada

Após salvar, você verá a lista de Page Rules com a nova regra:

```
┌────────────────────────────────────────────────────────────┐
│ Page Rules                                                 │
├────────────────────────────────────────────────────────────┤
│ Priority │ URL Pattern              │ Status │ Actions     │
├──────────┼──────────────────────────┼────────┼─────────────┤
│    1     │ www.voceagenda.app/*     │ Active │ [Edit] [×]  │
│          │ Forwarding URL (301)     │   ✅   │             │
└────────────────────────────────────────────────────────────┘
```

**Verifique**:
- ✅ Status: **Active** (ativo)
- ✅ URL Pattern: `www.voceagenda.app/*`
- ✅ Action: `Forwarding URL (301)`

---

## 🧪 Passo 9: Testar o Redirect

Aguarde 1-2 minutos para a configuração propagar, depois teste:

### Teste 1: Via Navegador

1. Abra uma aba anônima/privada no navegador
2. Digite na barra de endereço: `https://www.voceagenda.app`
3. Pressione Enter
4. Você deve ser redirecionado para: `https://voceagenda.app`

**Resultado esperado**:
- URL final: `https://voceagenda.app` (sem www)
- Site carrega normalmente
- Sem erro 502

### Teste 2: Via Terminal (Opcional)

Se você tiver acesso ao terminal, execute:

```bash
curl -I https://www.voceagenda.app
```

**Resultado esperado**:
```
HTTP/2 301
location: https://voceagenda.app/
server: cloudflare
cf-ray: [ID]
```

**Importante**:
- Código: `301` (redirect permanente)
- Location: `https://voceagenda.app/`
- Server: `cloudflare`

---

## ✅ Confirmação de Sucesso

Você saberá que funcionou quando:

1. ✅ Acessar `https://www.voceagenda.app` redireciona para `https://voceagenda.app`
2. ✅ Não há mais erro 502
3. ✅ O site carrega normalmente
4. ✅ A URL na barra do navegador muda de `www.voceagenda.app` para `voceagenda.app`

---

## ⚠️ Troubleshooting

### Problema 1: Ainda vejo erro 502

**Solução**:
- Aguarde 2-3 minutos (propagação)
- Limpe o cache do navegador (Ctrl+Shift+Delete)
- Tente em aba anônima
- Verifique se a Page Rule está "Active"

### Problema 2: Redirect não funciona

**Solução**:
- Verifique se digitou corretamente:
  - URL: `www.voceagenda.app/*` (sem http/https)
  - Destination: `https://voceagenda.app/$1` (com https e $1)
- Verifique se Status Code é `301`
- Verifique se a regra está "Active"

### Problema 3: Redirect funciona mas perde o caminho

**Exemplo**: `www.voceagenda.app/login` redireciona para `voceagenda.app` (sem /login)

**Solução**:
- Certifique-se que tem `$1` no final da Destination URL
- Deve ser: `https://voceagenda.app/$1` (não esqueça o $1)

---

## 🎯 Próximos Passos (Opcional)

Após criar esta Page Rule, você pode criar outras:

### Page Rule 2: HTTP → HTTPS (se ainda não tiver)

```
URL: http://*voceagenda.app/*
Setting: Always Use HTTPS
```

### Page Rule 3: Domínio Antigo → Novo

```
URL: *agendalivre.ab7digital.com.br/*
Setting: Forwarding URL (301)
Destination: https://voceagenda.app/$1
```

**Nota**: Você tem limite de 3 Page Rules no plano Free do Cloudflare.

---

## 📊 Impacto Esperado

Após criar esta Page Rule:

**Antes**:
- ❌ `https://www.voceagenda.app` → Erro 502
- Score: 84%

**Depois**:
- ✅ `https://www.voceagenda.app` → Redireciona para `https://voceagenda.app`
- Score: 95% ✅

---

## 📞 Precisa de Ajuda?

Se encontrar problemas:

1. Tire um screenshot da configuração da Page Rule
2. Teste com o comando curl e copie o resultado
3. Verifique se a regra está "Active" na lista

---

## 📚 Referências

- **Cloudflare Page Rules**: https://developers.cloudflare.com/rules/page-rules/
- **URL Forwarding**: https://developers.cloudflare.com/rules/page-rules/how-to/url-forwarding/
- **Status Codes**: https://developer.mozilla.org/en-US/docs/Web/HTTP/Status/301

---

**Criado em**: 22/02/2026
**Tempo estimado**: 2-3 minutos
**Dificuldade**: ⭐ Fácil
**Status**: 📋 Pronto para executar

---

## 🎉 Resumo Rápido

1. Acesse: https://dash.cloudflare.com
2. Selecione: voceagenda.app
3. Vá em: Rules > Page Rules
4. Clique: Create Page Rule
5. Escolha modelo: "Redirecionar de WWW para raiz"
6. Configure:
   - URL: `www.voceagenda.app/*`
   - Forwarding URL (301): `https://voceagenda.app/$1`
7. Clique: Save and Deploy
8. Aguarde 1-2 minutos
9. Teste: `https://www.voceagenda.app`

**Pronto! 🚀**
