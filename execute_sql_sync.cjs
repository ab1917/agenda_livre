require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

// Configurar cliente Supabase
const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function executeSqlSync() {
  console.log('🔄 Executando sincronização SQL das configurações WhatsApp...\n');
  
  try {
    // 1. Desabilitar RLS temporariamente
    console.log('1️⃣ Desabilitando RLS temporariamente...');
    const { error: disableError } = await supabase.rpc('exec_sql', {
      sql_query: 'ALTER TABLE whatsapp_configs DISABLE ROW LEVEL SECURITY;'
    });
    
    if (disableError) {
      console.log('⚠️ Erro ao desabilitar RLS (pode já estar desabilitado):', disableError.message);
    } else {
      console.log('✅ RLS desabilitado');
    }
    
    // 2. Inserir configurações faltantes
    console.log('\n2️⃣ Inserindo configurações faltantes...');
    const insertQuery = `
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
          webhook_url,
          created_at,
          updated_at
      )
      SELECT 
          wc.professional_id,
          wc.instance_name as instance_id,
          wc.phone_number,
          CASE WHEN wc.status = 'connected' THEN true ELSE false END as is_active,
          true as confirmation_enabled,
          true as reminder_enabled,
          5 as confirmation_delay_minutes,
          24 as reminder_delay_hours,
          'Olá {{client_name}}! 👋\n\nSua consulta foi agendada com sucesso:\n📅 Data: {{appointment_date}}\n🕐 Horário: {{appointment_time}}\n👨‍⚕️ Profissional: {{professional_name}}\n\nPor favor, confirme sua presença respondendo:\n✅ SIM - para confirmar\n❌ NÃO - para cancelar\n\nObrigado!' as confirmation_template,
          'Olá {{client_name}}! 👋\n\nLembramos que você tem uma consulta agendada:\n📅 Data: {{appointment_date}}\n🕐 Horário: {{appointment_time}}\n👨‍⚕️ Profissional: {{professional_name}}\n\nNos vemos em breve! 😊' as reminder_template,
          null as webhook_url,
          NOW() as created_at,
          NOW() as updated_at
      FROM whatsapp_connection wc
      LEFT JOIN whatsapp_configs cfg ON cfg.instance_id = wc.instance_name
      WHERE cfg.instance_id IS NULL;
    `;
    
    const { error: insertError } = await supabase.rpc('exec_sql', {
      sql_query: insertQuery
    });
    
    if (insertError) {
      console.error('❌ Erro ao inserir configurações:', insertError.message);
    } else {
      console.log('✅ Configurações inseridas com sucesso');
    }
    
    // 3. Reabilitar RLS
    console.log('\n3️⃣ Reabilitando RLS...');
    const { error: enableError } = await supabase.rpc('exec_sql', {
      sql_query: 'ALTER TABLE whatsapp_configs ENABLE ROW LEVEL SECURITY;'
    });
    
    if (enableError) {
      console.log('⚠️ Erro ao reabilitar RLS:', enableError.message);
    } else {
      console.log('✅ RLS reabilitado');
    }
    
    // 4. Verificar resultado
    console.log('\n4️⃣ Verificando resultado...');
    
    const { data: configCount } = await supabase
      .from('whatsapp_configs')
      .select('*', { count: 'exact', head: true });
    
    const { data: connectionCount } = await supabase
      .from('whatsapp_connection')
      .select('*', { count: 'exact', head: true });
    
    console.log(`📊 Resultado:`);
    console.log(`   whatsapp_configs: ${configCount?.length || 0} registros`);
    console.log(`   whatsapp_connection: ${connectionCount?.length || 0} registros`);
    
    // 5. Mostrar configurações criadas
    console.log('\n5️⃣ Configurações sincronizadas:');
    const { data: syncedConfigs } = await supabase
      .from('whatsapp_configs')
      .select(`
        professional_id,
        instance_id,
        is_active,
        created_at
      `)
      .order('created_at', { ascending: false });
    
    if (syncedConfigs && syncedConfigs.length > 0) {
      syncedConfigs.forEach((config, index) => {
        console.log(`   ${index + 1}. Professional: ${config.professional_id}`);
        console.log(`      Instance: ${config.instance_id}`);
        console.log(`      Active: ${config.is_active}`);
        console.log(`      Created: ${config.created_at}\n`);
      });
    } else {
      console.log('   Nenhuma configuração encontrada');
    }
    
    // 6. Verificar se ainda há instâncias sem configuração
    console.log('6️⃣ Verificando instâncias ainda sem configuração...');
    const { data: connections } = await supabase
      .from('whatsapp_connection')
      .select('professional_id, instance_name, status');
    
    const { data: configs } = await supabase
      .from('whatsapp_configs')
      .select('instance_id');
    
    const configInstances = new Set(configs?.map(c => c.instance_id) || []);
    const missingConfigs = connections?.filter(conn => 
      !configInstances.has(conn.instance_name)
    ) || [];
    
    if (missingConfigs.length === 0) {
      console.log('✅ Todas as instâncias agora possuem configurações!');
    } else {
      console.log(`⚠️ Ainda faltam ${missingConfigs.length} configurações:`);
      missingConfigs.forEach(conn => {
        console.log(`   - ${conn.professional_id}: ${conn.instance_name} (${conn.status})`);
      });
    }
    
  } catch (error) {
    console.error('❌ Erro durante a sincronização:', error);
  }
}

// Executar sincronização
executeSqlSync().then(() => {
  console.log('\n🔚 Sincronização SQL finalizada.');
  process.exit(0);
}).catch((error) => {
  console.error('❌ Erro fatal:', error);
  process.exit(1);
});