# Configuração do Supabase para Automação de Agendamentos

Este guia explica como configurar o Supabase para armazenar todos os logs e interações do fluxo de agendamento e WhatsApp para o Agenda Livre.

## Estrutura de Tabelas

### 1. Tabela de Logs de Automação

Esta tabela armazena todos os logs de automação, incluindo envios de mensagens, lembretes e interações.

```sql
-- Criar tabela de logs de automação
CREATE TABLE automation_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  appointment_id UUID REFERENCES appointments(id),
  action_type TEXT NOT NULL, -- 'confirmation', 'reminder', 'cancellation', 'rescheduling'
  status TEXT NOT NULL, -- 'pending', 'processing', 'sent', 'delivered', 'read', 'failed'
  whatsapp_message_id TEXT,
  message_content TEXT,
  error_message TEXT,
  scheduled_for TIMESTAMP WITH TIME ZONE,
  executed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Criar índices para melhorar performance
CREATE INDEX idx_automation_logs_appointment_id ON automation_logs(appointment_id);
CREATE INDEX idx_automation_logs_status ON automation_logs(status);
CREATE INDEX idx_automation_logs_action_type ON automation_logs(action_type);
```

### 2. Tabela de Interações de WhatsApp

Esta tabela armazena todas as interações de WhatsApp, incluindo mensagens recebidas e enviadas.

```sql
-- Criar tabela de interações de WhatsApp
CREATE TABLE whatsapp_interactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  appointment_id UUID REFERENCES appointments(id),
  message_id TEXT,
  message_type TEXT NOT NULL, -- 'inbound', 'outbound'
  message_content TEXT NOT NULL,
  response_action TEXT, -- 'confirm', 'reschedule', 'cancel', null
  processed BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Criar índices para melhorar performance
CREATE INDEX idx_whatsapp_interactions_appointment_id ON whatsapp_interactions(appointment_id);
CREATE INDEX idx_whatsapp_interactions_message_type ON whatsapp_interactions(message_type);
CREATE INDEX idx_whatsapp_interactions_processed ON whatsapp_interactions(processed);
```

### 3. Adicionar Campos na Tabela de Agendamentos

```sql
-- Adicionar campos relacionados à automação na tabela de agendamentos
ALTER TABLE appointments
ADD COLUMN IF NOT EXISTS confirmation_sent BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS confirmation_sent_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS reminder_sent BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS reminder_sent_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS client_confirmed BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS client_confirmed_at TIMESTAMP WITH TIME ZONE;
```

## Funções RPC do Supabase

### 1. Função para Registrar Novo Log de Automação

```sql
CREATE OR REPLACE FUNCTION create_automation_log(
  p_appointment_id UUID,
  p_action_type TEXT,
  p_status TEXT,
  p_message_content TEXT,
  p_scheduled_for TIMESTAMP WITH TIME ZONE DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_log_id UUID;
BEGIN
  INSERT INTO automation_logs (
    appointment_id,
    action_type,
    status,
    message_content,
    scheduled_for,
    created_at,
    updated_at
  ) VALUES (
    p_appointment_id,
    p_action_type,
    p_status,
    p_message_content,
    p_scheduled_for,
    NOW(),
    NOW()
  )
  RETURNING id INTO v_log_id;
  
  RETURN v_log_id;
END;
$$;
```

### 2. Função para Atualizar Status de Log de Automação

```sql
CREATE OR REPLACE FUNCTION update_automation_log_status(
  p_log_id UUID,
  p_status TEXT,
  p_whatsapp_message_id TEXT DEFAULT NULL,
  p_error_message TEXT DEFAULT NULL
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE automation_logs
  SET 
    status = p_status,
    whatsapp_message_id = COALESCE(p_whatsapp_message_id, whatsapp_message_id),
    error_message = COALESCE(p_error_message, error_message),
    executed_at = CASE WHEN p_status IN ('sent', 'failed') THEN NOW() ELSE executed_at END,
    updated_at = NOW()
  WHERE id = p_log_id;
  
  RETURN FOUND;
END;
$$;
```

### 3. Função para Registrar Interação de WhatsApp

```sql
CREATE OR REPLACE FUNCTION register_whatsapp_interaction(
  p_appointment_id UUID,
  p_message_id TEXT,
  p_message_type TEXT,
  p_message_content TEXT,
  p_response_action TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_interaction_id UUID;
BEGIN
  INSERT INTO whatsapp_interactions (
    appointment_id,
    message_id,
    message_type,
    message_content,
    response_action,
    created_at
  ) VALUES (
    p_appointment_id,
    p_message_id,
    p_message_type,
    p_message_content,
    p_response_action,
    NOW()
  )
  RETURNING id INTO v_interaction_id;
  
  RETURN v_interaction_id;
END;
$$;
```

## Políticas de Segurança (RLS)

### 1. Políticas para Logs de Automação

