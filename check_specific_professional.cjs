const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function checkSpecificProfessional() {
  const professionalId = 'prof_87aebc36_62b9_4481_bb3b_4b997b8149b2';
  
  try {
    console.log(`🔍 Verificando dados do profissional: ${professionalId}`);
    console.log('=' .repeat(60));
    
    // 1. Buscar dados do profissional
    const { data: professional, error: profError } = await supabase
      .from('professionals')
      .select('*')
      .eq('id', professionalId)
      .single();
    
    if (profError) {
      console.error('❌ Erro ao buscar profissional:', profError);
      return;
    }
    
    if (!professional) {
      console.log('❌ Profissional não encontrado');
      return;
    }
    
    console.log('✅ Profissional encontrado:');
    console.log(`   - ID: ${professional.id}`);
    console.log(`   - Nome: ${professional.name}`);
    console.log(`   - User ID: ${professional.user_id}`);
    
    const userId = professional.user_id;
    
    // 2. Contar clientes
    const { count: clientsCount, error: clientsError } = await supabase
      .from('clients')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId);
    
    console.log(`\n📊 Clientes: ${clientsCount || 0}`);
    if (clientsError) console.error('   Erro:', clientsError);
    
    // 3. Contar serviços (usando professional_id)
    const { count: servicesCount, error: servicesError } = await supabase
      .from('services')
      .select('*', { count: 'exact', head: true })
      .eq('professional_id', professionalId)
      .eq('is_active', true);
    
    console.log(`📊 Serviços: ${servicesCount || 0}`);
    if (servicesError) console.error('   Erro:', servicesError);
    
    // 4. Contar agendamentos
    const { count: appointmentsCount, error: appointmentsError } = await supabase
      .from('appointments')
      .select('*', { count: 'exact', head: true })
      .eq('professional_id', professionalId);
    
    console.log(`📊 Agendamentos: ${appointmentsCount || 0}`);
    if (appointmentsError) console.error('   Erro:', appointmentsError);
    
    // 5. Contar mensagens WhatsApp
    const { count: whatsappCount, error: whatsappError } = await supabase
      .from('whatsapp_interactions')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId);
    
    console.log(`📊 Mensagens WhatsApp: ${whatsappCount || 0}`);
    if (whatsappError) console.log('   (Tabela whatsapp_interactions pode não existir)');
    
    // 6. Verificar plan_limits
    const { data: planLimits, error: limitsError } = await supabase
      .from('plan_limits')
      .select('*')
      .eq('user_id', userId)
      .single();
    
    console.log('\n📋 Plan Limits:');
    if (limitsError) {
      console.error('   ❌ Erro ao buscar plan_limits:', limitsError);
    } else if (planLimits) {
      console.log('   ✅ Registro encontrado:');
      console.log(`   - Appointments Used: ${planLimits.appointments_used}`);
      console.log(`   - Appointments Limit: ${planLimits.appointments_limit}`);
      console.log(`   - WhatsApp Messages Used: ${planLimits.whatsapp_messages_used}`);
      console.log(`   - WhatsApp Messages Limit: ${planLimits.whatsapp_messages_limit}`);
      console.log(`   - Clients Limit: ${planLimits.clients_limit}`);
      console.log(`   - Services Limit: ${planLimits.services_limit}`);
    } else {
      console.log('   ⚠️ Nenhum registro de plan_limits encontrado');
    }
    
    // 7. Verificar assinatura
    const { data: subscription, error: subError } = await supabase
      .from('subscriptions')
      .select(`
        *,
        plans(code, name)
      `)
      .eq('user_id', userId)
      .eq('status', 'active')
      .single();
    
    console.log('\n💳 Assinatura:');
    if (subError) {
      console.error('   ❌ Erro ao buscar assinatura:', subError);
    } else if (subscription) {
      console.log('   ✅ Assinatura ativa encontrada:');
      console.log(`   - Plano: ${subscription.plans?.name} (${subscription.plans?.code})`);
      console.log(`   - Status: ${subscription.status}`);
    } else {
      console.log('   ⚠️ Nenhuma assinatura ativa encontrada');
    }
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

checkSpecificProfessional();