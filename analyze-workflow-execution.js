// Script para analisar por que o workflow executa mas não envia lembretes
// Verifica cada etapa do fluxo para identificar onde está falhando

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function analyzeWorkflowExecution() {
  console.log('🔍 ANÁLISE DETALHADA DO FLUXO DE LEMBRETES\n');
  console.log('=' .repeat(70));
  
  const now = new Date();
  const today = now.toISOString().split('T')[0];
  
  // 1. Buscar configurações ativas
  console.log('\n📋 ETAPA 1: CONFIGURAÇÕES DE LEMBRETE');
  const { data: configs } = await supabase
    .from('reminder_settings')
    .select('professional_id, is_active, reminder_times')
    .eq('is_active', true);
  
  console.log(`✅ ${configs?.length || 0} configurações ativas`);
  
  if (!configs || configs.length === 0) {
    console.log('❌ PROBLEMA: Sem configurações ativas - workflow para aqui');
    return;
  }
  
  // 2. Para cada profissional, verificar agendamentos
  console.log('\n📅 ETAPA 2: AGENDAMENTOS POR PROFISSIONAL');
  
  for (const config of configs) {
    console.log(`\n   Profissional: ${config.professional_id}`);
    
    // Buscar agendamentos confirmados
    const { data: appointments } = await supabase
      .from('appointments')
      .select('id, client_name, client_phone, client_email, appointment_date, appointment_time, status')
      .eq('professional_id', config.professional_id)
      .eq('status', 'confirmed')
      .gte('appointment_date', today);
    
    console.log(`   Agendamentos confirmados: ${appointments?.length || 0}`);
    
    if (!appointments || appointments.length === 0) {
      console.log('   ⏭️ Sem agendamentos - pula para próximo profissional');
      continue;
    }
    
    // 3. Verificar quais agendamentos estão na janela de tempo
    console.log('\n   📊 ETAPA 3: FILTRAR POR JANELA DE TEMPO');
    
    const reminderTimes = [1440, 480, 120, 30]; // 24h, 8h, 2h, 30min
    let foundInWindow = false;
    
    for (const apt of appointments) {
      const aptDateTime = new Date(apt.appointment_date + 'T' + apt.appointment_time);
      const hoursUntil = (aptDateTime - now) / (1000 * 60 * 60);
      
      console.log(`\n      Cliente: ${apt.client_name}`);
      console.log(`      Data/Hora: ${apt.appointment_date} ${apt.appointment_time}`);
      console.log(`      Faltam: ${hoursUntil.toFixed(2)}h`);
      
      // Verificar cada janela de lembrete
      for (const minutes of reminderTimes) {
        const targetHours = minutes / 60;
        const windowHours = targetHours >= 24 ? 1.0 : 0.5;
        const timeDiff = Math.abs(hoursUntil - targetHours);
        
        if (timeDiff <= windowHours) {
          foundInWindow = true;
          console.log(`      ✅ NA JANELA: ${targetHours}h (±${windowHours}h)`);
          console.log(`         Diferença: ${timeDiff.toFixed(2)}h`);
          
          // 4. Verificar se já foi enviado
          const reminderKey = `${apt.id}_${targetHours}h_default`;
          const { data: sentLogs } = await supabase
            .from('automation_logs')
            .select('id, created_at, event_data')
            .eq('event_type', 'reminder_sent')
            .gte('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString());
          
          const alreadySent = sentLogs?.some(log => {
            try {
              const eventData = typeof log.event_data === 'string' ? JSON.parse(log.event_data) : log.event_data;
              return eventData?.reminder_key === reminderKey;
            } catch { return false; }
          });
          
          if (alreadySent) {
            console.log(`         ⏭️ JÁ ENVIADO (reminder_key: ${reminderKey})`);
          } else {
            console.log(`         🎯 DEVERIA ENVIAR (reminder_key: ${reminderKey})`);
            
            // 5. Verificar plano do profissional
            const { data: professional } = await supabase
              .from('professionals')
              .select('id, name, plan, user_id')
              .eq('id', config.professional_id)
              .single();
            
            const plan = (professional?.plan || 'free').toLowerCase();
            console.log(`         Plano: ${plan}`);
            
            if (plan === 'free') {
              console.log(`         ❌ BLOQUEADO: Plano FREE não permite lembretes`);
              console.log(`         📝 CAUSA RAIZ: Nó "Verificar Plano para Lembretes" bloqueia`);
            } else {
              console.log(`         ✅ Plano permite lembretes`);
              
              // 6. Verificar conexão WhatsApp
              const { data: whatsappConn } = await supabase
                .from('whatsapp_connection')
                .select('instance_name, status')
                .eq('professional_id', config.professional_id)
                .eq('status', 'connected')
                .single();
              
              if (whatsappConn) {
                console.log(`         ✅ WhatsApp conectado: ${whatsappConn.instance_name}`);
              } else {
                console.log(`         ⚠️ WhatsApp não conectado`);
              }
              
              // Verificar telefone
              if (!apt.client_phone) {
                console.log(`         ⚠️ Cliente sem telefone`);
              } else {
                console.log(`         ✅ Telefone: ${apt.client_phone}`);
              }
              
              // Verificar email
              if (!apt.client_email) {
                console.log(`         ⚠️ Cliente sem email`);
              } else {
                console.log(`         ✅ Email: ${apt.client_email}`);
              }
              
              if (!whatsappConn && !apt.client_email) {
                console.log(`         ❌ PROBLEMA: Sem canal de envio (WhatsApp ou Email)`);
              }
            }
          }
        }
      }
      
      if (!foundInWindow) {
        console.log(`      ⏭️ Fora das janelas de lembrete`);
      }
    }
  }
  
  // 7. Resumo final
  console.log('\n\n' + '='.repeat(70));
  console.log('📝 RESUMO DA ANÁLISE:\n');
  
  // Contar profissionais por plano
  const { data: allProfessionals } = await supabase
    .from('professionals')
    .select('plan')
    .in('id', configs.map(c => c.professional_id));
  
  const planCounts = {
    free: 0,
    start: 0,
    pro: 0,
    super_plus: 0
  };
  
  allProfessionals?.forEach(p => {
    const plan = (p.plan || 'free').toLowerCase();
    if (plan in planCounts) planCounts[plan]++;
  });
  
  console.log('Profissionais com configuração ativa:');
  console.log(`   FREE: ${planCounts.free} (❌ lembretes bloqueados)`);
  console.log(`   START: ${planCounts.start} (✅ lembretes permitidos)`);
  console.log(`   PRO: ${planCounts.pro} (✅ lembretes permitidos)`);
  console.log(`   SUPER_PLUS: ${planCounts.super_plus} (✅ lembretes permitidos)`);
  
  const totalAllowed = planCounts.start + planCounts.pro + planCounts.super_plus;
  const totalBlocked = planCounts.free;
  
  console.log(`\n📊 Estatísticas:`);
  console.log(`   Total com config ativa: ${configs.length}`);
  console.log(`   Podem receber lembretes: ${totalAllowed}`);
  console.log(`   Bloqueados (FREE): ${totalBlocked}`);
  
  if (totalBlocked > 0 && totalAllowed === 0) {
    console.log('\n❌ CAUSA RAIZ IDENTIFICADA:');
    console.log('   TODOS os profissionais com configuração ativa têm plano FREE');
    console.log('   O workflow executa mas bloqueia no nó "Verificar Plano para Lembretes"');
    console.log('\n📝 SOLUÇÃO:');
    console.log('   1. Fazer upgrade de pelo menos 1 profissional para START ou superior');
    console.log('   2. OU remover a verificação de plano do workflow (não recomendado)');
  }
  
  console.log('\n' + '='.repeat(70));
}

analyzeWorkflowExecution()
  .then(() => {
    console.log('\n✅ Análise concluída!');
    process.exit(0);
  })
  .catch(error => {
    console.error('\n❌ Erro na análise:', error);
    process.exit(1);
  });