```sql
-- Habilitar RLS na tabela
ALTER TABLE automation_logs ENABLE ROW LEVEL SECURITY;

-- Política para administradores (acesso total)
CREATE POLICY admin_all_access ON automation_logs
  TO authenticated
  USING (auth.uid() IN (SELECT user_id FROM admin_users));

-- Política para profissionais (acesso aos próprios agendamentos)
CREATE POLICY professional_access ON automation_logs
  TO authenticated
  USING (
    appointment_id IN (
      SELECT a.id FROM appointments a
      JOIN professionals p ON a.professional_id = p.id
      WHERE p.user_id = auth.uid()
    )
  );
```

### 2. Políticas para Interações de WhatsApp

```sql
-- Habilitar RLS na tabela
ALTER TABLE whatsapp_interactions ENABLE ROW LEVEL SECURITY;

-- Política para administradores (acesso total)
CREATE POLICY admin_all_access ON whatsapp_interactions
  TO authenticated
  USING (auth.uid() IN (SELECT user_id FROM admin_users));

-- Política para profissionais (acesso aos próprios agendamentos)
CREATE POLICY professional_access ON whatsapp_interactions
  TO authenticated
  USING (
    appointment_id IN (
      SELECT a.id FROM appointments a
      JOIN professionals p ON a.professional_id = p.id
      WHERE p.user_id = auth.uid()
    )
  );
```

## Gatilhos para Automação

### 1. Gatilho para Criar Log de Confirmação Automática

```sql
CREATE OR REPLACE FUNCTION trigger_create_confirmation_log()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_professional_name TEXT;
  v_service_name TEXT;
  v_message TEXT;
  v_log_id UUID;
BEGIN
  -- Obter nome do profissional e serviço
  SELECT p.name INTO v_professional_name
  FROM professionals p
  WHERE p.id = NEW.professional_id;
  
  SELECT s.name INTO v_service_name
  FROM services s
  WHERE s.id = NEW.service_id;
  
  -- Criar mensagem de confirmação
  v_message := 'Olá ' || NEW.client_name || '! Seu agendamento com ' || v_professional_name || 
               ' para ' || v_service_name || ' no dia ' || 
               to_char(NEW.appointment_date, 'DD/MM/YYYY') || 
               ' às ' || NEW.appointment_time || ' foi confirmado. ' ||
               'Seu código de confirmação é: ' || NEW.confirmation_code;
  
  -- Criar log de automação
  INSERT INTO automation_logs (
    appointment_id,
    action_type,
    status,
    message_content,
    created_at,
    updated_at
  ) VALUES (
    NEW.id,
    'confirmation',
    'pending',
    v_message,
    NOW(),
    NOW()
  )
  RETURNING id INTO v_log_id;
  
  -- Chamar webhook do n8n (isso seria feito pela função Edge do Supabase)
  -- Esta parte é apenas ilustrativa, a implementação real seria na função Edge
  
  RETURN NEW;
END;
$$;

-- Criar o gatilho na tabela de agendamentos
CREATE TRIGGER after_appointment_insert
  AFTER INSERT ON appointments
  FOR EACH ROW
  EXECUTE FUNCTION trigger_create_confirmation_log();
```

### 2. Gatilho para Agendar Lembrete Automático

```sql
CREATE OR REPLACE FUNCTION trigger_schedule_reminder()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_professional_name TEXT;
  v_service_name TEXT;
  v_message TEXT;
  v_reminder_date TIMESTAMP WITH TIME ZONE;
BEGIN
  -- Calcular data do lembrete (1 dia antes)
  v_reminder_date := (NEW.appointment_date || ' ' || NEW.appointment_time)::TIMESTAMP - INTERVAL '1 day';
  
  -- Obter nome do profissional e serviço
  SELECT p.name INTO v_professional_name
  FROM professionals p
  WHERE p.id = NEW.professional_id;
  
  SELECT s.name INTO v_service_name
  FROM services s
  WHERE s.id = NEW.service_id;
  
  -- Criar mensagem de lembrete
  v_message := 'Olá ' || NEW.client_name || '! Lembramos que você tem um agendamento com ' || 
               v_professional_name || ' para ' || v_service_name || ' amanhã às ' || 
               NEW.appointment_time || '. Confirme sua presença respondendo OK ou CONFIRMAR.';
  
  -- Criar log de automação para o lembrete
  INSERT INTO automation_logs (
    appointment_id,
    action_type,
    status,
    message_content,
    scheduled_for,
    created_at,
    updated_at
  ) VALUES (
    NEW.id,
    'reminder',
    'scheduled',
    v_message,
    v_reminder_date,
    NOW(),
    NOW()
  );
  
  RETURN NEW;
END;
$$;

-- Criar o gatilho na tabela de agendamentos
CREATE TRIGGER after_appointment_insert_schedule_reminder
  AFTER INSERT ON appointments
  FOR EACH ROW
  EXECUTE FUNCTION trigger_schedule_reminder();
```

## Função Edge para Integração com n8n

Atualize a função Edge `send-whatsapp` para buscar os logs de automação pendentes e enviá-los para o n8n:

