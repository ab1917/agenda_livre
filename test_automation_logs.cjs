const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

// Configuração do Supabase
const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Variáveis de ambiente VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY são necessárias');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function testAutomationLogs() {
  try {
    console.log('🔍 Verificando tabela automation_logs...');
    
    // Verificar se há dados na tabela
    const { data: logs, error: logsError } = await supabase
      .from('automation_logs')
      .select('*')
      .limit(5);
    
    if (logsError) {
      console.error('❌ Erro ao buscar logs:', logsError);
      
      // Se a tabela não existe, vamos tentar criar
      if (logsError.message.includes('relation "automation_logs" does not exist')) {
        console.log('📝 Tabela automation_logs não existe. Criando...');
        
        const createTableSQL = `
          CREATE TABLE IF NOT EXISTS automation_logs (
            id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
            professional_id UUID NOT NULL,
            event_type TEXT NOT NULL,
            status TEXT DEFAULT 'info',
            error_message TEXT,
            metadata JSONB,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
          );
        `;
        
        const { error: createError } = await supabase.rpc('exec_sql', { sql: createTableSQL });
        
        if (createError) {
          console.error('❌ Erro ao criar tabela:', createError);
        } else {
          console.log('✅ Tabela automation_logs criada com sucesso');
        }
      }
      return;
    }
    
    console.log(`📊 Encontrados ${logs?.length || 0} registros na tabela automation_logs`);
    
    if (logs && logs.length > 0) {
      console.log('📝 Exemplo de registro:');
      console.log(JSON.stringify(logs[0], null, 2));
    } else {
      console.log('📝 Nenhum registro encontrado. Vamos inserir alguns dados de teste...');
      
      // Primeiro, vamos buscar um professional_id real
      const { data: professionals, error: profError } = await supabase
        .from('professionals')
        .select('id')
        .limit(1);
      
      if (profError || !professionals || professionals.length === 0) {
        console.error('❌ Não foi possível encontrar um professional_id válido');
        return;
      }
      
      const professionalId = professionals[0].id;
      console.log('👤 Usando professional_id:', professionalId);
      
      // Inserir dados de teste
      const testData = [
        {
          professional_id: professionalId,
          event_type: 'whatsapp_message_sent',
          status: 'success',
          metadata: {
            client_name: 'João Silva',
            client_phone: '+5511999999999',
            appointment_date: '2025-01-31',
            appointment_time: '14:30',
            service_name: 'Consulta Médica',
            confirmation_code: 'ABC123'
          }
        },
        {
          professional_id: professionalId,
          event_type: 'whatsapp_confirmation_sent',
          status: 'error',
          error_message: 'Falha na conexão com WhatsApp',
          metadata: {
            client_name: 'Maria Santos',
            client_phone: '+5511888888888',
            appointment_date: '2025-01-31',
            appointment_time: '15:00',
            service_name: 'Consulta Odontológica'
          }
        },
        {
          professional_id: professionalId,
          event_type: 'appointment_confirmed',
          status: 'success',
          metadata: {
            client_name: 'Pedro Costa',
            appointment_date: '2025-02-01',
            appointment_time: '09:00',
            service_name: 'Fisioterapia'
          }
        }
      ];
      
      const { data: insertedData, error: insertError } = await supabase
        .from('automation_logs')
        .insert(testData)
        .select();
      
      if (insertError) {
        console.error('❌ Erro ao inserir dados de teste:', insertError);
      } else {
        console.log(`✅ Inseridos ${insertedData?.length || 0} registros de teste`);
        console.log('📝 Dados inseridos:', insertedData);
      }
    }
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

testAutomationLogs();