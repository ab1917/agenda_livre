require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

// Configurar cliente Supabase com service role key se disponível
const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

// Templates padrão
const defaultConfirmationTemplate = `Olá {{client_name}}! 👋

Sua consulta foi agendada com sucesso:
📅 Data: {{appointment_date}}
🕐 Horário: {{appointment_time}}
👨‍⚕️ Profissional: {{professional_name}}

Por favor, confirme sua presença respondendo:
✅ SIM - para confirmar
❌ NÃO - para cancelar

Obrigado!`;

const defaultReminderTemplate = `Olá {{client_name}}! 👋

Lembramos que você tem uma consulta agendada:
📅 Data: {{appointment_date}}
🕐 Horário: {{appointment_time}}
👨‍⚕️ Profissional: {{professional_name}}

Nos vemos em breve! 😊`;

async function directInsertConfigs() {
  console.log('🔄 Inserindo configurações WhatsApp diretamente...\n');
  
  try {
    // Buscar conexões sem configuração
    console.log('1️⃣ Buscando conexões sem configuração...');
    
    const { data: connections } = await supabase
      .from('whatsapp_connection')
      .select('*');
    
    const { data: configs } = await supabase
      .from('whatsapp_configs')
      .select('instance_id');
    
    const existingInstances = new Set(configs?.map(c => c.instance_id) || []);
    const missingConnections = connections?.filter(conn => 
      !existingInstances.has(conn.instance_name)
    ) || [];
    
    console.log(`📊 Encontradas ${missingConnections.length} conexões sem configuração`);
    
    if (missingConnections.length === 0) {
      console.log('✅ Todas as conexões já possuem configurações!');
      return;
    }
    
    // Inserir uma configuração por vez
    console.log('\n2️⃣ Inserindo configurações...');
    let successCount = 0;
    let errorCount = 0;
    
    for (const connection of missingConnections) {
      console.log(`\n🔧 Processando: ${connection.professional_id}`);
      console.log(`   Instance: ${connection.instance_name}`);
      console.log(`   Status: ${connection.status}`);
      
      try {
        // Tentar inserção direta via SQL
        const { data, error } = await supabase.rpc('exec_sql', {
          sql_query: `
            INSERT INTO whatsapp_configs (
              professional_id,
              instance_id,
              phone_number,
              is_active,
              confirmation_enabled,
              reminder_enabled,
              confirmation_delay_minutes,
              reminder_delay_hours,
              confirmation_template,
              reminder_template,
              created_at,
              updated_at
            ) VALUES (
              '${connection.professional_id}',
              '${connection.instance_name}',
              ${connection.phone_number ? `'${connection.phone_number}'` : 'NULL'},
              ${connection.status === 'connected'},
              true,
              true,
              5,
              24,
              '${defaultConfirmationTemplate.replace(/'/g, "''")}',
              '${defaultReminderTemplate.replace(/'/g, "''")}',
              NOW(),
              NOW()
            );
          `
        });
        
        if (error) {
          console.log(`   ❌ Erro SQL: ${error.message}`);
          
          // Tentar inserção via API normal
          const { data: insertData, error: insertError } = await supabase
            .from('whatsapp_configs')
            .insert({
              professional_id: connection.professional_id,
              instance_id: connection.instance_name,
              phone_number: connection.phone_number,
              is_active: connection.status === 'connected',
              confirmation_enabled: true,
              reminder_enabled: true,
              confirmation_delay_minutes: 5,
              reminder_delay_hours: 24,
              confirmation_template: defaultConfirmationTemplate,
              reminder_template: defaultReminderTemplate
            });
          
          if (insertError) {
            console.log(`   ❌ Erro API: ${insertError.message}`);
            errorCount++;
          } else {
            console.log(`   ✅ Inserido via API`);
            successCount++;
          }
        } else {
          console.log(`   ✅ Inserido via SQL`);
          successCount++;
        }
        
      } catch (err) {
        console.log(`   ❌ Erro geral: ${err.message}`);
        errorCount++;
      }
    }
    
    console.log(`\n📈 Resultado da inserção:`);
    console.log(`   Sucessos: ${successCount}`);
    console.log(`   Erros: ${errorCount}`);
    console.log(`   Total processado: ${missingConnections.length}`);
    
    // Verificar resultado final
    console.log('\n3️⃣ Verificando resultado final...');
    const { data: finalConfigs } = await supabase
      .from('whatsapp_configs')
      .select('professional_id, instance_id, is_active');
    
    const { data: finalConnections } = await supabase
      .from('whatsapp_connection')
      .select('professional_id, instance_name, status');
    
    console.log(`\n📊 Estado final:`);
    console.log(`   Configurações: ${finalConfigs?.length || 0}`);
    console.log(`   Conexões: ${finalConnections?.length || 0}`);
    
    const finalConfigInstances = new Set(finalConfigs?.map(c => c.instance_id) || []);
    const stillMissing = finalConnections?.filter(conn => 
      !finalConfigInstances.has(conn.instance_name)
    ) || [];
    
    if (stillMissing.length === 0) {
      console.log('\n🎉 Sincronização concluída com sucesso!');
      console.log('✅ Todas as conexões agora possuem configurações.');
    } else {
      console.log(`\n⚠️ Ainda faltam ${stillMissing.length} configurações:`);
      stillMissing.forEach(conn => {
        console.log(`   - ${conn.professional_id}: ${conn.instance_name}`);
      });
    }
    
  } catch (error) {
    console.error('❌ Erro durante a inserção:', error);
  }
}

// Executar inserção
directInsertConfigs().then(() => {
  console.log('\n🔚 Inserção finalizada.');
  process.exit(0);
}).catch((error) => {
  console.error('❌ Erro fatal:', error);
  process.exit(1);
});