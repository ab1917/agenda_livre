# 🔄 Migração para o Agente WhatsApp Unificado

## 📋 Visão Geral da Migração

Este guia detalha como migrar dos workflows separados para o **Agente WhatsApp Unificado**, que combina:

**Workflows Antigos:**
- `whatsapp-reminder-automatic.json` (Lembretes)
- `whatsapp-agent-webhook-config.json` (Agente de Resposta)

**Workflow Novo:**
- `whatsapp-unified-agent.json` (Unificado)

## 🎯 Vantagens da Migração

### ✅ Benefícios

1. **🔄 Fluxo Simplificado**
   - Um único workflow para gerenciar
   - Menos pontos de falha
   - Configuração centralizada

2. **📊 Rastreamento Melhorado**
   - Ciclo completo de comunicação
   - Logs unificados
   - Métricas consolidadas

3. **🧠 IA Aprimorada**
   - DeepSeek integrado
   - Análise contextual melhor
   - Respostas mais precisas

4. **💰 Economia de Recursos**
   - Menos execuções simultâneas
   - Compartilhamento de conexões
   - Performance otimizada

## 📦 Preparação para Migração

### 1. 💾 Backup dos Workflows Atuais

```bash
# Criar diretório de backup
mkdir -p /backup/n8n-workflows/$(date +%Y%m%d)

# Backup dos workflows atuais
cp whatsapp-reminder-automatic.json /backup/n8n-workflows/$(date +%Y%m%d)/
cp whatsapp-agent-webhook-config.json /backup/n8n-workflows/$(date +%Y%m%d)/

# Backup das configurações
cp CONEXAO-LEMBRETES-AGENTE.md /backup/n8n-workflows/$(date +%Y%m%d)/
cp CONFIGURACAO-DEEPSEEK.md /backup/n8n-workflows/$(date +%Y%m%d)/
```

### 2. 📊 Backup do Banco de Dados

```sql
-- Backup das tabelas importantes
CREATE TABLE reminder_tracking_backup AS SELECT * FROM reminder_tracking;
CREATE TABLE appointments_backup AS SELECT * FROM appointments;
CREATE TABLE automation_logs_backup AS SELECT * FROM automation_logs;
```

### 3. 📝 Documentar Configurações Atuais

```sql
-- Exportar configurações de lembrete
SELECT * FROM reminder_settings WHERE is_active = true;

-- Exportar conexões WhatsApp ativas
SELECT * FROM whatsapp_connections WHERE status = 'connected';

-- Exportar credenciais utilizadas (sem dados sensíveis)
SELECT name, type FROM n8n_credentials;
```

## 🚀 Processo de Migração

### Fase 1: 📥 Importação do Workflow Unificado

1. **Importar o novo workflow:**
   ```bash
   # Via interface do n8n:
   # Settings > Import from file > whatsapp-unified-agent.json
   ```

2. **Verificar importação:**
   - Workflow aparece na lista
   - Todos os nós estão presentes
   - Conexões estão corretas

### Fase 2: 🔑 Migração de Credenciais

1. **Verificar credenciais existentes:**
   - `Supabase account`
   - `Evolution account`
   - `DeepSeek API` (nova)

2. **Configurar credencial DeepSeek:**
   ```json
   {
     "name": "DeepSeek API",
     "type": "deepSeekApi",
     "data": {
       "apiKey": "sk-xxxxxxxxxxxxxxxx",
       "baseURL": "https://api.deepseek.com"
     }
   }
   ```

3. **Atualizar referências:**
   - Verificar se todas as credenciais estão linkadas
   - Testar conexões individualmente

### Fase 3: 🗄️ Atualização do Banco de Dados

1. **Criar nova tabela `reminder_tracking`:**
   ```sql
   CREATE TABLE IF NOT EXISTS reminder_tracking (
     id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
     appointment_id UUID REFERENCES appointments(id),
     client_phone VARCHAR(20) NOT NULL,
     client_name VARCHAR(255),
     instance_name VARCHAR(100) NOT NULL,
     reminder_key VARCHAR(255) UNIQUE NOT NULL,
     reminder_type VARCHAR(50) NOT NULL,
     hours_before DECIMAL(4,2) NOT NULL,
     sent_at TIMESTAMP WITH TIME ZONE NOT NULL,
     status VARCHAR(20) DEFAULT 'sent',
     awaiting_response BOOLEAN DEFAULT true,
     response_received_at TIMESTAMP WITH TIME ZONE,
     client_response TEXT,
     response_intention VARCHAR(20),
     created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
     updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
   );
   ```

