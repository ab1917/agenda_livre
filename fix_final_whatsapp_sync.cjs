const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function fixFinalWhatsAppSync() {
  console.log('🔧 Corrigindo sincronização final do WhatsApp...\n');

  try {
    // Buscar o usuário dessincronizado
    const professionalId = '87aebc36-62b9-4481-bb3b-4b997b8149b2';
    
    // Contar mensagens reais no período atual
    const { data: planLimits } = await supabase
      .from('plan_limits')
      .select('*')
      .eq('professional_id', professionalId)
      .eq('whatsapp_messages_used', 1)
      .single();

    if (!planLimits) {
      console.log('❌ Plan limits não encontrado');
      return;
    }

    console.log('📊 Plan limits encontrado:');
    console.log(`   - Período: ${planLimits.billing_cycle_start} até ${planLimits.billing_cycle_end}`);
    console.log(`   - WhatsApp registrado: ${planLimits.whatsapp_messages_used}`);

    // Contar mensagens reais no período
    const { data: realMessages, error } = await supabase
      .from('automation_logs')
      .select('*')
      .eq('professional_id', professionalId)
      .in('event_type', ['CONFIRMATION_SENT', 'confirmation', 'REMINDER_SENT'])
      .eq('status', 'success')
      .gte('created_at', planLimits.billing_cycle_start)
      .lt('created_at', planLimits.billing_cycle_end);

    if (error) {
      console.error('❌ Erro ao buscar mensagens:', error);
      return;
    }

    console.log(`📱 Mensagens reais encontradas: ${realMessages.length}`);

    // Filtrar mensagens reais (excluir testes)
    const filteredMessages = realMessages.filter(log => {
      try {
        const eventData = JSON.parse(log.event_data || '{}');
        const clientName = eventData.client_name || '';
        const clientPhone = eventData.client_phone || '';

        // Filtrar nomes de teste
        const isTestName = clientName.toLowerCase().includes('teste') ||
          clientName.toLowerCase().includes('test') ||
          clientName.toLowerCase().includes('cliente') ||
          clientName.match(/^cliente \d+/i) ||
          clientName === 'Jose das Coves';

        // Validar telefone
        const isValidPhone = clientPhone.length >= 10 && 
          !clientPhone.includes('123456789') &&
          !clientPhone.includes('000000000');

        return !isTestName && isValidPhone;
      } catch (e) {
        return false;
      }
    });

    console.log(`✅ Mensagens reais filtradas: ${filteredMessages.length}`);

    // Atualizar plan_limits com o valor correto
    if (filteredMessages.length !== planLimits.whatsapp_messages_used) {
      const { error: updateError } = await supabase
        .from('plan_limits')
        .update({ 
          whatsapp_messages_used: filteredMessages.length,
          updated_at: new Date().toISOString()
        })
        .eq('id', planLimits.id);

      if (updateError) {
        console.error('❌ Erro ao atualizar plan_limits:', updateError);
        return;
      }

      console.log(`🔄 Plan limits atualizado: ${planLimits.whatsapp_messages_used} → ${filteredMessages.length}`);
    } else {
      console.log('✅ Plan limits já está sincronizado');
    }

    console.log('\n✅ SINCRONIZAÇÃO FINAL CONCLUÍDA COM SUCESSO!');

  } catch (error) {
    console.error('❌ Erro na sincronização final:', error);
  }
}

fixFinalWhatsAppSync();