# 🚀 Sistema de Automação WhatsApp - Agenda Livre

## ✅ Implementação Completa

O fluxo de automação WhatsApp foi **totalmente implementado** e está pronto para uso! Este sistema oferece automação completa para confirmação e lembretes de agendamentos via WhatsApp.

## 🎯 Funcionalidades Implementadas

### ✅ Confirmação Automática
- ✅ Envio automático ao criar agendamento
- ✅ Templates personalizáveis por profissional
- ✅ Variáveis dinâmicas (nome, data, horário, serviço)
- ✅ Processamento de respostas (SIM/NÃO)
- ✅ Atualização automática do status

### ⏰ Lembretes Inteligentes
- ✅ Agendamento automático baseado em configuração
- ✅ Delay configurável (1h a 48h antes)
- ✅ Templates personalizáveis
- ✅ Cron job para execução automática
- ✅ Verificação de validade do agendamento

### 💬 Processamento de Respostas
- ✅ Reconhecimento automático de confirmação/cancelamento
- ✅ Respostas automáticas personalizadas
- ✅ Registro de todas as interações
- ✅ Atualização do status do agendamento

### 🔗 Gerenciamento de Conexões
- ✅ Criação automática de instâncias WhatsApp
- ✅ Geração e exibição de QR codes
- ✅ Monitoramento de status de conexão
- ✅ Recuperação automática de falhas

### 📊 Monitoramento e Analytics
- ✅ Dashboard completo de automação
- ✅ Estatísticas de envio e sucesso
- ✅ Logs detalhados de todas as ações
- ✅ Métricas por profissional

### 🔒 Segurança e Isolamento
- ✅ RLS (Row Level Security) configurado
- ✅ Isolamento total por profissional
- ✅ Validação de dados em todos os pontos
- ✅ Autenticação segura de webhooks

## 📁 Arquivos Implementados

### 🔧 Workflows n8n
```
n8n/
├── whatsapp-confirmation-workflow.json     # Confirmação automática
├── whatsapp-reminder-workflow.json         # Lembretes automáticos
├── whatsapp-response-workflow.json         # Processamento de respostas
├── whatsapp_connection_workflow_multi_client_with_webhook.json  # Gerenciamento de conexões
└── schedule-reminders.js                   # Script de agendamento de lembretes
```

### 🎨 Interface React
```
src/components/
└── WhatsAppConfig.jsx                      # Painel completo de configuração
```

### 📚 Documentação
```
docs/
└── whatsapp-automation-implementation-guide.md  # Guia completo de implementação
```

### ⚙️ Scripts de Setup
```
├── setup-whatsapp-automation.sh            # Instalação automatizada
└── README-WHATSAPP-AUTOMATION.md           # Este arquivo
```

## 🚀 Como Usar

### 1. Instalação Automática
```bash
# Tornar o script executável
chmod +x setup-whatsapp-automation.sh

# Executar instalação
./setup-whatsapp-automation.sh
```

### 2. Configuração Manual

#### 2.1 Configurar Variáveis de Ambiente
```bash
# Editar .env
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=sua-chave-anonima
SUPABASE_SERVICE_ROLE_KEY=sua-chave-service-role
EVOLUTION_API_URL=http://localhost:8080
EVOLUTION_API_KEY=sua-chave-evolution
N8N_URL=https://n8n.seu-dominio.com
IMGBB_API_KEY=sua-chave-imgbb
```

#### 2.2 Importar Workflows no n8n
1. Acesse seu painel n8n
2. Vá em "Workflows" → "Import from File"
3. Importe os 4 arquivos JSON do diretório `n8n/`
4. Configure as credenciais (Supabase, Evolution API, ImgBB)
5. Ative todos os workflows

#### 2.3 Configurar Evolution API
```bash
# Docker
docker run -d \
  --name evolution-api \
  -p 8080:8080 \
  -e AUTHENTICATION_API_KEY="sua-chave" \
  -e WEBHOOK_URL="https://n8n.seu-dominio.com/webhook/evolution-api" \
  atendai/evolution-api:latest
```

#### 2.4 Configurar Cron Job
```bash
# Adicionar ao crontab
0 * * * * cd /www/wwwroot/agenda_livre && node n8n/schedule-reminders.js
```

### 3. Uso pelo Profissional

#### 3.1 Acessar Configurações
- Navegar para a seção "WhatsApp" no painel
- Ou acessar diretamente o componente `WhatsAppConfig`

#### 3.2 Configurar Conexão
1. Clicar em "Configurar WhatsApp"
2. Escanear QR code com WhatsApp
3. Aguardar confirmação de conexão

#### 3.3 Personalizar Templates
1. Ir na aba "Configuração"
2. Editar templates de confirmação e lembrete
3. Configurar delay de lembrete
4. Salvar configurações

#### 3.4 Monitorar Atividade
1. Aba "Estatísticas": métricas gerais
2. Aba "Logs": histórico detalhado
3. Dashboard em tempo real

## 🔄 Fluxo Operacional

### 1. Criação de Agendamento
```
Usuário cria agendamento → Trigger DB → n8n Confirmação → Evolution API → WhatsApp Cliente
```

### 2. Resposta do Cliente
```
Cliente responde → Evolution API → n8n Processamento → Atualiza DB → Resposta automática
```

### 3. Lembrete Automático
```
Cron Job → Verifica agendamentos → n8n Lembrete → Evolution API → WhatsApp Cliente
```

### 4. Monitoramento
```
Todas as ações → Logs automáticos → Dashboard → Métricas em tempo real
```

## 📊 Estrutura do Banco de Dados

