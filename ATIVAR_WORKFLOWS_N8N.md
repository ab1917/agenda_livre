# 🚀 Como Ativar os Workflows WhatsApp no n8n

## ❌ **Problema Identificado**
Os testes mostraram erro 404 nos webhooks, indicando que os workflows não estão ativos no n8n.

```
❌ Erro no webhook de confirmação: 404 
"The requested webhook POST /webhook/whatsapp/confirmation is not registered."
"The workflow must be active for a production URL to run successfully."
```

## ✅ **Solução: Ativar Workflows Manualmente**

### **Passo 1: Acessar o n8n**
1. Acesse: https://n8n.ab7digital.com.br
2. Faça login com suas credenciais

### **Passo 2: Importar Workflows (se necessário)**
Se os workflows não existirem:

1. **Clique em "Import from File"** ou use Ctrl+O
2. **Importe os arquivos:**
   - `n8n/whatsapp-confirmation-with-email.json` (principal)
   - `n8n/whatsapp-confirmation-enhanced.json` (backup)

### **Passo 3: Ativar os Workflows**
Para cada workflow importado:

1. **Abra o workflow** clicando nele
2. **Localize o toggle "Active"** no canto superior direito
3. **Clique para ativar** (deve ficar verde/azul)
4. **Verifique se aparece "Active"** no status

### **Passo 4: Configurar Credenciais**
Certifique-se de que as credenciais estão configuradas:

#### **Evolution API:**
- **Nome:** Evolution account
- **Base URL:** URL da sua instância Evolution
- **API Key:** Sua chave da Evolution API

#### **Supabase:**
- **Nome:** Supabase account  
- **Host:** https://oujlbmfqsgwsxddgualz.supabase.co
- **API Key:** Sua chave do Supabase

#### **SMTP (para email):**
- **Nome:** SMTP account
- **Host:** smtp.gmail.com (ou seu provedor)
- **Port:** 587
- **Security:** STARTTLS
- **Username:** seu-email@dominio.com
- **Password:** sua-senha-de-app

#### **Header Auth (webhook):**
- **Nome:** Header Auth account
- **Name:** X-API-Key
- **Value:** whatsapp-webhook-2024

## 🧪 **Testar se Funcionou**

### **Teste Rápido:**
```bash
node n8n/test-webhook-manual.js
```

### **Teste Completo:**
```bash
node n8n/test-whatsapp-workflows.js
```

### **Teste Real:**
1. Acesse a página pública de agendamento
2. Faça um agendamento de teste
3. Verifique se recebe WhatsApp e email

## 📋 **Checklist de Verificação**

- [ ] n8n acessível em https://n8n.ab7digital.com.br
- [ ] Workflow "Confirmação de Agendamento com Email" importado
- [ ] Workflow está **ATIVO** (toggle verde/azul)
- [ ] Credenciais Evolution API configuradas
- [ ] Credenciais Supabase configuradas  
- [ ] Credenciais SMTP configuradas
- [ ] Credenciais Header Auth configuradas
- [ ] Webhook responde com status 200
- [ ] Teste real funciona (WhatsApp + Email)

## 🔧 **Scripts de Ajuda**

### **Ativar Workflows Automaticamente:**
```bash
# Configure N8N_API_KEY no .env primeiro
node n8n/activate-workflows.js
```

### **Teste Manual dos Webhooks:**
```bash
node n8n/test-webhook-manual.js
```

### **Verificar Status dos Workflows:**
```bash
node n8n/check-workflows-status.js
```

## ⚠️ **Problemas Comuns**

### **Webhook 404:**
- ✅ **Solução:** Ativar o workflow no n8n

### **Webhook 500:**
- ✅ **Solução:** Verificar credenciais (Evolution API, Supabase)

### **Email não envia:**
- ✅ **Solução:** Configurar credenciais SMTP

### **WhatsApp não envia:**
- ✅ **Solução:** Verificar Evolution API e conexão WhatsApp

## 🎯 **Resultado Esperado**

Após ativar os workflows:
- ✅ Webhook confirmação: Status 200
- ✅ Webhook lembrete: Status 200  
- ✅ Agendamentos recebem WhatsApp + Email
- ✅ Logs são registrados no Supabase

## 📞 **Suporte**

Se ainda houver problemas:
1. Verifique os logs de execução no n8n
2. Teste as credenciais individualmente
3. Verifique se as tabelas do Supabase estão acessíveis
4. Execute o script SQL de correção se necessário