2. **Atualizar tabela `appointments`:**
   ```sql
   -- Adicionar novos campos se não existirem
   ALTER TABLE appointments ADD COLUMN IF NOT EXISTS client_response TEXT;
   ALTER TABLE appointments ADD COLUMN IF NOT EXISTS response_received_at TIMESTAMP WITH TIME ZONE;
   ALTER TABLE appointments ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
   
   -- Criar índices para performance
   CREATE INDEX IF NOT EXISTS idx_appointments_client_phone ON appointments(client_phone);
   CREATE INDEX IF NOT EXISTS idx_appointments_date_status ON appointments(appointment_date, status);
   ```

3. **Migrar dados existentes (se aplicável):**
   ```sql
   -- Migrar logs de lembretes antigos (se existirem)
   INSERT INTO reminder_tracking (
     appointment_id,
     client_phone,
     client_name,
     instance_name,
     reminder_key,
     reminder_type,
     hours_before,
     sent_at,
     status
   )
   SELECT 
     appointment_id,
     client_phone,
     client_name,
     instance_name,
     CONCAT(appointment_id, '_migrated_', id),
     'default',
     24,
     created_at,
     'sent'
   FROM old_reminder_logs -- Substitua pela tabela real se existir
   WHERE created_at >= NOW() - INTERVAL '30 days';
   ```

### Fase 4: 🌐 Atualização do Webhook

1. **Novo endpoint do webhook:**
   ```
   Antigo: https://seu-n8n.com/webhook/whatsapp-agent
   Novo:   https://seu-n8n.com/webhook/whatsapp-unified-agent
   ```

2. **Atualizar na Evolution API:**
   ```bash
   curl -X PUT "https://sua-evolution-api.com/webhook/set" \
     -H "Content-Type: application/json" \
     -H "apikey: sua-api-key" \
     -d '{
       "webhook": {
         "url": "https://seu-n8n.com/webhook/whatsapp-unified-agent",
         "events": ["messages.upsert"]
       }
     }'
   ```

3. **Testar webhook:**
   ```bash
   # Enviar mensagem de teste
   curl -X POST "https://seu-n8n.com/webhook/whatsapp-unified-agent" \
     -H "Content-Type: application/json" \
     -d '{
       "data": {
         "key": {"remoteJid": "5511999999999@s.whatsapp.net"},
         "message": {"conversation": "teste"},
         "instanceName": "test"
       }
     }'
   ```

## 🧪 Testes de Migração

### 1. ⏰ Teste de Lembretes

```sql
-- Criar agendamento de teste
INSERT INTO appointments (
  id,
  professional_id,
  client_name,
  client_phone,
  appointment_date,
  appointment_time,
  status
) VALUES (
  gen_random_uuid(),
  'uuid-do-profissional',
  'Cliente Teste',
  '5511999999999',
  CURRENT_DATE + INTERVAL '2 hours',
  '14:00',
  'scheduled'
);
```

**Verificações:**
- [ ] Lembrete enviado automaticamente
- [ ] Registro criado em `reminder_tracking`
- [ ] Mensagem recebida no WhatsApp
- [ ] Log registrado em `automation_logs`

### 2. 🧠 Teste de Resposta IA

**Enviar mensagens de teste:**
- "SIM" → Deve detectar CONFIRMAR
- "CANCELAR" → Deve detectar CANCELAR
- "REAGENDAR" → Deve detectar REAGENDAR
- "Não entendi" → Deve detectar DUVIDA

**Verificações:**
- [ ] IA analisa corretamente
- [ ] Status atualizado no banco
- [ ] Resposta automática enviada
- [ ] Log completo registrado

### 3. 📊 Teste de Monitoramento

```sql
-- Verificar lembretes das últimas 24h
SELECT COUNT(*) FROM reminder_tracking 
WHERE sent_at >= NOW() - INTERVAL '24 hours';

-- Verificar respostas processadas
SELECT COUNT(*) FROM automation_logs 
WHERE event_type = 'CLIENT_RESPONSE_PROCESSED'
AND created_at >= NOW() - INTERVAL '24 hours';
```

## 🔄 Transição Gradual

### Estratégia de Migração Segura

1. **Fase de Teste (1-2 dias):**
   - Workflow unificado ativo em paralelo
   - Workflows antigos ainda funcionando
   - Monitoramento intensivo

2. **Fase de Validação (3-5 dias):**
   - Comparar resultados entre sistemas
   - Ajustar configurações se necessário
   - Treinar equipe no novo sistema

3. **Fase de Transição (1 dia):**
   - Desativar workflows antigos
   - Ativar apenas o unificado
   - Monitoramento 24h

4. **Fase de Consolidação (7 dias):**
   - Remover workflows antigos
   - Limpar dados desnecessários
   - Documentar lições aprendidas

