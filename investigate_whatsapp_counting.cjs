const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Variáveis de ambiente do Supabase não encontradas');
  console.log('VITE_SUPABASE_URL:', supabaseUrl ? '✓' : '✗');
  console.log('VITE_SUPABASE_ANON_KEY:', supabaseKey ? '✓' : '✗');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function investigateWhatsAppCounting() {
  try {
    console.log('🔍 Investigando como as mensagens WhatsApp são contadas...');
    console.log('=' .repeat(60));
    
    // 1. Testar a função get_user_plan_limits
    const testUserId = '612985af-b040-4c72-8d78-ccbe038973b1';
    console.log(`\n👤 Testando get_user_plan_limits para user_id: ${testUserId}`);
    
    const { data: planLimits, error: planError } = await supabase
      .rpc('get_user_plan_limits', { p_user_id: testUserId });
    
    if (planError) {
      console.error('❌ Erro ao executar get_user_plan_limits:', planError);
    } else {
      console.log('✅ Resultado da função get_user_plan_limits:');
      console.log(JSON.stringify(planLimits, null, 2));
      
      if (planLimits) {
        console.log(`\n📊 WhatsApp Messages Used: ${planLimits.whatsapp_messages_used}`);
        console.log(`📊 WhatsApp Messages Limit: ${planLimits.whatsapp_messages_limit}`);
      }
    }
    
    // 2. Buscar professional_id para este user_id
    console.log(`\n🔍 Buscando professional_id para user_id: ${testUserId}`);
    const { data: professional, error: profError } = await supabase
      .from('professionals')
      .select('id')
      .eq('user_id', testUserId)
      .single();
    
    if (profError) {
      console.error('❌ Erro ao buscar professional:', profError);
      return;
    }
    
    const professionalId = professional.id;
    console.log(`✅ Professional ID encontrado: ${professionalId}`);
    
    // 3. Contar mensagens na tabela automation_logs
    console.log(`\n📊 Contando mensagens na tabela automation_logs...`);
    
    // Contar total de registros
    const { count: totalLogs, error: totalError } = await supabase
      .from('automation_logs')
      .select('*', { count: 'exact', head: true })
      .eq('professional_id', professionalId);
    
    if (totalError) {
      console.error('❌ Erro ao contar total de logs:', totalError);
    } else {
      console.log(`📈 Total de registros em automation_logs: ${totalLogs}`);
    }
    
    // Contar por status
    const { data: logsByStatus, error: statusError } = await supabase
      .from('automation_logs')
      .select('status')
      .eq('professional_id', professionalId);
    
    if (statusError) {
      console.error('❌ Erro ao buscar logs por status:', statusError);
    } else {
      const statusCounts = {};
      logsByStatus.forEach(log => {
        statusCounts[log.status] = (statusCounts[log.status] || 0) + 1;
      });
      console.log('📊 Contagem por status:', statusCounts);
    }
    
    // 4. Verificar se existe uma tabela plan_limits
    console.log(`\n🔍 Verificando tabela plan_limits...`);
    const { data: planLimitsTable, error: planLimitsError } = await supabase
      .from('plan_limits')
      .select('*')
      .eq('user_id', testUserId)
      .limit(1);
    
    if (planLimitsError) {
      console.log('⚠️ Tabela plan_limits não encontrada ou erro:', planLimitsError.message);
    } else {
      console.log('✅ Dados da tabela plan_limits:');
      console.log(JSON.stringify(planLimitsTable, null, 2));
    }
    
    // 5. Verificar estrutura da tabela automation_logs
    console.log(`\n🔍 Verificando estrutura da tabela automation_logs...`);
    const { data: sampleLogs, error: sampleError } = await supabase
      .from('automation_logs')
      .select('*')
      .limit(3);
    
    if (sampleError) {
      console.error('❌ Erro ao buscar sample logs:', sampleError);
    } else {
      console.log('📋 Estrutura da tabela automation_logs (primeiros 3 registros):');
      console.log(JSON.stringify(sampleLogs, null, 2));
    }
    
    // 6. Tentar entender como o whatsapp_messages_used é calculado
    console.log(`\n🤔 Tentando entender como whatsapp_messages_used é calculado...`);
    
    // Verificar se há uma view ou função que calcula isso
    const { data: views, error: viewsError } = await supabase
      .from('information_schema.views')
      .select('table_name, view_definition')
      .like('table_name', '%whatsapp%');
    
    if (!viewsError && views && views.length > 0) {
      console.log('📋 Views relacionadas ao WhatsApp encontradas:');
      views.forEach(view => {
        console.log(`  - ${view.table_name}`);
      });
    }
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

investigateWhatsAppCounting();