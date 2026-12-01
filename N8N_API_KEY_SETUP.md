# Configuração da Chave de API do n8n

## Nova Chave Gerada

**Chave de 64 caracteres:**
```
ae7da0f230c79facd5a24a52343d9b81ae6450d1049834e658c5aa91b535eadd
```

## Passos para Configuração

### 1. Configurar no n8n

1. **Acesse o painel do n8n**
2. **Vá para Credentials (Credenciais)**
3. **Encontre ou crie a credencial "Header Auth account"**
4. **Configure os seguintes valores:**
   - **Nome do cabeçalho:** `apikey`
   - **Valor:** `ae7da0f230c79facd5a24a52343d9b81ae6450d1049834e658c5aa91b535eadd`

### 2. Verificar Workflows

Os seguintes workflows devem usar esta credencial:
- `whatsapp-confirmation-workflow.json`
- `whatsapp-response-processing-workflow.json`
- Outros workflows que usam "Header Auth account" (ID: MZejFtOVZXlCvjoF)

### 3. Configurar Variáveis de Ambiente

**No Supabase Edge Functions:**
```bash
N8N_API_KEY=ae7da0f230c79facd5a24a52343d9b81ae6450d1049834e658c5aa91b535eadd
```

**No arquivo .env.n8n (se aplicável):**
```bash
N8N_API_KEY=ae7da0f230c79facd5a24a52343d9b81ae6450d1049834e658c5aa91b535eadd
```

### 4. Testar a Integração

Após configurar a chave, execute o teste:
```bash
node test-whatsapp-integration.js
```

## Segurança

⚠️ **IMPORTANTE:**
- Esta chave deve ser mantida em segredo
- Não compartilhe esta chave em repositórios públicos
- Use variáveis de ambiente para armazenar a chave
- Considere rotacionar a chave periodicamente

## Arquivos Atualizados

✅ **Já configurado automaticamente:**
- `/supabase/functions/_shared/config.ts` - Chave atualizada
- `/supabase/functions/send-whatsapp/index.ts` - Usa a configuração compartilhada

## Verificação

Para verificar se a configuração está correta:

1. **Verifique se o n8n aceita a nova chave**
2. **Execute um teste de envio de WhatsApp**
3. **Monitore os logs do n8n para erros de autenticação**

---

**Data de geração:** $(date)
**Método:** Node.js crypto.randomBytes(32).toString('hex')
**Comprimento:** 64 caracteres hexadecimais