const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function updatePlanStatistics() {
  try {
    console.log('🔄 Atualizando estatísticas de consumo dos planos...');
    console.log('=' .repeat(60));
    
    // 1. Buscar todos os usuários com planos ativos
    const { data: activeUsers, error: usersError } = await supabase
      .from('subscriptions')
      .select(`
        user_id,
        plan_id,
        status,
        plans(code, name)
      `)
      .eq('status', 'active');
    
    if (usersError) {
      console.error('❌ Erro ao buscar usuários ativos:', usersError);
      return;
    }
    
    console.log(`📊 Encontrados ${activeUsers?.length || 0} usuários com planos ativos`);
    
    if (!activeUsers || activeUsers.length === 0) {
      console.log('⚠️ Nenhum usuário ativo encontrado');
      return;
    }
    
    // 2. Para cada usuário, calcular estatísticas reais
    for (const user of activeUsers) {
      const userId = user.user_id;
      const planCode = user.plans?.code || 'UNKNOWN';
      
      console.log(`\n👤 Processando usuário: ${userId} (Plano: ${planCode})`);
      
      try {
        // Contar clientes do usuário
        const { count: clientsCount, error: clientsError } = await supabase
          .from('clients')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', userId);
        
        if (clientsError) {
          console.error(`❌ Erro ao contar clientes para ${userId}:`, clientsError);
          continue;
        }
        
        // Contar serviços do usuário
        const { count: servicesCount, error: servicesError } = await supabase
          .from('services')
          .select('*', { count: 'exact', head: true })
          .eq('professional_id', userId);
        
        if (servicesError) {
          console.error(`❌ Erro ao contar serviços para ${userId}:`, servicesError);
          continue;
        }
        
        // Contar agendamentos do mês atual
        const currentDate = new Date();
        const firstDayOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
        const lastDayOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);
        
        const { count: appointmentsCount, error: appointmentsError } = await supabase
          .from('appointments')
          .select('*', { count: 'exact', head: true })
          .eq('professional_id', userId)
          .gte('appointment_date', firstDayOfMonth.toISOString())
          .lte('appointment_date', lastDayOfMonth.toISOString());
        
        if (appointmentsError) {
          console.error(`❌ Erro ao contar agendamentos para ${userId}:`, appointmentsError);
          continue;
        }
        
        // Contar mensagens WhatsApp do mês atual da tabela automation_logs
        let whatsappCount = 0;
        const { count: whatsappMessagesCount, error: whatsappError } = await supabase
          .from('automation_logs')
          .select('*', { count: 'exact', head: true })
          .eq('professional_id', userId)
          .gte('created_at', firstDayOfMonth.toISOString())
          .lte('created_at', lastDayOfMonth.toISOString());
        
        if (!whatsappError) {
          whatsappCount = whatsappMessagesCount || 0;
        }
        
        console.log(`📈 Estatísticas calculadas:`);
        console.log(`   - Clientes: ${clientsCount || 0}`);
        console.log(`   - Serviços: ${servicesCount || 0}`);
        console.log(`   - Agendamentos (mês atual): ${appointmentsCount || 0}`);
        console.log(`   - Mensagens WhatsApp (mês atual): ${whatsappCount}`);
        
        // Atualizar ou criar registro na tabela plan_limits
        const { data: existingLimit, error: checkError } = await supabase
          .from('plan_limits')
          .select('id')
          .eq('user_id', userId)
          .single();
        
        if (checkError && checkError.code !== 'PGRST116') {
          console.error(`❌ Erro ao verificar limites existentes para ${userId}:`, checkError);
          continue;
        }
        
        const updateData = {
          appointments_used: appointmentsCount || 0,
          whatsapp_messages_used: whatsappCount,
          updated_at: new Date().toISOString()
        };
        
        if (existingLimit) {
          // Atualizar registro existente
          const { error: updateError } = await supabase
            .from('plan_limits')
            .update(updateData)
            .eq('id', existingLimit.id);
          
          if (updateError) {
            console.error(`❌ Erro ao atualizar limites para ${userId}:`, updateError);
          } else {
            console.log(`✅ Limites atualizados com sucesso para ${userId}`);
          }
        } else {
          console.log(`⚠️ Nenhum registro de limites encontrado para ${userId}`);
          // Aqui você poderia criar um novo registro se necessário
        }
        
      } catch (error) {
        console.error(`❌ Erro ao processar usuário ${userId}:`, error);
        continue;
      }
    }
    
    console.log('\n✅ Atualização de estatísticas concluída!');
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

// Executar o script
if (require.main === module) {
  updatePlanStatistics()
    .then(() => {
      console.log('\n🎉 Script executado com sucesso!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Erro fatal:', error);
      process.exit(1);
    });
}

module.exports = { updatePlanStatistics };