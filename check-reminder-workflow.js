// Script para diagnosticar por que os lembretes não estão sendo enviados
// Verifica: configurações, agendamentos, conexões WhatsApp, logs

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function checkReminderSystem() {
  console.log('🔍 DIAGNÓSTICO DO SISTEMA DE LEMBRETES\n');
  console.log('=' .repeat(60));
  
  // 1. Verificar configurações de lembrete ativas
  console.log('\n📋 1. CONFIGURAÇÕES DE LEMBRETE ATIVAS:');
  const { data: reminderSettings, error: settingsError } = await supabase
    .from('reminder_settings')
    .select('*')
    .eq('is_active', true);
  
  if (settingsError) {
    console.error('❌ Erro ao buscar configurações:', settingsError.message);
  } else if (!reminderSettings || reminderSettings.length === 0) {
    console.log('⚠️ PROBLEMA: Nenhuma configuração de lembrete ativa encontrada!');
    console.log('   Solução: Ativar lembretes nas configurações do profissional');
  } else {
    console.log(`✅ ${reminderSettings.length} configuração(ões) ativa(s)`);
    for (const config of reminderSettings) {
      console.log(`\n   Profissional ID: ${config.professional_id}`);
      console.log(`   Ativo: ${config.is_active}`);
      console.log(`   Horários: ${config.reminder_times}`);
      console.log(`   Criado em: ${config.created_at}`);
    }
  }
  
  // 2. Verificar agendamentos confirmados para hoje e próximos dias
  console.log('\n\n📅 2. AGENDAMENTOS CONFIRMADOS (PRÓXIMOS 7 DIAS):');
  const today = new Date().toISOString().split('T')[0];
  const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  
  const { data: appointments, error: appointmentsError } = await supabase
    .from('appointments')
    .select('id, professional_id, client_name, client_phone, client_email, appointment_date, appointment_time, status, created_at')
    .eq('status', 'confirmed')
    .gte('appointment_date', today)
    .lte('appointment_date', nextWeek)
    .order('appointment_date', { ascending: true });
  
  if (appointmentsError) {
    console.error('❌ Erro ao buscar agendamentos:', appointmentsError.message);
  } else if (!appointments || appointments.length === 0) {
    console.log('⚠️ PROBLEMA: Nenhum agendamento confirmado encontrado!');
    console.log('   Solução: Criar agendamentos com status "confirmed"');
  } else {
    console.log(`✅ ${appointments.length} agendamento(s) confirmado(s)`);
    
    // Agrupar por data
    const byDate = {};
    for (const apt of appointments) {
      const date = apt.appointment_date;
      if (!byDate[date]) byDate[date] = [];
      byDate[date].push(apt);
    }
    
    for (const [date, apts] of Object.entries(byDate)) {
      console.log(`\n   📆 ${date}: ${apts.length} agendamento(s)`);
      for (const apt of apts) {
        const appointmentDateTime = new Date(apt.appointment_date + 'T' + apt.appointment_time);
        const hoursUntil = (appointmentDateTime - new Date()) / (1000 * 60 * 60);
        
        console.log(`      • ${apt.client_name} - ${apt.appointment_time}`);
        console.log(`        Faltam: ${Math.round(hoursUntil)}h`);
        console.log(`        Telefone: ${apt.client_phone || 'não informado'}`);
        console.log(`        Email: ${apt.client_email || 'não informado'}`);
        console.log(`        ID: ${apt.id}`);
      }
    }
  }
  
  // 3. Verificar conexões WhatsApp
  console.log('\n\n📱 3. CONEXÕES WHATSAPP:');
  const { data: whatsappConnections, error: whatsappError } = await supabase
    .from('whatsapp_connection')
    .select('*')
    .eq('status', 'connected');
  
  if (whatsappError) {
    console.error('❌ Erro ao buscar conexões WhatsApp:', whatsappError.message);
  } else if (!whatsappConnections || whatsappConnections.length === 0) {
    console.log('⚠️ PROBLEMA: Nenhuma conexão WhatsApp ativa!');
    console.log('   Solução: Conectar WhatsApp nas configurações');
  } else {
    console.log(`✅ ${whatsappConnections.length} conexão(ões) ativa(s)`);
    for (const conn of whatsappConnections) {
      console.log(`\n   Profissional ID: ${conn.professional_id}`);
      console.log(`   Instância: ${conn.instance_name}`);
      console.log(`   Status: ${conn.status}`);
      console.log(`   Conectado em: ${conn.connected_at}`);
    }
  }
  
  // 4. Verificar logs de lembretes enviados hoje
  console.log('\n\n📊 4. LEMBRETES ENVIADOS HOJE:');
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  
  const { data: logs, error: logsError } = await supabase
    .from('automation_logs')
    .select('*')
    .eq('event_type', 'reminder_sent')
    .gte('created_at', todayStart.toISOString())
    .order('created_at', { ascending: false });
  
  if (logsError) {
    console.error('❌ Erro ao buscar logs:', logsError.message);
  } else if (!logs || logs.length === 0) {
    console.log('⚠️ PROBLEMA: Nenhum lembrete enviado hoje!');
    console.log('   Possíveis causas:');
    console.log('   - Workflow do n8n não está rodando');
    console.log('   - Nenhum agendamento na janela de tempo correta');
    console.log('   - Profissionais com plano FREE (lembretes bloqueados)');
  } else {
    console.log(`✅ ${logs.length} lembrete(s) enviado(s) hoje`);
    for (const log of logs.slice(0, 5)) {
      console.log(`\n   ${log.created_at}`);
      console.log(`   Status: ${log.status}`);
      try {
        const eventData = typeof log.event_data === 'string' ? JSON.parse(log.event_data) : log.event_data;
        console.log(`   Cliente: ${eventData.client_name || 'N/A'}`);
        console.log(`   Canais: WhatsApp=${eventData.channels?.whatsapp}, Email=${eventData.channels?.email}`);
      } catch (e) {
        console.log(`   Dados: ${log.event_data}`);
      }
    }
  }
  
  // 5. Verificar planos dos profissionais
  console.log('\n\n💼 5. PLANOS DOS PROFISSIONAIS:');
  const { data: professionals, error: profError } = await supabase
    .from('professionals')
    .select('id, name, plan, user_id')
    .order('created_at', { ascending: false })
    .limit(10);
  
  if (profError) {
    console.error('❌ Erro ao buscar profissionais:', profError.message);
  } else {
    console.log(`\n   Total de profissionais (últimos 10):`);
    const planCounts = { free: 0, start: 0, pro: 0, super_plus: 0, outros: 0 };
    
    for (const prof of professionals) {
      const plan = (prof.plan || 'free').toLowerCase();
      console.log(`   • ${prof.name || 'Sem nome'} - Plano: ${plan}`);
      
      if (plan === 'free') planCounts.free++;
      else if (plan === 'start') planCounts.start++;
      else if (plan === 'pro') planCounts.pro++;
      else if (plan === 'super_plus') planCounts.super_plus++;
      else planCounts.outros++;
    }
    
    console.log(`\n   Resumo:`);
    console.log(`   FREE: ${planCounts.free} (⚠️ lembretes bloqueados)`);
    console.log(`   START: ${planCounts.start} (✅ lembretes permitidos)`);
    console.log(`   PRO: ${planCounts.pro} (✅ lembretes permitidos)`);
    console.log(`   SUPER_PLUS: ${planCounts.super_plus} (✅ lembretes permitidos)`);
    if (planCounts.outros > 0) {
      console.log(`   Outros: ${planCounts.outros}`);
    }
  }
  
  // 6. Verificar agendamentos que deveriam receber lembrete AGORA
  console.log('\n\n⏰ 6. AGENDAMENTOS QUE DEVERIAM RECEBER LEMBRETE AGORA:');
  console.log('   (Janela: 8h ± 30min)');
  
  if (appointments && appointments.length > 0) {
    const now = new Date();
    const targetHours = 8; // 8 horas antes
    const windowHours = 0.5; // ±30 minutos
    
    let foundMatches = false;
    for (const apt of appointments) {
      const appointmentDateTime = new Date(apt.appointment_date + 'T' + apt.appointment_time);
      const hoursUntil = (appointmentDateTime - now) / (1000 * 60 * 60);
      const timeDiff = Math.abs(hoursUntil - targetHours);
      
      if (timeDiff <= windowHours) {
        foundMatches = true;
        console.log(`\n   ✅ MATCH: ${apt.client_name}`);
        console.log(`      Data/Hora: ${apt.appointment_date} ${apt.appointment_time}`);
        console.log(`      Faltam: ${hoursUntil.toFixed(2)}h`);
        console.log(`      Diferença do alvo (8h): ${timeDiff.toFixed(2)}h`);
        console.log(`      ID: ${apt.id}`);
      }
    }
    
    if (!foundMatches) {
      console.log('   ℹ️ Nenhum agendamento na janela de 8h ± 30min');
      console.log('   Próximos horários de lembrete: 24h, 8h, 2h, 30min antes');
    }
  }
  
  // 7. Resumo e recomendações
  console.log('\n\n' + '='.repeat(60));
  console.log('📝 RESUMO E RECOMENDAÇÕES:\n');
  
  const issues = [];
  const recommendations = [];
  
  if (!reminderSettings || reminderSettings.length === 0) {
    issues.push('❌ Nenhuma configuração de lembrete ativa');
    recommendations.push('Ativar lembretes nas configurações do profissional');
  }
  
  if (!appointments || appointments.length === 0) {
    issues.push('❌ Nenhum agendamento confirmado');
    recommendations.push('Criar agendamentos com status "confirmed"');
  }
  
  if (!whatsappConnections || whatsappConnections.length === 0) {
    issues.push('⚠️ Nenhuma conexão WhatsApp ativa');
    recommendations.push('Conectar WhatsApp para envio de lembretes');
  }
  
  if (!logs || logs.length === 0) {
    issues.push('⚠️ Nenhum lembrete enviado hoje');
    recommendations.push('Verificar se o workflow do n8n está ativo e rodando');
  }
  
  if (issues.length === 0) {
    console.log('✅ Sistema funcionando corretamente!');
  } else {
    console.log('Problemas encontrados:');
    issues.forEach(issue => console.log(`   ${issue}`));
    console.log('\nRecomendações:');
    recommendations.forEach(rec => console.log(`   • ${rec}`));
  }
  
  console.log('\n' + '='.repeat(60));
}

checkReminderSystem()
  .then(() => {
    console.log('\n✅ Diagnóstico concluído!');
    process.exit(0);
  })
  .catch(error => {
    console.error('\n❌ Erro no diagnóstico:', error);
    process.exit(1);
  });
