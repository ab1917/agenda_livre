const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

// Usar a chave de serviço para ter permissões administrativas
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Variáveis de ambiente SUPABASE_URL ou SUPABASE_SERVICE_ROLE_KEY não encontradas');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

// Implementar o método syncWhatsAppCounts como no DashboardMetricsService
async function syncWhatsAppCounts(userId, totalMessages) {
  try {
    console.log(`🔄 Sincronizando contagem WhatsApp para user ${userId}: ${totalMessages} mensagens`);
    
    const { error } = await supabase
      .from('plan_limits')
      .update({ 
        whatsapp_messages_used: totalMessages,
        updated_at: new Date().toISOString()
      })
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1);
    
    if (error) {
      console.error('❌ Erro ao sincronizar contagem WhatsApp:', error);
      return false;
    }
    
    console.log('✅ Contagem WhatsApp sincronizada com sucesso');
    return true;
  } catch (error) {
    console.error('❌ Erro inesperado ao sincronizar WhatsApp:', error);
    return false;
  }
}

// Testar a sincronização
async function testSyncWhatsAppCounts() {
  try {
    console.log('🧪 Testando sincronização de contagem WhatsApp...');
    
    const userId = '612985af-b040-4c72-8d78-ccbe038973b1'; // SafertyBr79
    console.log('👤 Testando com user_id:', userId);
    
    // 1. Verificar estado atual
    console.log('\n📊 ESTADO ANTES DA SINCRONIZAÇÃO:');
    const { data: beforeSync } = await supabase
      .from('plan_limits')
      .select('whatsapp_messages_used, updated_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();
    
    console.log(`   WhatsApp usado: ${beforeSync?.whatsapp_messages_used || 0}`);
    console.log(`   Última atualização: ${beforeSync?.updated_at}`);
    
    // 2. Calcular total real de mensagens
    const { data: professional } = await supabase
      .from('professionals')
      .select('id')
      .eq('user_id', userId)
      .single();
    
    const professionalId = professional.id;
    
    // Buscar plan_limits mais recente para obter período
    const { data: planLimitsArray } = await supabase
      .from('plan_limits')
      .select('current_period_start, current_period_end')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1);
    
    const planLimits = planLimitsArray[0];
    const cycleStartDate = new Date(planLimits.current_period_start);
    const cycleEndDate = new Date(planLimits.current_period_end);
    
    // Contar mensagens no período atual
    const { data: allMessages } = await supabase
      .from('automation_logs')
      .select('id')
      .eq('professional_id', professionalId)
      .in('event_type', ['whatsapp_message_sent', 'confirmation', 'reminder'])
      .gte('created_at', cycleStartDate.toISOString())
      .lte('created_at', cycleEndDate.toISOString());
    
    const totalMessages = allMessages?.length || 0;
    console.log(`\n📈 Total de mensagens calculado: ${totalMessages}`);
    
    // 3. Executar sincronização
    console.log('\n🔄 EXECUTANDO SINCRONIZAÇÃO...');
    const syncResult = await syncWhatsAppCounts(userId, totalMessages);
    
    if (!syncResult) {
      console.error('❌ Falha na sincronização');
      return;
    }
    
    // 4. Verificar estado após sincronização
    console.log('\n📊 ESTADO APÓS SINCRONIZAÇÃO:');
    const { data: afterSync } = await supabase
      .from('plan_limits')
      .select('whatsapp_messages_used, updated_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();
    
    console.log(`   WhatsApp usado: ${afterSync?.whatsapp_messages_used || 0}`);
    console.log(`   Última atualização: ${afterSync?.updated_at}`);
    
    // 5. Verificar se a sincronização foi bem-sucedida
    const isConsistent = (afterSync?.whatsapp_messages_used || 0) === totalMessages;
    
    console.log('\n🎯 RESULTADO:');
    if (isConsistent) {
      console.log('✅ Sincronização bem-sucedida! Dados consistentes.');
    } else {
      console.log('❌ Sincronização falhou! Dados ainda inconsistentes.');
      console.log(`   Esperado: ${totalMessages}`);
      console.log(`   Atual: ${afterSync?.whatsapp_messages_used || 0}`);
    }
    
  } catch (error) {
    console.error('❌ Erro geral no teste:', error);
  }
}

testSyncWhatsAppCounts();