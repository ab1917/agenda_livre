const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Variáveis de ambiente necessárias não encontradas');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkAutomationLogs() {
  try {
    console.log('🔍 Verificando dados na tabela automation_logs...');
    
    // Buscar todos os logs sem filtro de professional_id primeiro
    const { data: allLogs, error: allLogsError } = await supabase
      .from('automation_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(10);
    
    if (allLogsError) {
      console.error('❌ Erro ao buscar todos os logs:', allLogsError);
      return;
    }
    
    console.log(`📊 Total de registros encontrados: ${allLogs?.length || 0}`);
    
    if (allLogs && allLogs.length > 0) {
      console.log('\n📝 Primeiros registros:');
      allLogs.forEach((log, index) => {
        console.log(`\n--- Registro ${index + 1} ---`);
        console.log(`ID: ${log.id}`);
        console.log(`Professional ID: ${log.professional_id}`);
        console.log(`Event Type: ${log.event_type}`);
        console.log(`Status: ${log.status}`);
        console.log(`Created At: ${log.created_at}`);
        console.log(`Error Message: ${log.error_message || 'N/A'}`);
        console.log(`Metadata: ${JSON.stringify(log.metadata, null, 2)}`);
      });
      
      // Verificar quantos professional_ids únicos existem
      const uniqueProfessionalIds = [...new Set(allLogs.map(log => log.professional_id))];
      console.log(`\n👥 Professional IDs únicos encontrados: ${uniqueProfessionalIds.length}`);
      uniqueProfessionalIds.forEach(id => {
        const count = allLogs.filter(log => log.professional_id === id).length;
        console.log(`  - ${id}: ${count} registros`);
      });
      
    } else {
      console.log('📝 Nenhum registro encontrado na tabela');
    }
    
    // Verificar também a tabela professionals para comparar
    console.log('\n🔍 Verificando tabela professionals...');
    const { data: professionals, error: profError } = await supabase
      .from('professionals')
      .select('id, name, email')
      .limit(5);
    
    if (profError) {
      console.error('❌ Erro ao buscar professionals:', profError);
    } else {
      console.log(`👥 Professionals encontrados: ${professionals?.length || 0}`);
      if (professionals && professionals.length > 0) {
        professionals.forEach(prof => {
          console.log(`  - ID: ${prof.id}, Nome: ${prof.name}, Email: ${prof.email}`);
        });
      }
    }
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

checkAutomationLogs();