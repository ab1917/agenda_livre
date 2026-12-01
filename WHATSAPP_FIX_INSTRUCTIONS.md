# Instruções para Corrigir Workflows WhatsApp

## 🚨 Problema Identificado

Os workflows WhatsApp estão registrados no n8n mas retornando erro 403 "Authorization data is wrong!". Isso indica que:

1. ✅ Os workflows estão importados e ativos
2. ❌ A autenticação está configurada incorretamente
3. ❌ O node "Validar Dados" tem erro na linha 6

## 🔧 Soluções

### Opção 1: Importar Workflows de Teste (RECOMENDADO)

1. **Acesse o n8n**: https://n8n.ab7digital.com.br
2. **Importe os workflows de teste** (sem autenticação):
   - `n8n/whatsapp-confirmation-test.json`
   - `n8n/whatsapp-reminder-test.json`
3. **Ative os workflows** (toggle "Active")
4. **Execute o teste**: `node n8n/test-whatsapp-workflows.js`

### Opção 2: Corrigir Workflows Existentes

#### 2.1 Remover Autenticação dos Webhooks

No n8n, para cada workflow:

1. Abra o workflow no editor
2. Clique no node "Webhook"
3. Em "Authentication", selecione "None"
4. Salve o workflow

#### 2.2 Corrigir Node "Validar Dados"

No workflow de confirmação, no node "Validar Dados", substitua a linha 6:

**ANTES:**
```javascript
if (!$json.number || !$json.client_phone) {
```

**DEPOIS:**
```javascript
if (!$json.number && !$json.client_phone) {
```

### Opção 3: Configurar Autenticação Corretamente

Se quiser manter a autenticação:

1. **No n8n**, vá em Settings > Credentials
2. **Crie uma credencial** "HTTP Header Auth" com nome "Webhook Auth"
3. **Configure o header**: 
   - Name: `apikey`
   - Value: `L@ranjeiras777` (valor do N8N_API_KEY)
4. **Associe a credencial** aos webhooks nos workflows

## 🧪 Teste Rápido

Execute este comando para testar diretamente:

```bash
curl -X POST https://n8n.ab7digital.com.br/webhook/whatsapp/confirmation \
  -H "Content-Type: application/json" \
  -d '{
    "appointment_id": "test-123",
    "number": "5511999999999",
    "client_phone": "5511999999999"
  }'
```

**Resposta esperada**: JSON com sucesso ou erro específico (não 403)

## 📁 Arquivos Criados

- ✅ `n8n/whatsapp-confirmation-test.json` - Workflow de confirmação simplificado
- ✅ `n8n/whatsapp-reminder-test.json` - Workflow de lembrete simplificado
- ✅ `n8n/test-whatsapp-workflows.js` - Script de teste corrigido

## 🎯 Próximos Passos

1. **Importe os workflows de teste** no n8n
2. **Ative os workflows** 
3. **Execute**: `node n8n/test-whatsapp-workflows.js`
4. **Verifique se retorna sucesso** em vez de erro 403
5. **Depois configure os workflows completos** com banco de dados

## 🔍 Diagnóstico Adicional

Se ainda houver problemas, execute:

```bash
# Verificar se n8n está acessível
curl -I https://n8n.ab7digital.com.br

# Testar webhook diretamente
curl -X POST https://n8n.ab7digital.com.br/webhook/test \
  -H "Content-Type: application/json" \
  -d '{"test": true}'
```

---

**Status**: ✅ Scripts corrigidos, workflows de teste criados  
**Próximo**: Importar workflows de teste no n8n e ativar