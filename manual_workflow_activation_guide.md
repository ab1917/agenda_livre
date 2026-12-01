# Guia para Ativação Manual do Workflow N8N

## Problema Identificado

O webhook do N8N não está funcionando porque o workflow **não está ativo**. <mcreference link="https://n8n.ab7digital.com.br/webhook/evolution-api-multi/evolution-api/connection-status/:instanceName" index="0">0</mcreference>

**Erro atual:** `404 - The requested webhook "GET evolution-api-multi/evolution-api/connection-status/:instanceName" is not registered.`

## Solução: Ativação Manual

### Passo 1: Acessar o N8N
1. Abra o navegador e vá para: https://n8n.ab7digital.com.br
2. Faça login com as credenciais:
   - **Email:** `abmessias.ti@gmail.com`
   - **Senha:** `L@ranjeiras777`

### Passo 2: Importar o Workflow
1. Na interface do N8N, clique em **"Workflows"** no menu lateral
2. Clique no botão **"+ Add workflow"** ou **"Import"**
3. Copie o conteúdo do arquivo: `/www/wwwroot/agenda_livre/n8n/whatsapp_connection_workflow_multi_client.json`
4. Cole no campo de importação
5. Clique em **"Import workflow"**

### Passo 3: Ativar o Workflow
1. Após importar, você estará no editor do workflow
2. No canto superior direito, encontre o **toggle de ativação**
3. Clique para **ATIVAR** o workflow (deve ficar verde/ligado)
4. Aguarde a confirmação de que o workflow está ativo

### Passo 4: Verificar o Webhook
1. Com o workflow ativo, o webhook estará disponível em:
   ```
   https://n8n.ab7digital.com.br/webhook/evolution-api-multi/evolution-api/connection-status/:instanceName
   ```

2. Para testar, execute:
   ```bash
   node test_n8n_webhook.cjs
   ```

## Configurações Importantes

### URLs Corretas Configuradas:
- **N8N Base URL:** `https://n8n.ab7digital.com.br`
- **Evolution API:** `https://evolution-api.ab7digital.com.br`
- **Supabase:** `https://oujlbmfqsgwsxddgualz.supabase.co`

### Webhook Path Configurado:
- **Path:** `evolution-api/connection-status/:instanceName`
- **Webhook ID:** `evolution-api-multi`
- **Método:** `GET` e `POST`

## Teste Após Ativação

Após ativar o workflow, execute o teste:

```bash
node test_n8n_webhook.cjs
```

**Resultado esperado:**
- Status `200` ou `405` (método não permitido) em vez de `404`
- Resposta do N8N em vez de "webhook not registered"

## Troubleshooting

### Se ainda não funcionar:

1. **Verificar se o workflow está realmente ativo:**
   - No N8N, vá em "Executions" para ver se há execuções
   - O toggle deve estar verde/ativo

2. **Verificar logs do N8N:**
   - Procure por erros nos logs do container/serviço N8N

3. **Verificar configurações do webhook:**
   - No editor do workflow, clique no nó "Webhook Multi-Instance"
   - Confirme que o path está: `evolution-api/connection-status/:instanceName`
   - Confirme que o webhook ID está: `evolution-api-multi`

4. **Reiniciar o N8N (se necessário):**
   ```bash
   # Se usando Docker
   docker restart n8n-container
   
   # Se usando PM2 ou similar
   pm2 restart n8n
   ```

## Próximos Passos

Após ativar o workflow:

1. **Testar integração completa:**
   ```bash
   node test-whatsapp-fixes.js
   ```

2. **Verificar se os erros 301/401 foram resolvidos**

3. **Testar criação de instâncias WhatsApp**

---

**Nota:** Este processo deve resolver o erro `404` do webhook e permitir que a integração WhatsApp + N8N + Supabase funcione corretamente.