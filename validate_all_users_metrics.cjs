const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function validateAllUsersMetrics() {
  console.log('🔧 Validando sistema de métricas para todos os usuários...');
  
  try {
    // 1. Buscar todos os usuários únicos com plan_limits
    const { data: allPlanLimits } = await supabase
      .from('plan_limits')
      .select('user_id')
      .order('created_at', { ascending: false });
    
    if (!allPlanLimits || allPlanLimits.length === 0) {
      console.log('❌ Nenhum plan_limits encontrado');
      return;
    }
    
    const uniqueUsers = [...new Set(allPlanLimits.map(pl => pl.user_id))];
    console.log(`\n📊 Encontrados ${uniqueUsers.length} usuários únicos`);
    
    let validUsers = 0;
    let invalidUsers = 0;
    let activeUsers = 0;
    let inactiveUsers = 0;
    
    // 2. Processar cada usuário
    for (let i = 0; i < uniqueUsers.length; i++) {
      const userId = uniqueUsers[i];
      console.log(`\n--- USUÁRIO ${i + 1}/${uniqueUsers.length} ---`);
      
      try {
        const result = await validateUserMetrics(userId);
        if (result.valid) {
          validUsers++;
        } else {
          invalidUsers++;
        }
        
        if (result.active) {
          activeUsers++;
        } else {
          inactiveUsers++;
        }
        
      } catch (error) {
        console.error(`❌ Erro:`, error.message);
        invalidUsers++;
      }
    }
    
    // 3. Resumo final
    console.log('\n📈 RESUMO FINAL:');
    console.log(`Total de usuários: ${uniqueUsers.length}`);
    console.log(`Usuários válidos: ${validUsers}`);
    console.log(`Usuários inválidos: ${invalidUsers}`);
    console.log(`Períodos ativos: ${activeUsers}`);
    console.log(`Períodos inativos: ${inactiveUsers}`);
    
    console.log('\n✅ Validação concluída!');
    
  } catch (error) {
    console.error('❌ Erro na validação:', error);
  }
}

async function validateUserMetrics(userId) {
  // 1. Buscar plan_limits mais recente (ciclo atual)
  const { data: planLimits } = await supabase
    .from('plan_limits')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(1);
  
  if (!planLimits || planLimits.length === 0) {
    console.log('❌ Nenhum plan_limits');
    return { valid: false, active: false };
  }
  
  const currentCycle = planLimits[0];
  
  // 2. Buscar profissional
  const { data: professional } = await supabase
    .from('professionals')
    .select('*')
    .eq('user_id', userId)
    .single();
  
  if (!professional) {
    console.log('❌ Profissional não encontrado');
    return { valid: false, active: false };
  }
  
  console.log(`👤 ${professional.name} (${userId.substring(0, 8)}...)`);
  
  // 3. Verificar período
  const now = new Date();
  const periodStart = new Date(currentCycle.current_period_start);
  const periodEnd = new Date(currentCycle.current_period_end);
  const isActive = now >= periodStart && now <= periodEnd;
  
  console.log(`📅 Período: ${currentCycle.current_period_start?.split('T')[0]} até ${currentCycle.current_period_end?.split('T')[0]} (${isActive ? 'ATIVO' : 'INATIVO'})`);
  
  // 4. Verificar métricas atuais
  console.log(`📊 Agendamentos: ${currentCycle.appointments_used}/${currentCycle.appointments_limit}`);
  console.log(`📱 WhatsApp: ${currentCycle.whatsapp_messages_used}/${currentCycle.whatsapp_messages_limit}`);
  
  // 5. Verificar consistência com subscription
  const { data: subscription } = await supabase
    .from('subscriptions')
    .select('*')
    .eq('user_id', userId)
    .single();
  
  let consistent = true;
  if (subscription) {
    consistent = 
      subscription.current_period_start === currentCycle.current_period_start &&
      subscription.current_period_end === currentCycle.current_period_end;
    
    console.log(`💳 Subscription: ${consistent ? '✅ CONSISTENTE' : '⚠️ INCONSISTENTE'}`);
  } else {
    console.log('💳 Subscription: ❌ NÃO ENCONTRADA');
    consistent = false;
  }
  
  return { 
    valid: consistent, 
    active: isActive,
    userId: userId,
    professionalName: professional.name
  };
}

validateAllUsersMetrics();