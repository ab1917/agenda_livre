#!/usr/bin/env node

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function syncPlanLimitsMetrics() {
  console.log('🔄 Sincronizando métricas do plan_limits com mensagens WhatsApp...\n');

  try {
    // 1. Buscar todos os registros de plan_limits
    const { data: planLimits, error: planError } = await supabase
      .from('plan_limits')
      .select('*')
      .order('created_at', { ascending: false });

    if (planError) {
      console.error('❌ Erro ao buscar plan_limits:', planError);
      return;
    }

    console.log(`📊 Encontrados ${planLimits.length} registros de plan_limits\n`);

    // 2. Para cada registro, calcular as mensagens WhatsApp reais
    for (const limit of planLimits) {
      const { user_id, current_period_start, current_period_end } = limit;
      
      console.log(`👤 Processando usuário: ${user_id}`);
      console.log(`📅 Período: ${current_period_start} até ${current_period_end}`);

      // Primeiro, buscar o professional_id correspondente ao user_id
      const { data: professional, error: profError } = await supabase
        .from('professionals')
        .select('id')
        .eq('user_id', user_id)
        .single();

      if (profError || !professional) {
        console.log(`⚠️ Profissional não encontrado para user_id: ${user_id}`);
        console.log('─'.repeat(50));
        continue;
      }

      const professional_id = professional.id;
      console.log(`🔗 Mapeamento: user_id -> professional_id (${professional_id.substring(0, 8)}...)`);

      // Contar mensagens WhatsApp com sucesso no período
      const { data: messages, error: msgError } = await supabase
        .from('automation_logs')
        .select('*')
        .eq('professional_id', professional_id)
        .in('event_type', ['CONFIRMATION_SENT', 'confirmation', 'REMINDER_SENT'])
        .eq('status', 'success')
        .gte('created_at', current_period_start)
        .lt('created_at', current_period_end);

      if (msgError) {
        console.error(`❌ Erro ao contar mensagens para professional_id ${professional_id}:`, msgError);
        continue;
      }

      const actualWhatsappCount = messages?.length || 0;
      const currentCount = limit.whatsapp_messages_used || 0;

      console.log(`📱 Mensagens WhatsApp reais: ${actualWhatsappCount}`);
      console.log(`📱 Contagem atual no plan_limits: ${currentCount}`);

      // Atualizar apenas se houver diferença
      if (actualWhatsappCount !== currentCount) {
        const { error: updateError } = await supabase
          .from('plan_limits')
          .update({ 
            whatsapp_messages_used: actualWhatsappCount,
            updated_at: new Date().toISOString()
          })
          .eq('id', limit.id);

        if (updateError) {
          console.error(`❌ Erro ao atualizar plan_limits ${limit.id}:`, updateError);
        } else {
          console.log(`✅ Atualizado: ${currentCount} → ${actualWhatsappCount}`);
        }
      } else {
        console.log(`✅ Já sincronizado (${actualWhatsappCount})`);
      }

      console.log('─'.repeat(50));
    }

    // 3. Verificar resultado final
    console.log('\n📊 VERIFICAÇÃO FINAL...');
    
    const { data: updatedLimits, error: finalError } = await supabase
      .from('plan_limits')
      .select('user_id, whatsapp_messages_used, current_period_start, current_period_end')
      .order('updated_at', { ascending: false });

    if (finalError) {
      console.error('❌ Erro na verificação final:', finalError);
      return;
    }

    console.log('\n📋 RESUMO FINAL:');
    console.log('═'.repeat(60));
    
    let totalMessages = 0;
    for (const limit of updatedLimits) {
      const count = limit.whatsapp_messages_used || 0;
      totalMessages += count;
      
      console.log(`👤 ${limit.user_id.substring(0, 8)}...`);
      console.log(`   📱 WhatsApp: ${count} mensagens`);
      console.log(`   📅 Período: ${limit.current_period_start} - ${limit.current_period_end}`);
      console.log('');
    }

    console.log(`🎯 TOTAL DE MENSAGENS WHATSAPP SINCRONIZADAS: ${totalMessages}`);
    console.log('✅ Sincronização concluída com sucesso!');

  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

// Executar
syncPlanLimitsMetrics();