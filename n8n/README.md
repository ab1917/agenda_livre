# Sistema de Lembretes WhatsApp com n8n

Este sistema automatiza o envio de lembretes via WhatsApp usando n8n e Evolution API.

## 📋 Pré-requisitos

### 1. n8n Instalado e Configurado
```bash
# Instalar n8n globalmente
npm install -g n8n

# Ou usar Docker
docker run -it --rm --name n8n -p 5678:5678 n8nio/n8n
```

### 2. Evolution API Configurada
- Instância do Evolution API rodando
- WhatsApp conectado e funcionando
- API key configurada

### 3. Dependências Node.js
```bash
npm install node-cron node-fetch @supabase/supabase-js
```

## 🚀 Configuração

### Passo 1: Importar Workflow no n8n

1. Acesse o n8n em `http://localhost:5678`
2. Vá em **Workflows** → **Import from file**
3. Selecione o arquivo `whatsapp-reminder-workflow.json`
4. Clique em **Import**

### Passo 2: Configurar Credenciais do Supabase

1. No n8n, vá em **Credentials**
2. Clique em **Add Credential**
3. Selecione **Supabase**
4. Configure:
   - **Name**: `Supabase - Agenda Livre`
   - **Host**: `https://oujlbmfqsgwsxddgualz.supabase.co`
   - **Service Role Secret**: `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im91amxibWZxc2d3c3hkZGd1YWx6Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTczNzk5NzE0NSwiZXhwIjoyMDUzNTczMTQ1fQ.Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8`

### Passo 3: Ativar o Workflow

1. Abra o workflow importado
2. Clique no botão **Active** no canto superior direito
3. Verifique se todos os nós estão configurados corretamente

### Passo 4: Configurar Variáveis de Ambiente

No n8n, configure as seguintes variáveis de ambiente:

```bash
# Supabase
VITE_SUPABASE_URL=https://oujlbmfqsgwsxddgualz.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im91amxibWZxc2d3c3hkZGd1YWx6Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTczNzk5NzE0NSwiZXhwIjoyMDUzNTczMTQ1fQ.Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8

# n8n Webhook
N8N_WEBHOOK_URL=http://localhost:5678/webhook/whatsapp-reminder
```

## 🔧 Como Usar

### Teste Manual do Workflow

```bash
# Testar o workflow
node test_n8n_workflow.cjs
```

### Configurar Agendador Automático

```bash
# Testar o agendador uma vez
node setup_reminder_scheduler.cjs --test

# Executar o agendador continuamente
node setup_reminder_scheduler.cjs
```

### Configurar como Serviço (Systemd)

Crie o arquivo `/etc/systemd/system/reminder-scheduler.service`:

```ini
[Unit]
Description=Agenda Livre - Reminder Scheduler
After=network.target

[Service]
Type=simple
User=root
WorkingDirectory=/www/wwwroot/agenda_livre
ExecStart=/usr/bin/node setup_reminder_scheduler.cjs
Restart=always
RestartSec=10
Environment=NODE_ENV=production
Environment=N8N_WEBHOOK_URL=http://localhost:5678/webhook/whatsapp-reminder

[Install]
WantedBy=multi-user.target
```

Ativar o serviço:

```bash
sudo systemctl daemon-reload
sudo systemctl enable reminder-scheduler
sudo systemctl start reminder-scheduler
sudo systemctl status reminder-scheduler
```

## 📊 Fluxo do Sistema

### 1. Agendador (setup_reminder_scheduler.cjs)
- Executa a cada 30 minutos
- Busca agendamentos que precisam de lembrete (24h antes)
- Envia webhook para o n8n

### 2. Workflow n8n (whatsapp-reminder-workflow.json)
- Recebe webhook com dados do agendamento
- Valida dados de entrada
- Busca informações do agendamento no Supabase
- Verifica configurações de WhatsApp
- Prepara mensagem personalizada
- Envia via Evolution API
- Registra logs
- Atualiza status do agendamento

### 3. Estrutura da Mensagem

Template padrão:
```
⏰ *Lembrete de Agendamento*

Bom dia {clientName}! 👋

Lembramos que você tem um agendamento marcado:

📅 *Data:* {weekday}, {day} de {month} de {year}
⏰ *Horário:* {time}
💼 *Serviço:* {serviceName}
👨‍⚕️ *Profissional:* {professionalName}

📆 Faltam *{daysUntil} dia(s)* para seu agendamento.

Por favor, confirme sua presença respondendo:
✅ *SIM* - para confirmar
❌ *CANCELAR* - para cancelar
📅 *REAGENDAR* - para remarcar

📱 Em caso de dúvidas, entre em contato conosco.

*Código do agendamento:* {appointmentCode}

Obrigado! 😊
```

## 🔍 Monitoramento

### Logs do Agendador
```bash
# Ver logs em tempo real
sudo journalctl -u reminder-scheduler -f

# Ver logs das últimas 24h
sudo journalctl -u reminder-scheduler --since "24 hours ago"
```

### Logs do n8n
- Acesse o n8n em `http://localhost:5678`
- Vá em **Executions** para ver histórico
- Clique em uma execução para ver detalhes

### Logs no Supabase
```sql
-- Ver logs de automação
SELECT * FROM automation_logs 
WHERE event_type = 'reminder' 
ORDER BY created_at DESC 
LIMIT 50;

-- Ver agendamentos com lembrete enviado
SELECT id, client_name, appointment_date, appointment_time, reminder_sent, reminder_sent_at
FROM appointments 
WHERE reminder_sent = true 
ORDER BY reminder_sent_at DESC 
LIMIT 50;
```

## 🛠️ Troubleshooting

### Problema: Webhook não funciona
**Solução:**
1. Verifique se o n8n está rodando
2. Confirme se o workflow está ativo
3. Teste a URL do webhook manualmente

### Problema: Mensagens não são enviadas
**Solução:**
1. Verifique se a Evolution API está conectada
2. Confirme as credenciais da API
3. Teste envio manual via Evolution API

### Problema: Agendamentos não são encontrados
**Solução:**
1. Verifique se `reminder_enabled = true` em `whatsapp_configs`
2. Confirme se há agendamentos futuros
3. Verifique se `client_phone` não é nulo

### Problema: Credenciais do Supabase
**Solução:**
1. Use a service role key, não a anon key
2. Verifique se as políticas RLS permitem acesso
3. Teste conexão com Supabase diretamente

## 📈 Melhorias Futuras

- [ ] Interface web para gerenciar templates
- [ ] Múltiplos horários de lembrete
- [ ] Lembretes por SMS
- [ ] Confirmação automática via WhatsApp
- [ ] Reagendamento via WhatsApp
- [ ] Métricas e dashboards
- [ ] Notificações para profissionais

## 🔐 Segurança

- Use HTTPS em produção
- Mantenha as API keys seguras
- Configure firewall adequadamente
- Monitore logs regularmente
- Faça backup das configurações

## 📞 Suporte

Para dúvidas ou problemas:
1. Verifique os logs primeiro
2. Consulte a documentação do n8n
3. Teste componentes individualmente
4. Verifique conectividade de rede