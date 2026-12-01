const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

// Configurar cliente Supabase
const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Variáveis de ambiente do Supabase não encontradas!');
  console.log('VITE_SUPABASE_URL:', !!supabaseUrl);
  console.log('VITE_SUPABASE_ANON_KEY:', !!supabaseKey);
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkWhatsappInteractions() {
  try {
    console.log('🔍 Verificando tabela whatsapp_interactions...');
    console.log('=' .repeat(60));
    
    // 1. Verificar se a tabela existe e contar registros
    const { count: totalCount, error: countError } = await supabase
      .from('whatsapp_interactions')
      .select('*', { count: 'exact', head: true });
    
    if (countError) {
      console.error('❌ Erro ao acessar whatsapp_interactions:', countError);
      console.log('\n🤔 A tabela whatsapp_interactions pode não existir ou não ter permissões.');
      return;
    }
    
    console.log(`📊 Total de registros em whatsapp_interactions: ${totalCount || 0}`);
    
    if (totalCount === 0) {
      console.log('\n⚠️ A tabela whatsapp_interactions está vazia!');
      console.log('\n💡 Isso explica por que whatsapp_messages_used é 0.');
      console.log('\n📝 Para que as mensagens WhatsApp sejam contadas, é necessário:');
      console.log('   1. Inserir registros na tabela whatsapp_interactions quando mensagens são enviadas');
      console.log('   2. OU modificar o script update_plan_statistics.cjs para usar automation_logs');
      return;
    }
    
    // 2. Buscar estrutura da tabela
    console.log('\n🔍 Buscando estrutura da tabela...');
    const { data: sampleRecord, error: sampleError } = await supabase
      .from('whatsapp_interactions')
      .select('*')
      .limit(1)
      .single();
    
    if (sampleError && sampleError.code !== 'PGRST116') {
      console.error('❌ Erro ao buscar amostra:', sampleError);
    } else if (sampleRecord) {
      console.log('\n📋 Estrutura da tabela (baseada em registro de amostra):');
      Object.keys(sampleRecord).forEach(key => {
        console.log(`   - ${key}: ${typeof sampleRecord[key]} (${sampleRecord[key]})`);
      });
    }
    
    // 3. Buscar os 5 registros mais recentes
    console.log('\n📄 Últimos 5 registros:');
    const { data: recentRecords, error: recentError } = await supabase
      .from('whatsapp_interactions')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(5);
    
    if (recentError) {
      console.error('❌ Erro ao buscar registros recentes:', recentError);
    } else if (recentRecords && recentRecords.length > 0) {
      recentRecords.forEach((record, index) => {
        console.log(`\n   ${index + 1}. ID: ${record.id}`);
        console.log(`      Tipo: ${record.message_type || 'N/A'}`);
        console.log(`      Conteúdo: ${record.message_content ? record.message_content.substring(0, 50) + '...' : 'N/A'}`);
        console.log(`      Criado em: ${record.created_at}`);
        if (record.user_id) console.log(`      User ID: ${record.user_id}`);
        if (record.appointment_id) console.log(`      Appointment ID: ${record.appointment_id}`);
      });
    }
    
    // 4. Contar por tipo de mensagem (se existir o campo)
    console.log('\n📊 Estatísticas por tipo de mensagem:');
    const { data: typeStats, error: typeError } = await supabase
      .from('whatsapp_interactions')
      .select('message_type')
      .not('message_type', 'is', null);
    
    if (!typeError && typeStats) {
      const typeCounts = typeStats.reduce((acc, record) => {
        acc[record.message_type] = (acc[record.message_type] || 0) + 1;
        return acc;
      }, {});
      
      Object.entries(typeCounts).forEach(([type, count]) => {
        console.log(`   - ${type}: ${count}`);
      });
    }
    
    // 5. Verificar se há campo user_id para associar com professional_id
    console.log('\n🔍 Verificando associação com usuários...');
    const { data: userAssociation, error: userError } = await supabase
      .from('whatsapp_interactions')
      .select('user_id')
      .not('user_id', 'is', null)
      .limit(1);
    
    if (!userError && userAssociation && userAssociation.length > 0) {
      console.log('✅ Campo user_id encontrado na tabela');
      
      // Contar mensagens do mês atual para um usuário específico
      const currentDate = new Date();
      const firstDayOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
      const lastDayOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);
      
      const testUserId = '87aebc36-62b9-4481-bb3b-4b997b8149b2'; // Mesmo ID usado nos outros testes
      
      const { count: monthlyCount, error: monthlyError } = await supabase
        .from('whatsapp_interactions')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', testUserId)
        .gte('created_at', firstDayOfMonth.toISOString())
        .lte('created_at', lastDayOfMonth.toISOString());
      
      if (!monthlyError) {
        console.log(`📅 Mensagens do mês atual para user_id ${testUserId}: ${monthlyCount || 0}`);
      }
    } else {
      console.log('⚠️ Campo user_id não encontrado ou vazio na tabela');
      console.log('💡 Isso pode explicar por que as mensagens não são contadas corretamente');
    }
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

// Executar o script
if (require.main === module) {
  checkWhatsappInteractions()
    .then(() => {
      console.log('\n✅ Verificação concluída!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Erro fatal:', error);
      process.exit(1);
    });
}

module.exports = { checkWhatsappInteractions };