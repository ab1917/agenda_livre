# Guia de Implantação - Integração WhatsApp Agenda Livre

Este guia explica como implantar e configurar a integração WhatsApp para o Agenda Livre usando Supabase Edge Functions, n8n e Evolution API.

## Pré-requisitos

- Conta no Supabase com projeto criado
- Acesso ao n8n
- Acesso à Evolution API
- Node.js v16+ instalado

## 1. Implantação das Edge Functions no Supabase

### 1.1 Configurar o Supabase CLI

```bash
# Instalar o Supabase CLI
npm install -g supabase

# Fazer login no Supabase
supabase login
```

### 1.2 Implantar a função Edge evolution-proxy

```bash
# Navegar até a pasta do projeto
cd /www/wwwroot/agenda_livre

# Executar o script de implantação
./supabase/scripts/deploy-evolution-proxy.sh
```

### 1.3 Implantar a função Edge send-whatsapp (se ainda não estiver implantada)

```bash
# Definir variáveis de ambiente necessárias
supabase secrets set N8N_WEBHOOK_URL="https://n8n.ab7digital.com.br/webhook/evolution-api" N8N_API_KEY="28afae9c-82ba-4b78-9a3c-85cbd4806e7d"

# Implantar a função
supabase functions deploy send-whatsapp --project-ref "oujlbmfqsgwsxddgualz"
```

## 2. Configuração do n8n

### 2.1 Importar o fluxo de trabalho

1. Acesse o painel do n8n em https://n8n.ab7digital.com.br
2. Vá para "Workflows" e clique em "Import from File"
3. Selecione o arquivo `/www/wwwroot/agenda_livre/n8n/whatsapp-integration-workflow.json`
4. Clique em "Import"

### 2.2 Configurar credenciais da Evolution API

1. No fluxo de trabalho importado, clique no nó "Send WhatsApp Message"
2. Em "Authentication", configure as credenciais:
   - Nome: Evolution API
   - Header Name: apikey
   - Header Value: 429683C4C977415CAAFCCE10F7D57E11
3. Salve as credenciais
4. Repita o processo para os nós "Check Connection Status" e "Create WhatsApp Instance"

### 2.3 Ativar o fluxo de trabalho

1. Clique no botão "Activate" no canto superior direito
2. Confirme que o webhook está ativo

## 3. Teste da Integração

### 3.1 Testar com o script de teste

```bash
# Navegar até a pasta do projeto
cd /www/wwwroot/agenda_livre

# Executar o script de teste
node test-cloud-integration.js
```

### 3.2 Verificar resultados

- Verifique se todas as chamadas foram bem-sucedidas
- Se houver erros, consulte as seções de solução de problemas abaixo

## 4. Configuração para Novos Clientes

### 4.1 Executar o script de configuração

```bash
# Navegar até a pasta do projeto
cd /www/wwwroot/agenda_livre

# Executar o script de configuração
./n8n/setup-whatsapp-integration.sh
```

### 4.2 Seguir as instruções do script

- Forneça o nome do cliente
- Forneça o número de telefone para testes
- Escaneie o QR Code quando solicitado

## 5. Solução de Problemas

### 5.1 Problemas com as Edge Functions

- Verifique se as funções estão implantadas no Supabase
- Verifique os logs das funções no painel do Supabase
- Certifique-se de que as variáveis de ambiente estão configuradas corretamente

### 5.2 Problemas com o n8n

- Verifique se o fluxo de trabalho está ativo
- Verifique os logs de execução do fluxo de trabalho
- Certifique-se de que as credenciais estão configuradas corretamente

### 5.3 Problemas com a Evolution API

- Verifique se a Evolution API está acessível
- Verifique se a chave API está correta
- Verifique se as instâncias WhatsApp estão funcionando corretamente

## 6. Manutenção

### 6.1 Monitoramento

- Monitore os logs das Edge Functions no painel do Supabase
- Monitore os logs de execução do n8n
- Verifique regularmente o status das instâncias WhatsApp

### 6.2 Atualizações

- Mantenha o n8n atualizado
- Atualize as Edge Functions conforme necessário
- Mantenha a Evolution API atualizada

## 7. Referências

- [Documentação do Supabase Edge Functions](https://supabase.com/docs/guides/functions)
- [Documentação do n8n](https://docs.n8n.io/)
- [Documentação da Evolution API](https://docs.evolution-api.com/)
- [Guia de Integração WhatsApp](/www/wwwroot/agenda_livre/n8n/docs/WHATSAPP-INTEGRATION-GUIDE.md)
- [Documentação Técnica](/www/wwwroot/agenda_livre/n8n/docs/TECHNICAL-DOCUMENTATION.md)
