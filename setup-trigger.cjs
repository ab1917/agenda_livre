#!/usr/bin/env node

require('dotenv').config();
const { exec } = require('child_process');
const fs = require('fs');

// Criar arquivo SQL temporário
const sqlContent = `
-- Criar função trigger_send_confirmation
CREATE OR REPLACE FUNCTION trigger_send_confirmation()
RETURNS TRIGGER AS $$
DECLARE
  professional_config RECORD;
  webhook_url TEXT;
  api_key TEXT;
  payload JSONB;
  response_status INTEGER;
BEGIN
  -- Buscar configurações do profissional
  SELECT p.*, wc.status as whatsapp_status
  INTO professional_config
  FROM professionals p
  LEFT JOIN whatsapp_connection wc ON p.id = wc.professional_id
  WHERE p.id = NEW.professional_id;
  
  -- Verificar se o profissional tem WhatsApp configurado e conectado
  IF professional_config.id IS NULL OR 
     professional_config.whatsapp_status != 'connected' THEN
    RAISE NOTICE 'Profissional % não tem WhatsApp configurado ou conectado', NEW.professional_id;
    RETURN NEW;
  END IF;
  
  -- Configurações do webhook
  webhook_url := 'https://n8n.ab7digital.com.br/webhook/whatsapp/confirmation';
  api_key := 'ae7da0f230c79facd5a24a52343d9b81ae6450d1049834e658c5aa91b535eadd';
  
  -- Construir payload
  payload := jsonb_build_object(
    'appointment_id', NEW.id,
    'professional_id', NEW.professional_id,
    'professional_name', professional_config.name,
    'service_name', NEW.service_name,
    'appointment_date', NEW.appointment_date,
    'appointment_time', NEW.appointment_time,
    'client_name', NEW.client_name,
    'client_phone', NEW.client_phone,
    'confirmation_code', NEW.confirmation_code
  );
  
  -- Enviar para o webhook do n8n usando http extension
  BEGIN
    SELECT status INTO response_status
    FROM http((
      'POST',
      webhook_url,
      ARRAY[http_header('Content-Type', 'application/json'),
            http_header('apikey', api_key)],
      'application/json',
      payload::text
    ));
  EXCEPTION
    WHEN OTHERS THEN
      response_status := 0;
      RAISE NOTICE 'Erro ao fazer requisição HTTP: %', SQLERRM;
  END;
  
  -- Log do resultado
  BEGIN
    INSERT INTO automation_logs (type, professional_id, appointment_id, payload, response_status, created_at)
    VALUES ('whatsapp_confirmation', NEW.professional_id, NEW.id, payload, response_status, NOW());
  EXCEPTION
    WHEN OTHERS THEN
      RAISE NOTICE 'Erro ao inserir log: %', SQLERRM;
  END;
  
  RAISE NOTICE 'Webhook enviado para %, status: %', webhook_url, response_status;
  
  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    RAISE NOTICE 'Erro geral na função trigger: %', SQLERRM;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Remover trigger existente e criar novo
DROP TRIGGER IF EXISTS appointment_confirmation_trigger ON appointments;

CREATE TRIGGER appointment_confirmation_trigger
  AFTER INSERT ON appointments
  FOR EACH ROW
  EXECUTE FUNCTION trigger_send_confirmation();

-- Verificar se o trigger foi criado
SELECT 
  trigger_name,
  event_manipulation,
  event_object_table,
  action_timing,
  action_statement
FROM information_schema.triggers 
WHERE trigger_name = 'appointment_confirmation_trigger';
`;

fs.writeFileSync('/tmp/setup_trigger.sql', sqlContent);

console.log('🔧 Configurando trigger de confirmação de agendamento...');
console.log('📝 Executando SQL no banco de dados...');

// Executar SQL usando psql
const dbUrl = process.env.DIRECT_URL;
const command = `psql "${dbUrl}" -f /tmp/setup_trigger.sql`;

exec(command, (error, stdout, stderr) => {
  if (error) {
    console.error('❌ Erro ao executar SQL:', error);
    return;
  }
  
  if (stderr) {
    console.log('⚠️  Avisos:', stderr);
  }
  
  console.log('📋 Resultado:');
  console.log(stdout);
  
  // Limpar arquivo temporário
  fs.unlinkSync('/tmp/setup_trigger.sql');
  
  console.log('\n🎯 Configuração do trigger concluída!');
  console.log('📋 Próximos passos:');
  console.log('1. Execute o teste novamente: node test-public-booking-flow.cjs');
  console.log('2. Teste criando um agendamento real');
  console.log('3. Monitore a tabela automation_logs');
  console.log('4. Verifique se a mensagem chegou no WhatsApp');
});