```typescript
// Exemplo de código para a função Edge
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeaders } from '../_shared/cors.ts'

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const { appointment_id, log_id } = await req.json()

    // Inicializar cliente Supabase
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseKey)

    // Buscar dados do log de automação
    const { data: logData, error: logError } = await supabase
      .from('automation_logs')
      .select('*')
      .eq('id', log_id)
      .single()

    if (logError || !logData) {
      throw new Error(`Erro ao buscar log: ${logError?.message || 'Log não encontrado'}`)
    }

    // Buscar dados do agendamento
    const { data: appointmentData, error: appointmentError } = await supabase
      .from('appointments')
      .select(`
        *,
        professionals:professional_id (name),
        services:service_id (name, price)
      `)
      .eq('id', appointment_id)
      .single()

    if (appointmentError || !appointmentData) {
      throw new Error(`Erro ao buscar agendamento: ${appointmentError?.message || 'Agendamento não encontrado'}`)
    }

    // Atualizar status do log para "processing"
    await supabase
      .from('automation_logs')
      .update({ status: 'processing', updated_at: new Date().toISOString() })
      .eq('id', log_id)

    // URL do webhook do n8n
    const n8nWebhookUrl = Deno.env.get('N8N_WEBHOOK_URL') || 'https://n8n.ab7digital.com.br/webhook/agenda-livre/appointment-confirmation'

    // Chamar o webhook do n8n
    const n8nResponse = await fetch(n8nWebhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${Deno.env.get('N8N_API_KEY') || ''}`
      },
      body: JSON.stringify({
        log_id: logData.id,
        appointment_id: appointmentData.id,
        client_name: appointmentData.client_name,
        client_phone: appointmentData.client_phone,
        client_email: appointmentData.client_email,
        appointment_date: new Date(appointmentData.appointment_date).toLocaleDateString('pt-BR'),
        appointment_time: appointmentData.appointment_time,
        professional_name: appointmentData.professionals.name,
        service_name: appointmentData.services.name,
        service_price: appointmentData.services.price,
        confirmation_code: appointmentData.confirmation_code,
        action_type: logData.action_type,
        message_content: logData.message_content
      })
    })

    if (!n8nResponse.ok) {
      const errorText = await n8nResponse.text()
      throw new Error(`Erro na integração n8n: ${errorText || n8nResponse.statusText}`)
    }

    const n8nResult = await n8nResponse.json()

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: 'Webhook enviado com sucesso',
        data: n8nResult
      }),
      { 
        headers: { 
          ...corsHeaders, 
          'Content-Type': 'application/json' 
        } 
      }
    )
  } catch (error) {
    console.error('Erro ao processar requisição:', error)
    
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error.message 
      }),
      { 
        status: 500,
        headers: { 
          ...corsHeaders, 
          'Content-Type': 'application/json' 
        } 
      }
    )
  }
})
```

## Dashboard de Monitoramento

Para monitorar as automações, crie uma visualização SQL no Supabase:

```sql
CREATE VIEW automation_dashboard AS
SELECT
  a.id AS appointment_id,
  a.client_name,
  a.client_phone,
  a.appointment_date,
  a.appointment_time,
  p.name AS professional_name,
  s.name AS service_name,
  a.confirmation_code,
  a.status AS appointment_status,
  (
    SELECT al.status
    FROM automation_logs al
    WHERE al.appointment_id = a.id
    AND al.action_type = 'confirmation'
    ORDER BY al.created_at DESC
    LIMIT 1
  ) AS confirmation_status,
  (
    SELECT al.executed_at
    FROM automation_logs al
    WHERE al.appointment_id = a.id
    AND al.action_type = 'confirmation'
    ORDER BY al.created_at DESC
    LIMIT 1
  ) AS confirmation_sent_at,
  (
    SELECT al.status
    FROM automation_logs al
    WHERE al.appointment_id = a.id
    AND al.action_type = 'reminder'
    ORDER BY al.created_at DESC
    LIMIT 1
  ) AS reminder_status,
  (
    SELECT al.executed_at
    FROM automation_logs al
    WHERE al.appointment_id = a.id
    AND al.action_type = 'reminder'
    ORDER BY al.created_at DESC
    LIMIT 1
  ) AS reminder_sent_at,
  (
    SELECT COUNT(*)
    FROM whatsapp_interactions wi
    WHERE wi.appointment_id = a.id
    AND wi.message_type = 'inbound'
  ) AS client_responses_count
FROM
  appointments a
JOIN
  professionals p ON a.professional_id = p.id
JOIN
  services s ON a.service_id = s.id
ORDER BY
  a.appointment_date DESC, a.appointment_time DESC;
```

## Próximos Passos

1. Execute os scripts SQL para criar as tabelas e funções no Supabase
2. Configure a função Edge para integração com o n8n
3. Configure o n8n para processar os webhooks do Supabase
4. Configure a Evolution API para enviar mensagens de WhatsApp
5. Teste o fluxo completo de agendamento e automação
