# Documentação de Mudanças - Security Headers

**Data:** 2026-02-22  
**Versão:** 1.0  
**Requisitos:** 12.1, 12.2, 12.3, 12.4, 12.5

## Índice

1. [Resumo Executivo](#resumo-executivo)
2. [Headers Modificados](#headers-modificados)
3. [Justificativas Técnicas](#justificativas-técnicas)
4. [Impacto em Integrações](#impacto-em-integrações)
5. [Configurações do Cloudflare](#configurações-do-cloudflare)
6. [Como Validar](#como-validar)

---

## Resumo Executivo

### Problema Identificado

O site voceagenda.app apresentava **7 problemas críticos** de security headers:

1. **X-Frame-Options duplicado** (3x)
2. **X-XSS-Protection duplicado e conflitante** (3x com valores diferentes)
3. **Referrer-Policy duplicado e conflitante** (3x com valores diferentes)
4. **Content-Security-Policy duplicado** (2x)
5. **Content-Security-Policy com diretivas inseguras** ('unsafe-inline', 'unsafe-eval')
6. **Permissions-Policy duplicado** (2x)
7. **Access-Control-Allow-Origin wildcard** (*)

### Solução Implementada

- **Consolidação:** Todos os security headers em um único bloco no Nginx
- **Remoção de duplicatas:** Cada header aparece exatamente uma vez
- **CSP seguro:** Opção de remover 'unsafe-inline' e 'unsafe-eval'
- **CORS restritivo:** Lista explícita de origens permitidas
- **Backup automático:** Rollback em caso de problemas

### Resultado Esperado

- **Score SecurityHeaders.com:** A ou A+ (atualmente A com warnings)
- **Headers únicos:** 100% dos headers aparecem apenas uma vez
- **CSP seguro:** Sem 'unsafe-inline' e 'unsafe-eval' (modo strict)
- **CORS restritivo:** Apenas origens necessárias

---

## Headers Modificados

### 1. X-Frame-Options

#### Antes
```
x-frame-options: SAMEORIGIN  (linha 45)
x-frame-options: SAMEORIGIN  (linha 78)
x-frame-options: SAMEORIGIN  (linha 112)
```

**Problema:** 3 instâncias do mesmo header

#### Depois
```nginx
add_header X-Frame-Options "SAMEORIGIN" always;
```

**Mudanças:**
- ✅ Único (1 instância)
- ✅ Valor correto: SAMEORIGIN
- ✅ Diretiva `always` para garantir envio mesmo com Cloudflare

**Justificativa:**
- Previne clickjacking permitindo que o site seja exibido apenas em frames da mesma origem
- Valor SAMEORIGIN é adequado para o caso de uso

---

### 2. X-XSS-Protection

#### Antes
```
x-xss-protection: 0                (linha 46)
x-xss-protection: 1; mode=block    (linha 79)
x-xss-protection: 1; mode=block    (linha 113)
```

**Problema:** 3 instâncias com **valores conflitantes**

#### Depois
```nginx
add_header X-XSS-Protection "1; mode=block" always;
```

**Mudanças:**
- ✅ Único (1 instância)
- ✅ Valor correto: 1; mode=block (habilita proteção)
- ❌ Removido valor conflitante: 0 (que desabilitava proteção)

**Justificativa:**
- Habilita filtro XSS do navegador
- Modo block previne renderização se XSS for detectado
- Valor 0 era perigoso e foi removido

---

### 3. Referrer-Policy

#### Antes
```
referrer-policy: no-referrer                      (linha 47)
referrer-policy: strict-origin-when-cross-origin  (linha 80)
referrer-policy: strict-origin-when-cross-origin  (linha 114)
```

**Problema:** 3 instâncias com **valores conflitantes**

#### Depois
```nginx
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
```

**Mudanças:**
- ✅ Único (1 instância)
- ✅ Valor: strict-origin-when-cross-origin (balanceado)
- ❌ Removido valor conflitante: no-referrer (muito restritivo)

**Justificativa:**
- Envia referrer completo para mesma origem
- Envia apenas origem para cross-origin HTTPS
- Não envia referrer para HTTP (downgrade)
- Balanceia privacidade e funcionalidade

---

### 4. Content-Security-Policy

#### Antes
```
content-security-policy: default-src 'self'; ... 'unsafe-inline' 'unsafe-eval' ...  (linha 48)
content-security-policy: default-src 'self'; ... 'unsafe-inline' 'unsafe-eval' ...  (linha 81)
```

**Problema:** 
- 2 instâncias duplicadas
- Contém 'unsafe-inline' e 'unsafe-eval' (inseguro)

#### Depois (Modo Compatible)
```nginx
add_header Content-Security-Policy "default-src 'self'; connect-src 'self' https://api.supabase.co https://*.supabase.co https://*.stripe.com https://checkout.stripe.com https://js.stripe.com https://hooks.stripe.com https://api.mercadopago.com https://*.mercadopago.com wss://voceagenda.app:*; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://*.stripe.com https://js.stripe.com https://checkout.stripe.com; script-src-elem 'self' 'unsafe-inline' 'unsafe-eval' https://*.stripe.com https://js.stripe.com https://checkout.stripe.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: https://* https://*.stripe.com; frame-src 'self' https://*.stripe.com https://checkout.stripe.com https://hooks.stripe.com; worker-src 'self' blob: https://m.stripe.network;" always;
```

#### Depois (Modo Strict)
```nginx
add_header Content-Security-Policy "default-src 'self'; connect-src 'self' https://api.supabase.co https://*.supabase.co https://*.stripe.com https://checkout.stripe.com https://js.stripe.com https://hooks.stripe.com https://api.mercadopago.com https://*.mercadopago.com wss://voceagenda.app:*; script-src 'self' https://*.stripe.com https://js.stripe.com https://checkout.stripe.com; script-src-elem 'self' https://*.stripe.com https://js.stripe.com https://checkout.stripe.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: https://* https://*.stripe.com; frame-src 'self' https://*.stripe.com https://checkout.stripe.com https://hooks.stripe.com; worker-src 'self' blob: https://m.stripe.network;" always;
```

**Mudanças:**
- ✅ Único (1 instância)
- ✅ Modo compatible: mantém 'unsafe-inline' e 'unsafe-eval' para compatibilidade
- ✅ Modo strict: remove 'unsafe-inline' e 'unsafe-eval' (mais seguro)
- ✅ Mantém 'unsafe-inline' em style-src (seguro para CSS)

**Justificativa:**
- Previne ataques XSS controlando quais recursos podem ser carregados
- Modo compatible garante que integrações funcionem
- Modo strict aumenta segurança mas requer testes
- Domínios de Stripe, MercadoPago e Supabase explicitamente permitidos

**Diretivas:**

| Diretiva | Valor | Justificativa |
|----------|-------|---------------|
| default-src | 'self' | Padrão: apenas mesma origem |
| connect-src | 'self' + APIs | Permite conexões a APIs necessárias |
| script-src | 'self' + Stripe | Permite scripts do Stripe |
| script-src-elem | 'self' + Stripe | Permite elementos script do Stripe |
| style-src | 'self' 'unsafe-inline' + Fonts | Permite estilos inline (seguro) |
| font-src | 'self' data: + Google Fonts | Permite fontes |
| img-src | 'self' data: https://* | Permite imagens de qualquer HTTPS |
| frame-src | 'self' + Stripe | Permite iframes do Stripe |
| worker-src | 'self' blob: + Stripe | Permite workers do Stripe |

---

### 5. Permissions-Policy

#### Antes
```
permissions-policy: geolocation=(), microphone=(), camera=(), payment=(self)  (linha 49)
permissions-policy: geolocation=(), microphone=(), camera=(), payment=(self)  (linha 82)
```

**Problema:** 2 instâncias duplicadas

#### Depois
```nginx
add_header Permissions-Policy "geolocation=(), microphone=(), camera=(), payment=(self)" always;
```

**Mudanças:**
- ✅ Único (1 instância)
- ✅ Valores mantidos (corretos)

**Justificativa:**
- Desabilita geolocation, microphone, camera (não usados)
- Permite payment apenas para mesma origem (necessário para Stripe/MercadoPago)

---

### 6. Strict-Transport-Security

#### Antes
```
strict-transport-security: max-age=31536000; includeSubDomains  (linha 50)
```

**Problema:** Único, mas pode ser melhorado

#### Depois
```nginx
add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
```

**Mudanças:**
- ✅ Mantido único
- ✅ Valores mantidos (corretos)
- ✅ Adicionada diretiva `always`

**Justificativa:**
- Força HTTPS por 1 ano (31536000 segundos)
- Inclui subdomínios
- Previne downgrade attacks

---

### 7. X-Content-Type-Options

#### Antes
```
x-content-type-options: nosniff  (linha 51)
x-content-type-options: nosniff  (linha 83)
```

**Problema:** 2 instâncias duplicadas

#### Depois
```nginx
add_header X-Content-Type-Options "nosniff" always;
```

**Mudanças:**
- ✅ Único (1 instância)
- ✅ Valor mantido (correto)

**Justificativa:**
- Previne MIME type sniffing
- Força navegador a respeitar Content-Type declarado

---

### 8. Access-Control-Allow-Origin (CORS)

#### Antes
```
access-control-allow-origin: *
```

**Problema:** Wildcard (*) permite qualquer origem

#### Depois
```nginx
# No contexto http do nginx.conf
map $http_origin $cors_origin {
    default "";
    "https://voceagenda.app" $http_origin;
    "https://www.voceagenda.app" $http_origin;
    "https://checkout.stripe.com" $http_origin;
    "https://js.stripe.com" $http_origin;
    "https://api.mercadopago.com" $http_origin;
}

# No bloco server
add_header Access-Control-Allow-Origin $cors_origin always;
add_header Access-Control-Allow-Methods "GET, POST, OPTIONS" always;
add_header Access-Control-Allow-Headers "Authorization, Content-Type" always;
add_header Access-Control-Allow-Credentials "true" always;
```

**Mudanças:**
- ❌ Removido wildcard (*)
- ✅ Lista explícita de origens permitidas
- ✅ Métodos restritos: GET, POST, OPTIONS
- ✅ Headers restritos: Authorization, Content-Type
- ✅ Credentials habilitado

**Justificativa:**
- Previne acesso não autorizado de origens desconhecidas
- Permite apenas origens necessárias (próprio site + integrações)
- Mais seguro que wildcard

---

## Justificativas Técnicas

### Por que consolidar em um único bloco?

**Problema:**
- Headers duplicados causam comportamento indefinido
- Navegadores podem usar primeiro, último ou combinar valores
- Dificulta manutenção e debugging

**Solução:**
- Um único bloco centralizado
- Fácil de manter e auditar
- Comportamento previsível

### Por que usar diretiva `always`?

**Problema:**
- Sem `always`, headers só são enviados para respostas 200
- Com Cloudflare, headers podem não ser enviados

**Solução:**
- Diretiva `always` garante envio em todas as respostas
- Funciona mesmo com Cloudflare na frente

### Por que dois modos de CSP?

**Compatible:**
- Mantém 'unsafe-inline' e 'unsafe-eval'
- Garante que integrações funcionem
- Menos seguro, mas mais compatível
- **Recomendado para produção** inicialmente

**Strict:**
- Remove 'unsafe-inline' e 'unsafe-eval'
- Mais seguro contra XSS
- Pode quebrar integrações
- **Recomendado** após testes extensivos

### Por que manter 'unsafe-inline' em style-src?

**Justificativa:**
- 'unsafe-inline' em CSS é geralmente seguro
- Não permite execução de código
- Necessário para muitos frameworks (React, Vue, etc.)
- Alternativa (nonces) é complexa para CSS

---

## Impacto em Integrações

### Stripe

**Domínios permitidos no CSP:**
- https://*.stripe.com
- https://js.stripe.com
- https://checkout.stripe.com
- https://hooks.stripe.com
- https://m.stripe.network (workers)

**Impacto esperado:**
- ✅ Modo compatible: Nenhum impacto
- ⚠️ Modo strict: Pode requerer ajustes se Stripe usar scripts inline

**Testes necessários:**
- [ ] Carregar página com Stripe Elements
- [ ] Criar sessão de checkout
- [ ] Completar pagamento de teste
- [ ] Verificar console do navegador

### MercadoPago

**Domínios permitidos no CSP:**
- https://api.mercadopago.com
- https://*.mercadopago.com

**Impacto esperado:**
- ✅ Modo compatible: Nenhum impacto
- ⚠️ Modo strict: Pode requerer ajustes

**Testes necessários:**
- [ ] Iniciar fluxo de pagamento
- [ ] Completar pagamento de teste
- [ ] Verificar console do navegador

### Supabase

**Domínios permitidos no CSP:**
- https://api.supabase.co
- https://*.supabase.co

**Impacto esperado:**
- ✅ Nenhum impacto (Supabase não usa scripts inline)

**Testes necessários:**
- [ ] Fazer login
- [ ] Fazer requisições à API
- [ ] Verificar realtime/subscriptions

### WebSockets

**Domínios permitidos no CSP:**
- wss://voceagenda.app:*

**Impacto esperado:**
- ✅ Nenhum impacto

**Testes necessários:**
- [ ] Estabelecer conexão WebSocket
- [ ] Enviar/receber mensagens

---

## Configurações do Cloudflare

### Verificar se Cloudflare está ativo

```bash
curl -I https://voceagenda.app | grep -i "cf-ray"
```

Se retornar algo, Cloudflare está ativo.

### Remover headers duplicados do Cloudflare

Se após aplicar as mudanças os headers ainda estiverem duplicados:

1. **Acessar painel do Cloudflare**
   - Login em https://dash.cloudflare.com
   - Selecionar domínio voceagenda.app

2. **Ir em Rules > Transform Rules**
   - Clicar em "HTTP Response Header Modification"

3. **Remover regras de security headers**
   - Procurar por regras que adicionam:
     - X-Frame-Options
     - Content-Security-Policy
     - Permissions-Policy
     - X-Content-Type-Options
     - X-XSS-Protection
     - Referrer-Policy
     - Strict-Transport-Security
   - Deletar ou desabilitar estas regras

4. **Deixar Nginx gerenciar**
   - Todos os security headers devem vir do Nginx
   - Cloudflare apenas faz proxy

5. **Validar**
   ```bash
   ./validate-security-headers.sh https://voceagenda.app
   ```

### Configurações recomendadas do Cloudflare

**SSL/TLS:**
- Modo: Full (strict)
- Always Use HTTPS: On
- Minimum TLS Version: 1.2

**Security:**
- Security Level: Medium
- Challenge Passage: 30 minutes
- Browser Integrity Check: On

**Speed:**
- Auto Minify: On (HTML, CSS, JS)
- Brotli: On

**Caching:**
- Caching Level: Standard
- Browser Cache TTL: Respect Existing Headers

---

## Como Validar

### 1. Validação Automática

```bash
./validate-security-headers.sh https://voceagenda.app
```

**Checks:**
- ✅ Todos os headers únicos
- ✅ Valores corretos
- ✅ CSP sem unsafe (se strict)
- ✅ CORS não-wildcard

### 2. Validação Manual

```bash
curl -I https://voceagenda.app | grep -i "x-frame-options\|content-security-policy\|permissions-policy\|strict-transport-security\|x-content-type-options\|x-xss-protection\|referrer-policy\|access-control-allow-origin"
```

**Verificar:**
- Cada header aparece apenas uma vez
- Valores estão corretos

### 3. Validação Externa

**SecurityHeaders.com:**
```
https://securityheaders.com/?q=voceagenda.app
```

**Objetivo:** A ou A+

**Mozilla Observatory:**
```
https://observatory.mozilla.org/analyze/voceagenda.app
```

**Objetivo:** Score 80+

### 4. Validação de Integrações

**Checklist:**
- [ ] Site carrega normalmente
- [ ] Console do navegador sem erros (F12)
- [ ] Stripe funciona
- [ ] MercadoPago funciona
- [ ] Supabase conecta
- [ ] WebSockets funcionam
- [ ] Todas as funcionalidades críticas testadas

### 5. Validação de Performance

**Antes e depois:**
- Tempo de carregamento da página
- Tempo de resposta do servidor
- Tamanho dos headers

**Ferramentas:**
- Chrome DevTools (Network tab)
- WebPageTest.org
- GTmetrix.com

---

## Comparação Antes/Depois

### Headers Enviados

| Header | Antes | Depois |
|--------|-------|--------|
| X-Frame-Options | 3x | 1x ✅ |
| X-XSS-Protection | 3x (conflitantes) | 1x ✅ |
| Referrer-Policy | 3x (conflitantes) | 1x ✅ |
| Content-Security-Policy | 2x (com unsafe) | 1x ✅ |
| Permissions-Policy | 2x | 1x ✅ |
| Strict-Transport-Security | 1x | 1x ✅ |
| X-Content-Type-Options | 2x | 1x ✅ |
| Access-Control-Allow-Origin | * (wildcard) | Lista restrita ✅ |

### Score SecurityHeaders.com

| Métrica | Antes | Depois (Compatible) | Depois (Strict) |
|---------|-------|---------------------|-----------------|
| Nota | A | A | A+ |
| Warnings | 7 | 1-2 | 0 |
| Headers duplicados | 6 | 0 | 0 |
| CSP unsafe | Sim | Sim | Não |
| CORS wildcard | Sim | Não | Não |

---

## Próximos Passos

1. **Aplicar mudanças em produção**
   ```bash
   sudo ./configure-security-headers.sh --domain voceagenda.app
   ```

2. **Validar**
   ```bash
   ./validate-security-headers.sh https://voceagenda.app
   ```

3. **Testar integrações**
   - Stripe, MercadoPago, Supabase

4. **Monitorar**
   - Logs do Nginx
   - Console do navegador
   - Métricas de erro

5. **Considerar modo strict**
   - Após testes extensivos
   - Se integrações funcionarem sem unsafe

---

**Última atualização:** 2026-02-22  
**Autor:** Security Headers Cleanup Script  
**Versão:** 1.0
