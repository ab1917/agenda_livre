# 🚀 Guia Completo de Configuração - Agenda Livre

Este guia irá te ajudar a configurar completamente o sistema Agenda Livre com integração WhatsApp.

## 📋 Pré-requisitos

- ✅ Node.js instalado
- ✅ Evolution API configurada e rodando
- ✅ n8n configurado e rodando
- ✅ Supabase configurado
- ✅ Nginx configurado (para produção)

## 🔧 Passo 1: Configuração das Variáveis de Ambiente

1. Copie o arquivo `.env.example` para `.env`:
```bash
cp .env.example .env
```

2. Edite o arquivo `.env` com suas configurações:
```bash
nano .env
```

### Variáveis Obrigatórias:

```env
# Supabase
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=sua_chave_anonima

# Evolution API
EVOLUTION_API_URL=https://evo.ab7digital.com.br
EVOLUTION_API_KEY=sua_chave_evolution_api
VITE_EVOLUTION_API_URL=https://evo.ab7digital.com.br
VITE_EVOLUTION_API_KEY=sua_chave_evolution_api

# n8n
N8N_WEBHOOK_URL=https://n8n.ab7digital.com.br/webhook/
N8N_API_KEY=sua_chave_n8n
VITE_N8N_WEBHOOK_URL=https://n8n.ab7digital.com.br/webhook/
VITE_N8N_API_KEY=sua_chave_n8n

# Aplicação
VITE_APP_URL=https://voceagenda.app
VITE_APP_DOMAIN=voceagenda.app
```

## 🔧 Passo 2: Instalação e Configuração Automática

1. Execute o script de configuração automática:
```bash
node setup-system.js
```

Este script irá:
- ✅ Verificar todas as variáveis de ambiente
- ✅ Instalar dependências se necessário
- ✅ Testar conexões com Supabase, Evolution API e n8n
- ✅ Construir a aplicação frontend

## 🔧 Passo 3: Configurar Webhooks da Evolution API

1. Execute o script de configuração de webhooks:
```bash
node configure-webhooks.js
```

Este script irá:
- ✅ Listar todas as instâncias existentes na Evolution API
- ✅ Configurar webhooks para cada instância
- ✅ Configurar webhook global como fallback
- ✅ Verificar se os webhooks foram configurados corretamente

## 🔧 Passo 4: Importar Workflow do n8n

1. Acesse seu painel do n8n
2. Importe o arquivo: `n8n/whatsapp_connection_workflow_multi_client.json`
3. Configure as credenciais do Supabase no workflow
4. Ative o workflow

## 🔧 Passo 5: Iniciar o Servidor API

1. Inicie o servidor que irá receber os webhooks:
```bash
npm run server
```

Ou para desenvolvimento com auto-reload:
```bash
npm run server:dev
```

O servidor irá rodar na porta 3000 e estará disponível em:
- 📡 Webhook endpoint: `http://localhost:3000/api/evolution-api/connection-status/:instanceName`
- 🏥 Health check: `http://localhost:3000/api/health`
- 🔍 Test DB: `http://localhost:3000/api/test-db`

## 🔧 Passo 6: Configurar Nginx (Produção)

O arquivo `nginx.conf` já está configurado para:
- ✅ Servir arquivos estáticos da pasta `dist/`
- ✅ Fazer proxy das rotas `/api/` para `localhost:3000`
- ✅ Configurar headers de segurança
- ✅ Suporte a SPA (Single Page Application)

## 🧪 Passo 7: Testar o Sistema

### 7.1 Testar Conexões
```bash
# Testar servidor API
curl http://localhost:3000/api/health

# Testar conexão com banco
curl http://localhost:3000/api/test-db
```

### 7.2 Testar Criação de Instância WhatsApp

1. Acesse o painel administrativo
2. Vá para "Conexão WhatsApp"
3. Crie uma nova instância
4. Verifique se o QR Code é gerado
5. Escaneie o QR Code com WhatsApp
6. Verifique se o status muda para "Conectado"

### 7.3 Testar Agendamento

1. Acesse a página pública de agendamento
2. Faça um agendamento de teste
3. Verifique se a mensagem de confirmação é enviada via WhatsApp
4. Verifique os logs no servidor API

## 📊 Monitoramento e Logs

### Logs do Servidor API
O servidor API registra todos os webhooks recebidos:
```bash
# Ver logs em tempo real
tail -f /var/log/agenda-livre-api.log
```

### Logs no Supabase
Verifique a tabela `automation_logs` para ver todos os eventos:
```sql
SELECT * FROM automation_logs ORDER BY created_at DESC LIMIT 10;
```

### Logs no n8n
Verifique as execuções do workflow no painel do n8n.

## 🔧 Comandos Úteis

```bash
# Instalar dependências
npm install

# Construir aplicação
npm run build

# Iniciar servidor de desenvolvimento (frontend)
npm run dev

# Iniciar servidor API
npm run server

# Iniciar servidor API com auto-reload
npm run server:dev

# Testar configuração completa
node setup-system.js

# Configurar webhooks
node configure-webhooks.js

# Verificar status das instâncias
node -e "require('./configure-webhooks.js').listInstances()"
```

## 🐛 Solução de Problemas

### Problema: Webhook não está sendo recebido

1. Verifique se o servidor API está rodando:
```bash
curl http://localhost:3000/api/health
```

2. Verifique se o nginx está fazendo proxy corretamente:
```bash
curl https://voceagenda.app/api/health
```

3. Verifique os logs do servidor API

4. Reconfigure o webhook:
```bash
node configure-webhooks.js
```

### Problema: QR Code não está sendo atualizado

1. Verifique se o webhook está configurado corretamente
2. Verifique os logs do servidor API
3. Verifique a tabela `whatsapp_connection` no Supabase

### Problema: Mensagens não estão sendo enviadas

1. Verifique se o workflow do n8n está ativo
2. Verifique as credenciais do Supabase no n8n
3. Verifique os logs de execução no n8n
4. Verifique a tabela `automation_logs` no Supabase

## 📞 Suporte

Se você encontrar problemas:

1. Verifique os logs do servidor API
2. Verifique a tabela `automation_logs` no Supabase
3. Verifique as execuções do workflow no n8n
4. Execute novamente os scripts de configuração

## 🎉 Sistema Funcionando!

Quando tudo estiver configurado corretamente, você terá:

- ✅ Aplicação frontend rodando
- ✅ Servidor API recebendo webhooks
- ✅ Evolution API enviando eventos
- ✅ n8n processando automações
- ✅ WhatsApp conectado e enviando mensagens
- ✅ Agendamentos funcionando com confirmações automáticas

**Parabéns! Seu sistema Agenda Livre está funcionando! 🚀**