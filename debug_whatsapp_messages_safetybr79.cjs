const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function debugWhatsAppMessages() {
  console.log('🔍 Investigando mensagens de WhatsApp para safetybr79...\n');
  
  try {
    // 1. Buscar todas as mensagens de confirmação na automation_logs
    console.log('1. Buscando mensagens de confirmação na automation_logs...');
    const { data: allLogs, error: logsError } = await supabase
      .from('automation_logs')
      .select('*')
      .eq('event_type', 'confirmation')
      .order('created_at', { ascending: false });
    
    if (logsError) {
      console.error('❌ Erro ao buscar automation_logs:', logsError);
      return;
    }
    
    console.log(`✅ Total de mensagens de confirmação encontradas: ${allLogs?.length || 0}`);
    
    // 2. Filtrar por profissional que contenha "safetybr79"
    const safetybr79Logs = allLogs?.filter(log => 
      log.professional_id && (
        log.professional_id.includes('safetybr79') ||
        log.professional_name?.toLowerCase().includes('safetybr79') ||
        log.message?.toLowerCase().includes('safetybr79')
      )
    ) || [];
    
    console.log(`📱 Mensagens relacionadas a safetybr79: ${safetybr79Logs.length}`);
    
    if (safetybr79Logs.length > 0) {
      console.log('\n📋 Detalhes das mensagens encontradas:');
      safetybr79Logs.slice(0, 10).forEach((log, index) => {
        console.log(`\n${index + 1}. Mensagem:`, {
          id: log.id,
          professional_id: log.professional_id,
          professional_name: log.professional_name,
          event_type: log.event_type,
          status: log.status,
          created_at: log.created_at,
          message: log.message?.substring(0, 100) + '...'
        });
      });
    }
    
    // 3. Buscar por ID específico se não encontrou por nome
    if (safetybr79Logs.length === 0) {
      console.log('\n🔍 Buscando por padrões alternativos...');
      
      // Buscar profissionais que possam ser o safetybr79
      const { data: professionals, error: profError } = await supabase
        .from('professionals')
        .select('*');
      
      if (!profError && professionals) {
        console.log('\n👥 Profissionais encontrados:');
        professionals.forEach((prof, index) => {
          console.log(`${index + 1}. ${prof.name} (ID: ${prof.id})`);
        });
        
        // Buscar mensagens para cada profissional
        for (const prof of professionals) {
          const profLogs = allLogs?.filter(log => log.professional_id === prof.id) || [];
          if (profLogs.length > 0) {
            console.log(`\n📱 ${prof.name}: ${profLogs.length} mensagens`);
            if (prof.name.toLowerCase().includes('safety') || prof.name.toLowerCase().includes('safetybr')) {
              console.log('🎯 POSSÍVEL MATCH ENCONTRADO!');
              console.log('Últimas mensagens:');
              profLogs.slice(0, 3).forEach((log, i) => {
                console.log(`  ${i + 1}. ${log.created_at} - Status: ${log.status}`);
              });
            }
          }
        }
      }
    }
    
    // 4. Verificar estrutura da tabela automation_logs
    console.log('\n📊 Estrutura da tabela automation_logs:');
    if (allLogs && allLogs.length > 0) {
      const sampleLog = allLogs[0];
      console.log('Colunas disponíveis:', Object.keys(sampleLog));
    }
    
    // 5. Estatísticas gerais
    console.log('\n📈 Estatísticas gerais:');
    const statusCounts = {};
    const professionalCounts = {};
    
    allLogs?.forEach(log => {
      // Contar por status
      statusCounts[log.status] = (statusCounts[log.status] || 0) + 1;
      
      // Contar por profissional
      const profKey = log.professional_name || log.professional_id || 'Desconhecido';
      professionalCounts[profKey] = (professionalCounts[profKey] || 0) + 1;
    });
    
    console.log('\nPor status:');
    Object.entries(statusCounts).forEach(([status, count]) => {
      console.log(`  ${status}: ${count}`);
    });
    
    console.log('\nPor profissional (top 10):');
    Object.entries(professionalCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 10)
      .forEach(([prof, count]) => {
        console.log(`  ${prof}: ${count}`);
      });
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

debugWhatsAppMessages();