# Como Remover Headers Duplicados do Cloudflare

## ⚠️ INTERFACE EM PORTUGUÊS

Este guia foi atualizado para a interface do Cloudflare em português.

## Situação Atual

✅ **Progresso:** 4/9 checks passando (antes: 2/9)

**Headers corrigidos no Nginx:**
- ✅ Content-Security-Policy: único
- ✅ Permissions-Policy: único  
- ✅ Strict-Transport-Security: único
- ✅ X-Content-Type-Options: único

**Headers ainda duplicados (Cloudflare + Nginx):**
- ❌ X-Frame-Options: 2x (Cloudflare + Nginx)
- ❌ X-XSS-Protection: 2x (Cloudflare + Nginx com valores conflitantes)
- ❌ Referrer-Policy: 2x (Cloudflare + Nginx com valores conflitantes)
- ❌ Access-Control-Allow-Origin: wildcard do Cloudflare

## O Problema

O Cloudflare está adicionando seus próprios security headers, que estão conflitando com os headers do Nginx:

```
# Do Cloudflare:
referrer-policy: no-referrer
x-frame-options: SAMEORIGIN
x-xss-protection: 0
access-control-allow-origin: *

# Do Nginx (corretos):
referrer-policy: strict-origin-when-cross-origin
x-frame-options: SAMEORIGIN
x-xss-protection: 1; mode=block
(sem CORS wildcard)
```

## Solução: Desabilitar Headers do Cloudflare

### Método 1: Verificar Page Rules (Você tem acesso)

1. Acesse: https://dash.cloudflare.com
2. Faça login
3. Selecione o domínio: **voceagenda.app**
4. No menu lateral esquerdo, procure por **Regras** (ou **Rules**)
5. Clique em **Page Rules** (ou **Regras de Página**)
6. Procure por regras que modificam headers de segurança
7. Se encontrar alguma regra relacionada, **desabilite** ou **delete**

**Não encontrou nada em Page Rules? Continue para o Método 2.**

---

### Método 2: Verificar Configurações de Segurança

Os headers podem estar vindo das configurações automáticas do Cloudflare:

#### Opção A: Menu Segurança
1. No menu lateral, procure por **Segurança** (ou **Security**)
2. Clique em **Configurações** (ou **Settings**)
3. Role a página procurando por:
   - **Headers de Segurança**
   - **Security Headers**
   - **Managed Headers**
4. Desabilite qualquer opção relacionada a:
   - X-Frame-Options
   - X-XSS-Protection  
   - Referrer-Policy
   - CORS / Access-Control-Allow-Origin

#### Opção B: Menu SSL/TLS
1. No menu lateral, clique em **SSL/TLS**
2. Procure por **Edge Certificates** (ou **Certificados de Borda**)
3. Role até encontrar **Always Use HTTPS** e outras opções de segurança
4. Verifique se há alguma opção de headers automáticos

---

### Método 3: Verificar Transform Rules (Interface Nova)

Se você tem acesso à interface mais nova do Cloudflare:

1. No menu lateral, procure por:
   - **Regras de Transformação** (ou **Transform Rules**)
   - **Regras** > **Modificar Resposta** (ou **Modify Response**)
2. Se encontrar, clique e procure por:
   - **Modificação de Cabeçalho de Resposta HTTP**
   - **HTTP Response Header Modification**
3. Desabilite qualquer regra que modifique security headers

**Não encontrou Transform Rules? Isso é normal em contas mais antigas. Continue para o Método 4.**

---

### Método 4: Desabilitar Proxy Temporariamente (TESTE)

Este é um teste para confirmar que os headers estão vindo do Cloudflare:

**⚠️ ATENÇÃO: Isso vai expor o IP do servidor temporariamente!**

1. No menu lateral, clique em **DNS**
2. Encontre o registro A para `voceagenda.app`
3. Você verá um ícone de nuvem laranja (🟠) ao lado do registro
4. Clique no ícone para ficar cinza (☁️) - isso desabilita o proxy
5. Aguarde 2-3 minutos
6. Execute: `./validate-security-headers.sh https://voceagenda.app`

**Se o score for 8/8 ou 7/8:**
- ✅ Confirmado: os headers estavam vindo do Cloudflare
- Reative o proxy (clique na nuvem cinza para ficar laranja)
- Continue procurando onde desabilitar os headers nos Métodos 1-3

**Se o score continuar 4/9:**
- ❌ O problema não é do Cloudflare
- Reative o proxy
- Entre em contato para investigar

---

### Método 5: Criar Transform Rule para REMOVER Headers

Se você não consegue encontrar onde o Cloudflare está adicionando os headers, podemos criar uma regra para REMOVÊ-LOS:

1. No menu lateral, procure por **Regras** (ou **Rules**)
2. Procure por **Regras de Transformação** (ou **Transform Rules**)
3. Se encontrar, clique em **Criar regra** (ou **Create rule**)
4. Configure:
   - **Nome:** Remover Headers Duplicados
   - **Quando:** Todas as requisições (ou `http.host eq "voceagenda.app"`)
   - **Então:** Remover cabeçalhos de resposta
   - **Headers para remover:**
     - `X-Frame-Options`
     - `X-XSS-Protection`
     - `Referrer-Policy`
     - `Access-Control-Allow-Origin`