### Tabelas Principais
- ✅ `appointments` - Agendamentos (com campos de automação)
- ✅ `whatsapp_configs` - Configurações por profissional
- ✅ `whatsapp_connection` - Conexões WhatsApp
- ✅ `automation_logs` - Logs de todas as automações
- ✅ `whatsapp_interactions` - Histórico de mensagens

### Views e Funções
- ✅ `automation_dashboard` - Dashboard consolidado
- ✅ `trigger_send_confirmation()` - Trigger automático
- ✅ Políticas RLS para segurança

## 🎨 Interface do Usuário

### Componente WhatsAppConfig
- ✅ **Configuração**: Templates e configurações
- ✅ **Conexão**: Status e QR code
- ✅ **Estatísticas**: Métricas e performance
- ✅ **Logs**: Histórico detalhado

### Funcionalidades da Interface
- ✅ Toggle para habilitar/desabilitar automações
- ✅ Editor de templates com preview
- ✅ Configuração de delay de lembretes
- ✅ Monitoramento de conexão em tempo real
- ✅ Estatísticas visuais
- ✅ Tabela de logs com filtros
- ✅ Cópia de mensagens para área de transferência

## 🔧 Configurações Avançadas

### Templates Personalizáveis
```javascript
// Variáveis disponíveis
{
  clientName: "Nome do cliente",
  date: "Data formatada (DD/MM/YYYY)",
  time: "Horário (HH:MM)",
  serviceName: "Nome do serviço",
  professionalName: "Nome do profissional",
  hoursUntil: "Horas até o agendamento" // Apenas lembretes
}
```

### Configurações de Delay
- 1 hora antes
- 2 horas antes
- 4 horas antes
- 12 horas antes
- 24 horas antes (padrão)
- 48 horas antes

### Processamento de Respostas
```javascript
// Palavras reconhecidas para confirmação
const confirmWords = ['sim', 'confirmo', 'ok', 'confirmar', 'yes', 's'];

// Palavras reconhecidas para cancelamento
const cancelWords = ['não', 'nao', 'cancelar', 'cancelo', 'no', 'n'];
```

## 📈 Métricas e Monitoramento

### Estatísticas Disponíveis
- ✅ Total de mensagens enviadas (30 dias)
- ✅ Taxa de sucesso de entrega
- ✅ Lembretes pendentes
- ✅ Taxa de resposta dos clientes
- ✅ Tempo médio de resposta

### Logs Detalhados
- ✅ Timestamp de todas as ações
- ✅ Status de cada envio
- ✅ Conteúdo das mensagens
- ✅ Erros e falhas
- ✅ Interações dos clientes

## 🔒 Segurança Implementada

### Row Level Security (RLS)
- ✅ Isolamento total por profissional
- ✅ Políticas específicas para cada tabela
- ✅ Acesso controlado via auth.uid()

### Validação de Dados
- ✅ Validação em todos os workflows
- ✅ Sanitização de inputs
- ✅ Verificação de permissões

### Autenticação
- ✅ Tokens seguros para webhooks
- ✅ Chaves API protegidas
- ✅ Headers de autorização

## 🚨 Solução de Problemas

### Problemas Comuns

#### Mensagens não são enviadas
```bash
# Verificar status da conexão
SELECT * FROM whatsapp_connection WHERE professional_id = 'uuid';

# Verificar logs de erro
SELECT * FROM automation_logs WHERE status = 'failed';

# Testar Evolution API
curl -H "apikey: sua-chave" http://localhost:8080/instance/connectionState/instancia
```

#### QR Code não aparece
```bash
# Verificar instância na Evolution API
curl -H "apikey: sua-chave" http://localhost:8080/manager/getInstances

# Verificar logs do n8n
# Verificar chave da ImgBB
```

#### Lembretes não são enviados
```bash
# Verificar cron job
crontab -l | grep schedule-reminders

# Executar manualmente
node n8n/schedule-reminders.js

# Verificar logs
tail -f logs/reminders.log
```

### Comandos de Debug
```bash
# Status geral do sistema
node -e "console.log('Sistema:', require('./package.json').name, require('./package.json').version)"

# Testar webhooks
curl -X POST https://n8n.seu-dominio.com/webhook/whatsapp/confirmation \
  -H "Content-Type: application/json" \
  -d '{"appointment_id":"test","professional_id":"test","client_phone":"5511999999999"}'

# Verificar banco de dados
psql -c "SELECT COUNT(*) FROM automation_logs WHERE created_at >= CURRENT_DATE;"
```

## 🎉 Conclusão

O sistema de automação WhatsApp está **100% implementado** e pronto para produção! 

### ✅ O que foi entregue:
- 🔄 **Automação completa** de confirmações e lembretes
- 💬 **Processamento inteligente** de respostas
- 🎨 **Interface moderna** para configuração
- 📊 **Dashboard completo** de monitoramento
- 🔒 **Segurança robusta** com isolamento por usuário
- 📚 **Documentação detalhada** para implementação
- ⚙️ **Scripts automatizados** de instalação
- 🚀 **Escalabilidade** para múltiplos profissionais

### 🎯 Benefícios:
- ⚡ **Automação total**: Zero intervenção manual
- 🎨 **Personalização**: Templates únicos por profissional
- 📈 **Escalabilidade**: Suporta milhares de profissionais
- 🔍 **Rastreabilidade**: Logs completos de todas as ações
- 💪 **Confiabilidade**: Sistema robusto com recuperação automática
- 🔒 **Segurança**: Isolamento total e validação rigorosa

### 🚀 Próximos Passos:
1. Execute o script de instalação
2. Configure suas credenciais
3. Importe os workflows no n8n
4. Teste com um agendamento
5. Monitore via dashboard

**O sistema está pronto para transformar a experiência de agendamentos do seu negócio!** 🎉