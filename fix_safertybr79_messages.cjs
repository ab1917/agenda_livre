const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

const SAFERTYBR79_ID = '87aebc36-62b9-4481-bb3b-4b997b8149b2';

async function fixSafertyBr79Messages() {
  console.log('🔧 Corrigindo mensagens de WhatsApp para SafertyBr79...\n');
  
  try {
    // 1. Verificar mensagens na automation_logs
    console.log('1. Verificando mensagens na automation_logs...');
    const { data: automationLogs, error: logsError } = await supabase
      .from('automation_logs')
      .select('*')
      .eq('professional_id', SAFERTYBR79_ID)
      .order('created_at', { ascending: false })
      .limit(10);
    
    if (logsError) {
      console.error('❌ Erro ao buscar automation_logs:', logsError);
      return;
    }
    
    console.log(`✅ Encontradas ${automationLogs?.length || 0} mensagens na automation_logs`);
    if (automationLogs && automationLogs.length > 0) {
      console.log('Últimas mensagens:', automationLogs.slice(0, 3).map(log => ({
        id: log.id,
        type: log.type,
        status: log.status,
        created_at: log.created_at
      })));
    }
    
    // 2. Verificar assinatura
    console.log('\n2. Verificando assinatura...');
    const { data: subscription, error: subError } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', SAFERTYBR79_ID)
      .single();
    
    if (subError && subError.code !== 'PGRST116') {
      console.error('❌ Erro ao buscar assinatura:', subError);
      return;
    }
    
    if (!subscription) {
      console.log('❌ Nenhuma assinatura encontrada para SafertyBr79');
      console.log('🔧 Criando assinatura básica...');
      
      // Criar assinatura básica
      const { data: newSub, error: createSubError } = await supabase
        .from('subscriptions')
        .insert({
          user_id: SAFERTYBR79_ID,
          plan_id: 'free', // Plano gratuito
          status: 'active',
          current_period_start: new Date().toISOString(),
          current_period_end: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString() // 30 dias
        })
        .select();
      
      if (createSubError) {
        console.error('❌ Erro ao criar assinatura:', createSubError);
        return;
      }
      
      console.log('✅ Assinatura criada:', newSub[0]);
    } else {
      console.log('✅ Assinatura encontrada:', {
        plan_id: subscription[0].plan_id,
        status: subscription[0].status,
        current_period_start: subscription[0].current_period_start,
        current_period_end: subscription[0].current_period_end
      });
    }
    
    // 2. Criar plan_limits se não existir
    console.log('\n2. Criando/atualizando plan_limits...');
    const { data: planLimitsResult, error: planLimitsError } = await supabase
      .rpc('create_plan_limits_for_user', {
        p_user_id: SAFERTYBR79_ID,
        p_plan_id: 'free'
      });
    
    if (planLimitsError) {
      console.error('❌ Erro ao criar plan_limits:', planLimitsError);
      return;
    }
    
    console.log('✅ Plan limits criado/atualizado');
    
    // 3. Buscar plan_limits atualizado
    console.log('\n3. Verificando plan_limits atualizado...');
    const { data: updatedPlanLimits, error: updatedError } = await supabase
      .rpc('get_user_plan_limits', { p_user_id: SAFERTYBR79_ID });
    
    if (updatedError) {
      console.error('❌ Erro ao buscar plan_limits atualizado:', updatedError);
      return;
    }
    
    console.log('✅ Plan limits atual:', {
      cycle_start: updatedPlanLimits.cycle_start,
      cycle_end: updatedPlanLimits.cycle_end,
      whatsapp_messages_limit: updatedPlanLimits.whatsapp_messages_limit,
      whatsapp_messages_used: updatedPlanLimits.whatsapp_messages_used
    });
    
    // 4. Verificar configuração do WhatsApp
    console.log('\n4. Verificando configuração do WhatsApp...');
    const { data: whatsappConfig, error: configError } = await supabase
      .from('whatsapp_configs')
      .select('*')
      .eq('professional_id', SAFERTYBR79_ID)
      .single();
    
    if (configError && configError.code !== 'PGRST116') {
      console.error('❌ Erro ao buscar configuração WhatsApp:', configError);
      return;
    }
    
    if (!whatsappConfig) {
      console.log('❌ Nenhuma configuração WhatsApp encontrada');
      console.log('🔧 Criando configuração básica...');
      
      const { data: newConfig, error: createConfigError } = await supabase
        .from('whatsapp_configs')
        .insert({
          professional_id: SAFERTYBR79_ID,
          instance_name: 'safertybr79_instance',
          phone_number: '',
          is_connected: false,
          webhook_url: '',
          api_key: '',
          created_at: new Date().toISOString()
        })
        .select();
      
      if (createConfigError) {
        console.error('❌ Erro ao criar configuração WhatsApp:', createConfigError);
        return;
      }
      
      console.log('✅ Configuração WhatsApp criada:', newConfig[0]);
    } else {
      console.log('✅ Configuração WhatsApp encontrada:', {
        instance_name: whatsappConfig.instance_name,
        is_connected: whatsappConfig.is_connected,
        phone_number: whatsappConfig.phone_number
      });
    }
    
    console.log('\n✅ Correção concluída com sucesso!');
    
  } catch (error) {
    console.error('❌ Erro durante a correção:', error);
  }
}

// Executar a função
fixSafertyBr79Messages();
