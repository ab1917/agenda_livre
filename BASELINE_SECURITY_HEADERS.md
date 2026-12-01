# Baseline de Security Headers - voceagenda.app

**Data da Análise:** 2026-02-22 17:33:10  
**URL Analisada:** https://voceagenda.app  
**Requisitos Validados:** 12.1, 12.2

## Resumo Executivo

O script de validação identificou **7 problemas críticos** nos security headers do site:

- **Score Atual:** 2/9 checks passed (22%)
- **Headers Duplicados:** 5 headers aparecem múltiplas vezes
- **Diretivas Inseguras:** CSP contém 'unsafe-inline' e 'unsafe-eval'
- **CORS Permissivo:** Access-Control-Allow-Origin configurado como wildcard '*'

## Problemas Identificados

### 1. X-Frame-Options Duplicado (3x)

**Status:** ❌ CRÍTICO  
**Ocorrências:** 3 instâncias do mesmo header

```
x-frame-options: SAMEORIGIN
x-frame-options: SAMEORIGIN
x-frame-options: SAMEORIGIN
```

**Impacto:** Comportamento indefinido nos navegadores. Alguns podem usar o primeiro valor, outros o último.

**Requisitos Afetados:** 1.1, 1.3

---

### 2. X-XSS-Protection Duplicado e Conflitante (3x)

**Status:** ❌ CRÍTICO  
**Ocorrências:** 3 instâncias com **valores diferentes**

```
x-xss-protection: 0
x-xss-protection: 1; mode=block
x-xss-protection: 1; mode=block
```

**Impacto:** Valores conflitantes! Uma instância desabilita a proteção (0), enquanto as outras habilitam (1; mode=block). Comportamento imprevisível.

**Requisitos Afetados:** 6.1, 6.2, 6.3

---

### 3. Referrer-Policy Duplicado e Conflitante (3x)

**Status:** ❌ CRÍTICO  
**Ocorrências:** 3 instâncias com **valores diferentes**

```
referrer-policy: no-referrer
referrer-policy: strict-origin-when-cross-origin
referrer-policy: strict-origin-when-cross-origin
```

**Impacto:** Valores conflitantes! Uma instância usa 'no-referrer' (mais restritivo), enquanto as outras usam 'strict-origin-when-cross-origin'. Comportamento imprevisível.

**Requisitos Afetados:** 7.1, 7.2, 7.3

---

### 4. Content-Security-Policy Duplicado (2x)

**Status:** ❌ CRÍTICO  
**Ocorrências:** 2 instâncias idênticas

```
content-security-policy: default-src 'self'; connect-src 'self' https://api.supabase.co https://*.supabase.co https://*.stripe.com https://checkout.stripe.com https://js.stripe.com https://hooks.stripe.com https://api.mercadopago.com https://*.mercadopago.com wss://localhost:* ws://localhost:* wss://voceagenda.app:* ws://voceagenda.app:*; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://*.stripe.com https://js.stripe.com https://*.js.stripe.com https://checkout.stripe.com; script-src-elem 'self' 'unsafe-inline' 'unsafe-eval' https://*.stripe.com https://js.stripe.com https://*.js.stripe.com https://checkout.stripe.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: https://* https://*.stripe.com; frame-src 'self' https://*.stripe.com https://checkout.stripe.com https://hooks.stripe.com; worker-src 'self' blob: https://m.stripe.network;
```

**Impacto:** Comportamento indefinido. Navegadores podem combinar as políticas ou usar apenas uma.

**Requisitos Afetados:** 2.1, 2.2

---

### 5. Content-Security-Policy com Diretivas Inseguras

**Status:** ❌ CRÍTICO  
**Problema:** CSP contém 'unsafe-inline' e 'unsafe-eval'

**Diretivas Problemáticas:**
- `script-src 'self' 'unsafe-inline' 'unsafe-eval' ...`
- `script-src-elem 'self' 'unsafe-inline' 'unsafe-eval' ...`

**Impacto:** Permite execução de scripts inline e uso de eval(), aumentando significativamente o risco de ataques XSS (Cross-Site Scripting).

**Requisitos Afetados:** 3.1, 3.2, 3.3, 3.4

---

### 6. Permissions-Policy Duplicado (2x)

**Status:** ❌ CRÍTICO  
**Ocorrências:** 2 instâncias idênticas

```
permissions-policy: geolocation=(), microphone=(), camera=(), payment=(self)
permissions-policy: geolocation=(), microphone=(), camera=(), payment=(self)
```

**Impacto:** Comportamento indefinido nos navegadores.

**Requisitos Afetados:** 4.1, 4.2

---

### 7. Access-Control-Allow-Origin Wildcard

**Status:** ❌ CRÍTICO  
**Valor:** `*` (wildcard)

```
access-control-allow-origin: *
```

**Impacto:** Permite que qualquer origem faça requisições CORS ao site, aumentando o risco de acesso não autorizado a recursos.

**Requisitos Afetados:** 5.1, 5.2

---

## Headers Corretos

### ✅ X-Content-Type-Options

**Status:** ✅ OK  
**Valor:** `nosniff`  
**Ocorrências:** 1 (único)

Este header está configurado corretamente.

---

### ✅ Strict-Transport-Security

**Status:** ✅ OK  
**Ocorrências:** 1 (único)

Este header está presente e único. Valor não foi validado em detalhes, mas não apresenta duplicação.

---

## Análise de Origem dos Headers

Com base nos padrões observados, os headers duplicados provavelmente vêm de **3 fontes diferentes**:

1. **Cloudflare** (proxy/CDN na frente)
2. **Nginx** (servidor web)
3. **Configuração antiga/duplicada no Nginx** (possivelmente em múltiplos blocos)

### Evidências:

- **3 instâncias** de X-Frame-Options, X-XSS-Protection, Referrer-Policy → 3 fontes
- **2 instâncias** de CSP e Permissions-Policy → 2 fontes (provavelmente Nginx duplicado)
- **Valores conflitantes** em X-XSS-Protection e Referrer-Policy → configurações diferentes em cada fonte

## Próximos Passos

Para corrigir estes problemas, conforme especificado nas tasks:

1. **Task 3-11:** Implementar scripts de configuração do Nginx
2. **Task 12:** Testar scripts em ambiente local
3. **Task 17:** Aplicar correções em produção
4. **Task 18:** Validar correções aplicadas
5. **Task 21:** Configurar Cloudflare se necessário (remover headers duplicados)

## Comandos de Validação

Para reproduzir esta análise:

```bash
# Executar script de validação
./validate-security-headers.sh https://voceagenda.app

# Ver headers brutos
curl -sIk https://voceagenda.app | grep -i "x-frame-options\|x-xss-protection\|referrer-policy\|content-security-policy\|permissions-policy\|access-control-allow-origin"
```

## Referências

- **Spec:** `/root/.kiro/specs/security-headers-cleanup/`
- **Requirements:** 12.1, 12.2
- **Script de Validação:** `validate-security-headers.sh`
- **Output Bruto:** `baseline-security-headers.txt`

---

**Documento gerado automaticamente pela Task 2 da spec security-headers-cleanup**
