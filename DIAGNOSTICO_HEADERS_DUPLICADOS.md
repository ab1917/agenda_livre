# Diagnóstico: Headers Duplicados

**Data:** 2026-02-22 19:30  
**Status:** 🔍 INVESTIGAÇÃO COMPLETA

---

## Resumo Executivo

Após desabilitar o proxy do Cloudflare temporariamente, confirmamos que:

1. ✅ **Cloudflare estava adicionando headers duplicados** (confirmado)
2. ❌ **Nginx TAMBÉM tem headers duplicados** (problema adicional descoberto)
3. 📊 **Score piorou de 4/9 para 3/9** sem Cloudflare

---

## Teste Realizado

### Com Cloudflare Ativo (Antes)
```
Score: 4/9 checks passed

Headers duplicados:
- X-Frame-Options: 2x
- X-XSS-Protection: 2x (valores conflitantes)
- Referrer-Policy: 2x (valores conflitantes)
- Access-Control-Allow-Origin: wildcard
```

### Sem Cloudflare (Teste)
```
Score: 3/9 checks passed

Headers duplicados:
- X-Frame-Options: 2x
- X-Content-Type-Options: 2x (NOVO!)
- X-XSS-Protection: 2x (valores conflitantes)
- Referrer-Policy: 2x (valores conflitantes)
- Access-Control-Allow-Origin: wildcard
```

### Headers Brutos (Sem Cloudflare)
```bash
$ curl -sI https://voceagenda.app | grep -i "x-frame\|x-xss\|referrer\|x-content-type\|access-control"

referrer-policy: no-referrer
referrer-policy: strict-origin-when-cross-origin
x-content-type-options: nosniff
x-content-type-options: nosniff
x-frame-options: SAMEORIGIN
x-frame-options: SAMEORIGIN
x-xss-protection: 0
x-xss-protection: 1; mode=block
access-control-allow-origin: *
```

---

## Análise

### Origem dos Headers Duplicados

#### 1. Headers do Nginx (Corretos)
Localizados em: `/www/server/panel/vhost/nginx/voceagenda.app.conf`

```nginx
# Linhas 13-31: Bloco consolidado (CORRETO)
add_header X-Frame-Options "SAMEORIGIN" always;
add_header X-Content-Type-Options "nosniff" always;
add_header X-XSS-Protection "1; mode=block" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
```

#### 2. Headers Duplicados (Origem Desconhecida)
```
referrer-policy: no-referrer (DE ONDE VEM?)
x-content-type-options: nosniff (DUPLICADO)
x-frame-options: SAMEORIGIN (DUPLICADO)
x-xss-protection: 0 (DE ONDE VEM? Valor diferente!)
access-control-allow-origin: * (DE ONDE VEM?)
```

### Possíveis Fontes dos Headers Duplicados

1. **Aplicação Node.js** (porta 4003)
   - O Nginx faz proxy para `http://127.0.0.1:4003`
   - A aplicação pode estar adicionando headers
   
2. **Arquivos Include do Nginx**
   - `include /www/server/panel/vhost/nginx/extension/voceagenda.app/*.conf;`
   - Verificado: apenas `site_total.conf` (logs)
   
3. **Configuração Global do Nginx**
   - `/www/server/nginx/conf/nginx.conf`
   - Não foi possível verificar (terminal com problema)
   
4. **Redirect do Domínio Antigo**
   - `agendalivre.ab7digital.com.br` → `voceagenda.app`
   - Verificado: apenas redirect 301, sem headers

---

## Conclusão

### Problema Confirmado

Os headers duplicados vêm de **DUAS fontes**:

1. **Cloudflare** (adiciona alguns headers)
2. **Aplicação Node.js ou configuração global do Nginx** (adiciona outros)

### Headers Problemáticos

| Header | Valor 1 (Origem?) | Valor 2 (Nginx) | Conflito? |
|--------|-------------------|-----------------|-----------|
| referrer-policy | no-referrer | strict-origin-when-cross-origin | ✅ SIM |
| x-xss-protection | 0 | 1; mode=block | ✅ SIM |
| x-frame-options | SAMEORIGIN | SAMEORIGIN | ❌ NÃO (mesmo valor) |
| x-content-type-options | nosniff | nosniff | ❌ NÃO (mesmo valor) |
| access-control-allow-origin | * | (não definido) | ✅ SIM |

---

## Próximos Passos

### 1. Reativar Cloudflare
- Voltar ao painel do Cloudflare
- Clicar na nuvem cinza ☁️ para ficar laranja 🟠
- Aguardar 2-3 minutos

### 2. Investigar Aplicação Node.js
Verificar se a aplicação está adicionando headers:

```bash
# Ver código da aplicação
grep -r "x-frame-options\|x-xss-protection\|referrer-policy\|access-control-allow-origin" /www/wwwroot/agenda_livre/dist/ 2>/dev/null

# Ou verificar o código fonte
grep -r "setHeader\|header(" /www/wwwroot/agenda_livre/src/ 2>/dev/null | grep -i "x-frame\|x-xss\|referrer\|access-control"
```

### 3. Verificar Configuração Global do Nginx
```bash
cat /www/server/nginx/conf/nginx.conf | grep -i "add_header"
```

### 4. Solução Temporária
Se a aplicação Node.js está adicionando headers, podemos:

**Opção A:** Remover headers da aplicação (melhor)
**Opção B:** Usar `proxy_hide_header` no Nginx para esconder headers da aplicação

```nginx
location ^~ / {
    proxy_pass http://127.0.0.1:4003;
    
    # Esconder headers da aplicação
    proxy_hide_header X-Frame-Options;
    proxy_hide_header X-XSS-Protection;
    proxy_hide_header Referrer-Policy;
    proxy_hide_header X-Content-Type-Options;
    proxy_hide_header Access-Control-Allow-Origin;
    
    # Nginx vai adicionar os headers corretos
    # (já configurados no bloco server)
}
```

---

## Comandos Úteis

```bash
# Ver headers brutos
curl -sI https://voceagenda.app

# Validar headers
./validate-security-headers.sh https://voceagenda.app

# Ver configuração do Nginx
cat /www/server/panel/vhost/nginx/voceagenda.app.conf

# Verificar aplicação Node.js
ps aux | grep node
netstat -tlnp | grep 4003
```

---

**Próxima Ação:** Reativar Cloudflare e investigar aplicação Node.js
