const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function debugSafetyBr79Messages() {
  console.log('🔍 Investigando mensagens para usuário safetybr79...\n');
  
  try {
    // 1. Verificar dados do usuário - tentando diferentes tabelas
    let userData, userId;
    
    // Tentar na tabela users primeiro
    const { data: usersData, error: usersError } = await supabase
      .from('users')
      .select('*')
      .eq('username', 'safetybr79')
      .single();
    
    if (!usersError && usersData) {
      userData = usersData;
      userId = userData.id;
    } else {
      // Tentar buscar por email se não encontrar por username
      const { data: emailData, error: emailError } = await supabase
        .from('users')
        .select('*')
        .eq('email', 'safetybr79@gmail.com')
        .single();
      
      if (!emailError && emailData) {
        userData = emailData;
        userId = userData.id;
      } else {
        console.error('❌ Erro ao buscar usuário por username:', usersError);
        console.error('❌ Erro ao buscar usuário por email:', emailError);
        return;
      }
    }
    
    if (userError) {
      console.error('❌ Erro ao buscar usuário:', userError);
      return;
    }
    
    console.log('👤 Dados do usuário:', userData);
    const userId = userData.id;
    
    // 2. Verificar plan_limits atual
    const { data: planLimits, error: planError } = await supabase
      .from('plan_limits')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1);
    
    if (planError) {
      console.error('❌ Erro ao buscar plan_limits:', planError);
      return;
    }
    
    console.log('\n📊 Plan limits atual:', planLimits[0]);
    
    if (!planLimits || planLimits.length === 0) {
      console.log('⚠️ Nenhum plan_limits encontrado para este usuário');
      return;
    }
    
    const currentPlan = planLimits[0];
    const cycleStart = new Date(currentPlan.cycle_start);
    const cycleEnd = new Date(currentPlan.cycle_end);
    
    console.log(`\n📅 Ciclo atual: ${cycleStart.toISOString()} até ${cycleEnd.toISOString()}`);
    
    // 3. Verificar mensagens WhatsApp na automation_logs
    const { data: whatsappMessages, error: whatsappError } = await supabase
      .from('automation_logs')
      .select('*')
      .eq('user_id', userId)
      .eq('event_type', 'confirmation')
      .gte('created_at', currentPlan.cycle_start)
      .lte('created_at', currentPlan.cycle_end)
      .order('created_at', { ascending: false });
    
    if (whatsappError) {
      console.error('❌ Erro ao buscar mensagens WhatsApp:', whatsappError);
    } else {
      console.log(`\n📱 Mensagens WhatsApp no ciclo atual: ${whatsappMessages?.length || 0}`);
      if (whatsappMessages && whatsappMessages.length > 0) {
        console.log('Últimas 3 mensagens:');
        whatsappMessages.slice(0, 3).forEach((msg, index) => {
          console.log(`  ${index + 1}. ${msg.created_at} - ${msg.event_type} - ${msg.status}`);
        });
      }
    }
    
    // 4. Verificar se há mensagens fora do ciclo atual
    const { data: allMessages, error: allError } = await supabase
      .from('automation_logs')
      .select('*')
      .eq('user_id', userId)
      .eq('event_type', 'confirmation')
      .order('created_at', { ascending: false })
      .limit(10);
    
    if (!allError && allMessages) {
      console.log(`\n📊 Total de mensagens (todas): ${allMessages.length}`);
      console.log('Últimas mensagens (independente do ciclo):');
      allMessages.slice(0, 5).forEach((msg, index) => {
        const isInCycle = new Date(msg.created_at) >= cycleStart && new Date(msg.created_at) <= cycleEnd;
        console.log(`  ${index + 1}. ${msg.created_at} - ${isInCycle ? '✅ No ciclo' : '❌ Fora do ciclo'}`);
      });
    }
    
    // 5. Verificar valor atual de messages_sent no plan_limits
    console.log(`\n📈 Valor atual de messages_sent no plan_limits: ${currentPlan.messages_sent || 0}`);
    console.log(`📈 Limite de mensagens: ${currentPlan.messages_limit || 'N/A'}`);
    
    // 6. Calcular o que deveria ser o valor correto
    const correctCount = whatsappMessages?.length || 0;
    console.log(`\n🎯 Valor correto deveria ser: ${correctCount}`);
    console.log(`🔄 Diferença: ${correctCount - (currentPlan.messages_sent || 0)}`);
    
    if (correctCount !== (currentPlan.messages_sent || 0)) {
      console.log('\n⚠️ INCONSISTÊNCIA DETECTADA! O valor no plan_limits não está correto.');
      console.log('💡 Será necessário corrigir este valor.');
    } else {
      console.log('\n✅ Valores estão consistentes.');
    }
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

debugSafetyBr79Messages();