#!/usr/bin/env node

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function verifyFinalSyncStatus() {
  console.log('🔍 VERIFICAÇÃO FINAL: Status da Sincronização WhatsApp\n');

  try {
    // 1. Verificar plan_limits com mensagens > 0
    const { data: activeLimits, error: limitsError } = await supabase
      .from('plan_limits')
      .select(`
        id,
        user_id,
        whatsapp_messages_used,
        whatsapp_messages_limit,
        current_period_start,
        current_period_end
      `)
      .gt('whatsapp_messages_used', 0)
      .order('whatsapp_messages_used', { ascending: false });

    if (limitsError) {
      console.error('❌ Erro ao buscar plan_limits:', limitsError);
      return;
    }

    console.log('📊 PLAN_LIMITS COM MENSAGENS WHATSAPP ATIVAS:');
    console.log('═'.repeat(70));

    for (const limit of activeLimits) {
      // Buscar dados do usuário
      const { data: user, error: userError } = await supabase
        .from('users')
        .select('email')
        .eq('id', limit.user_id)
        .single();

      // Buscar professional_id
      const { data: professional, error: profError } = await supabase
        .from('professionals')
        .select('id')
        .eq('user_id', limit.user_id)
        .single();

      const userEmail = user?.email || 'Email não encontrado';
      const professionalId = professional?.id || 'Professional não encontrado';

      console.log(`👤 Usuário: ${userEmail}`);
      console.log(`   🆔 User ID: ${limit.user_id}`);
      console.log(`   🆔 Professional ID: ${professionalId.substring(0, 8)}...`);
      console.log(`   📱 WhatsApp: ${limit.whatsapp_messages_used}/${limit.whatsapp_messages_limit}`);
      console.log(`   📅 Período: ${limit.current_period_start.split('T')[0]} até ${limit.current_period_end.split('T')[0]}`);

      // Verificar se a contagem está correta
      if (professional) {
        const { data: messages, error: msgError } = await supabase
          .from('automation_logs')
          .select('*')
          .eq('professional_id', professional.id)
          .in('event_type', ['CONFIRMATION_SENT', 'confirmation', 'REMINDER_SENT'])
          .eq('status', 'success')
          .gte('created_at', limit.current_period_start)
          .lt('created_at', limit.current_period_end);

        const realCount = messages?.length || 0;
        const syncStatus = realCount === limit.whatsapp_messages_used ? '✅ SINCRONIZADO' : '❌ DESSINCRONIZADO';
        
        console.log(`   🔍 Verificação: ${syncStatus} (real: ${realCount}, registrado: ${limit.whatsapp_messages_used})`);
      }

      console.log('');
    }

    // 2. Resumo geral
    const totalMessages = activeLimits.reduce((sum, limit) => sum + limit.whatsapp_messages_used, 0);
    const totalUsers = activeLimits.length;

    console.log('📋 RESUMO GERAL:');
    console.log('═'.repeat(50));
    console.log(`👥 Usuários com mensagens WhatsApp: ${totalUsers}`);
    console.log(`📱 Total de mensagens sincronizadas: ${totalMessages}`);
    console.log(`📊 Média de mensagens por usuário: ${totalUsers > 0 ? (totalMessages / totalUsers).toFixed(1) : 0}`);

    // 3. Verificar usuários próximos do limite
    console.log('\n⚠️ USUÁRIOS PRÓXIMOS DO LIMITE (>80%):');
    console.log('═'.repeat(50));

    const nearLimit = activeLimits.filter(limit => {
      const usage = (limit.whatsapp_messages_used / limit.whatsapp_messages_limit) * 100;
      return usage > 80;
    });

    if (nearLimit.length === 0) {
      console.log('✅ Nenhum usuário próximo do limite');
    } else {
      for (const limit of nearLimit) {
        const usage = ((limit.whatsapp_messages_used / limit.whatsapp_messages_limit) * 100).toFixed(1);
        const { data: user } = await supabase
          .from('users')
          .select('email')
          .eq('id', limit.user_id)
          .single();

        console.log(`⚠️ ${user?.email}: ${usage}% (${limit.whatsapp_messages_used}/${limit.whatsapp_messages_limit})`);
      }
    }

    console.log('\n✅ VERIFICAÇÃO CONCLUÍDA COM SUCESSO!');

  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

verifyFinalSyncStatus();