## 📋 Checklist de Migração

### ✅ Pré-Migração
- [ ] Backup completo realizado
- [ ] Documentação atual salva
- [ ] Equipe notificada sobre migração
- [ ] Janela de manutenção agendada

### ✅ Durante a Migração
- [ ] Workflow unificado importado
- [ ] Credenciais configuradas
- [ ] Banco de dados atualizado
- [ ] Webhook reconfigurado
- [ ] Testes básicos realizados

### ✅ Pós-Migração
- [ ] Todos os testes passaram
- [ ] Monitoramento ativo
- [ ] Workflows antigos desativados
- [ ] Equipe treinada
- [ ] Documentação atualizada

## 🚨 Plano de Rollback

### Em Caso de Problemas

1. **Rollback Imediato:**
   ```bash
   # Reativar workflows antigos
   # Restaurar webhook original
   # Notificar equipe
   ```

2. **Restaurar Banco:**
   ```sql
   -- Se necessário, restaurar tabelas
   DROP TABLE reminder_tracking;
   ALTER TABLE reminder_tracking_backup RENAME TO reminder_tracking;
   ```

3. **Verificar Integridade:**
   - Testar lembretes antigos
   - Verificar respostas
   - Confirmar logs

## 📊 Monitoramento Pós-Migração

### 🔍 Métricas Importantes

```sql
-- Taxa de sucesso dos lembretes
SELECT 
  DATE(sent_at) as date,
  COUNT(*) as total_sent,
  COUNT(CASE WHEN status = 'sent' THEN 1 END) as successful
FROM reminder_tracking 
WHERE sent_at >= NOW() - INTERVAL '7 days'
GROUP BY DATE(sent_at)
ORDER BY date DESC;

-- Performance da IA
SELECT 
  JSON_EXTRACT(event_data, '$.intention') as intention,
  COUNT(*) as count,
  AVG(CAST(JSON_EXTRACT(metadata, '$.analysis.confidence') AS DECIMAL)) as avg_confidence
FROM automation_logs 
WHERE event_type = 'CLIENT_RESPONSE_PROCESSED'
AND created_at >= NOW() - INTERVAL '7 days'
GROUP BY intention;
```

### 📈 Alertas Recomendados

1. **Taxa de Falha > 5%**
2. **Tempo de Resposta > 10s**
3. **Confiança da IA < 80%**
4. **Webhooks perdidos**

## 🎯 Otimizações Pós-Migração

### 🚀 Melhorias Imediatas

1. **Ajustar Intervalos:**
   - Reduzir de 10 para 5 minutos se necessário
   - Otimizar horários de execução

2. **Refinar Prompts da IA:**
   - Analisar casos de baixa confiança
   - Melhorar detecção de intenções

3. **Otimizar Consultas:**
   - Adicionar índices necessários
   - Otimizar filtros de agendamentos

### 📊 Análise de Performance

```sql
-- Comparar performance antes/depois
SELECT 
  'Antes da Migração' as periodo,
  COUNT(*) as total_lembretes,
  AVG(EXTRACT(EPOCH FROM (response_received_at - sent_at))/60) as tempo_resposta_minutos
FROM old_reminder_logs -- Substitua pela tabela real
WHERE sent_at >= '2024-01-01'

UNION ALL

SELECT 
  'Após Migração' as periodo,
  COUNT(*) as total_lembretes,
  AVG(EXTRACT(EPOCH FROM (response_received_at - sent_at))/60) as tempo_resposta_minutos
FROM reminder_tracking
WHERE sent_at >= NOW() - INTERVAL '30 days';
```

## 📞 Suporte Durante a Migração

### 🆘 Contatos de Emergência
- **Administrador do Sistema:** [contato]
- **Responsável pelo n8n:** [contato]
- **Suporte DeepSeek:** [documentação]
- **Suporte Evolution API:** [documentação]

### 📝 Documentação de Referência
- `GUIA-AGENTE-UNIFICADO.md` - Documentação completa
- `CONFIGURACAO-DEEPSEEK.md` - Configuração da IA
- Logs do n8n - Troubleshooting

---

## ✅ Conclusão

A migração para o **Agente WhatsApp Unificado** oferece:

- 🔄 **Simplicidade:** Um workflow para gerenciar
- 🧠 **Inteligência:** IA integrada para melhor análise
- 📊 **Visibilidade:** Monitoramento completo do ciclo
- 💰 **Economia:** Menos recursos utilizados

Siga este guia passo a passo para uma migração segura e bem-sucedida!

**Data da Migração:** ___________
**Responsável:** ___________
**Status:** [ ] Planejada [ ] Em Andamento [ ] Concluída