5. Salve a regra

**Nota:** Este método só funciona se você tiver acesso a Transform Rules (planos Pro ou superior).

---

### Passo Final: Aguardar Propagação

Após desabilitar/deletar as regras:
1. Aguarde 2-3 minutos para propagação
2. Limpe o cache do Cloudflare (opcional mas recomendado)

### Limpar Cache do Cloudflare (IMPORTANTE)

Após fazer qualquer mudança, você DEVE limpar o cache:

1. No painel do Cloudflare, procure por **Cache** ou **Caching**
2. Clique em **Configuração** (ou **Configuration**)
3. Role até encontrar **Limpar Cache** (ou **Purge Cache**)
4. Clique em **Limpar Tudo** (ou **Purge Everything**)
5. Confirme a ação
6. Aguarde 2-3 minutos

### Validar Correções

Após aguardar a propagação, execute:

```bash
# Aguardar 2 minutos
sleep 120

# Validar headers
./validate-security-headers.sh https://voceagenda.app
```

## Resultado Esperado

Após remover os headers do Cloudflare:

```
========================================
Security Headers Validation
========================================

✅ x-frame-options: SAMEORIGIN ✓
✅ x-content-type-options: nosniff ✓
✅ x-xss-protection: 1; mode=block ✓
✅ referrer-policy: strict-origin-when-cross-origin ✓
✅ content-security-policy: present and unique ✓
⚠️  Content-Security-Policy: contains 'unsafe-inline' (should use nonces)
✅ permissions-policy: present and unique ✓
✅ strict-transport-security: present and unique ✓
✅ Access-Control-Allow-Origin: not present (CORS not enabled) ✓

========================================
Summary
========================================
Passed:   8
Failed:   0
Warnings: 1

Score: 8/8 checks passed
```

**Score esperado:** 8/8 (100%) com 1 warning aceitável (unsafe-inline para compatibilidade)

## Alternativa: Se Não Encontrar Transform Rules

Se você não encontrar Transform Rules no Cloudflare, os headers podem estar vindo de:

### 1. Managed Headers (Novo)

1. Vá em **Security** > **Settings**
2. Procure por "Security Headers"
3. Desabilite qualquer opção relacionada a:
   - X-Frame-Options
   - X-XSS-Protection
   - Referrer-Policy
   - CORS

### 2. Page Rules (Antigo)

1. Vá em **Rules** > **Page Rules**
2. Procure por regras que modificam headers
3. Edite ou delete as regras problemáticas

### 3. Workers (Avançado)

1. Vá em **Workers & Pages**
2. Verifique se há algum Worker ativo
3. Revise o código do Worker para ver se está adicionando headers

## Troubleshooting

### Problema: Headers ainda duplicados após desabilitar regras

**Solução:**
1. Limpe o cache do navegador (Ctrl+Shift+Delete)
2. Limpe o cache do Cloudflare
3. Aguarde mais 5 minutos
4. Teste em modo anônimo do navegador

### Problema: Não consigo encontrar as regras

**Solução:**
1. Verifique se você tem permissões de administrador no Cloudflare
2. Tente acessar diretamente: https://dash.cloudflare.com/[account-id]/voceagenda.app/rules/transform-rules
3. Entre em contato com o suporte do Cloudflare

### Problema: Site parou de funcionar após mudanças

**Solução:**
1. Reative as regras do Cloudflare temporariamente
2. Verifique os logs do Nginx: `sudo tail -f /var/log/nginx/error.log`
3. Teste o site em modo anônimo
4. Se necessário, faça rollback: 
   ```bash
   sudo cp /www/server/panel/vhost/nginx/backups/voceagenda.app.conf.backup.20260222_141652 \
          /www/server/panel/vhost/nginx/voceagenda.app.conf
   sudo nginx -t
   sudo systemctl reload nginx
   ```

## Comandos Úteis

```bash
# Ver headers brutos
curl -sI https://voceagenda.app

# Ver apenas headers de segurança
curl -sI https://voceagenda.app | grep -i "x-frame\|x-xss\|referrer\|content-security\|permissions"

# Validar headers
./validate-security-headers.sh https://voceagenda.app

# Testar integrações
./test-integrations.sh https://voceagenda.app
```

## Próximos Passos

Após remover os headers do Cloudflare e validar:

1. ✅ Testar site: https://voceagenda.app
2. ✅ Verificar console do navegador (F12) - não deve ter erros
3. ✅ Testar Stripe/MercadoPago
4. ✅ Verificar score: https://securityheaders.com/?q=voceagenda.app
5. ✅ Monitorar por 24h

---

**Data:** 2026-02-22  
**Status:** Aguardando remoção de headers do Cloudflare  
**Progresso:** 4/9 → 8/8 (após Cloudflare)
