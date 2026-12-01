// Script para verificar a ordem de processamento dos profissionais
// e identificar se um profissional FREE está bloqueando o fluxo

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_SERVICE_ROLE_KEY
);

async function checkProcessingOrder() {
  console.log('🔍 VERIFICANDO ORDEM DE PROCESSAMENTO DOS PROFISSIONAIS\n');
  console.log('=' .repeat(70));
  
  try {
    // 1. Buscar configurações de lembrete ativas (como o workflow faz)
    const { data: configs, error: configError } = await supabase
      .from('reminder_settings')
      .select('*')
      .eq('is_active', true);
    
    if (configError) throw configError;
    
    console.log(`\n📋 Configurações de lembrete ativas: ${configs?.length || 0}`);
    
    if (!configs || configs.length === 0) {
      console.log('\n❌ Nenhuma configuração ativa encontrada!');
      return;
    }
    
    // 2. Para cada configuração, buscar profissional e agendamentos
    for (const config of configs) {
      console.log(`\n${'='.repeat(70)}`);
      console.log(`\n👤 Profissional ID: ${config.professional_id}`);
      
      // Buscar dados do profissional
      const { data: professional, error: profError } = await supabase
        .from('professionals')
        .select('id, name, plan')
        .eq('id', config.professional_id)
        .single();
      
      if (profError) {
        console.log(`   ❌ Erro ao buscar profissional: ${profError.message}`);
        continue;
      }
      
      console.log(`   Nome: ${professional.name}`);
      console.log(`   Plano: ${professional.plan || 'FREE'}`);
      
      // Verificar se plano permite lembretes
      const allowedPlans = ['start', 'pro', 'super_plus'];
      const userPlan = (professional.plan || 'free').toLowerCase().trim();
      const planAllowed = allowedPlans.includes(userPlan);
      
      console.log(`   Lembretes permitidos: ${planAllowed ? '✅ SIM' : '❌ NÃO'}`);
      
      // Buscar agendamentos confirmados para hoje
      const today = new Date().toISOString().split('T')[0];
      
      const { data: appointments, error: apptError } = await supabase
        .from('appointments')
        .select('id, client_name, appointment_date, appointment_time, status')
        .eq('professional_id', config.professional_id)
        .eq('status', 'confirmed')
        .gte('appointment_date', today);
      
      if (apptError) {
        console.log(`   ❌ Erro ao buscar agendamentos: ${apptError.message}`);
        continue;
      }
      
      console.log(`   Agendamentos confirmados: ${appointments?.length || 0}`);
      
      if (appointments && appointments.length > 0) {
        console.log(`\n   📅 Agendamentos:`);
        for (const appt of appointments) {
          const apptDate = new Date(appt.appointment_date + 'T' + appt.appointment_time);
          const now = new Date();
          const hoursUntil = (apptDate - now) / (1000 * 60 * 60);
          
          // Verificar se está na janela de 8h
          const inWindow = Math.abs(hoursUntil - 8) <= 0.5;
          
          console.log(`      • ${appt.client_name} - ${appt.appointment_date} ${appt.appointment_time}`);
          console.log(`        Faltam: ${hoursUntil.toFixed(1)}h`);
          console.log(`        Na janela de 8h: ${inWindow ? '✅ SIM' : '❌ NÃO'}`);
          
          if (inWindow && !planAllowed) {
            console.log(`        🚫 BLOQUEADO: Plano ${userPlan} não permite lembretes`);
            console.log(`        ⚠️ ESTE AGENDAMENTO PODE ESTAR BLOQUEANDO O FLUXO!`);
          }
        }
      }
    }
    
    console.log(`\n\n${'='.repeat(70)}`);
    console.log('\n📝 ANÁLISE:\n');
    
    // Verificar se há profissionais FREE com agendamentos na janela
    const today = new Date().toISOString().split('T')[0];
    
    for (const config of configs) {
      const { data: professional } = await supabase
        .from('professionals')
        .select('id, name, plan')
        .eq('id', config.professional_id)
        .single();
      
      if (!professional) continue;
      
      const userPlan = (professional.plan || 'free').toLowerCase().trim();
      const allowedPlans = ['start', 'pro', 'super_plus'];
      
      if (!allowedPlans.includes(userPlan)) {
        const { data: appointments } = await supabase
          .from('appointments')
          .select('id, appointment_date, appointment_time')
          .eq('professional_id', config.professional_id)
          .eq('status', 'confirmed')
          .gte('appointment_date', today);
        
        if (appointments && appointments.length > 0) {
          const now = new Date();
          const inWindow = appointments.some(appt => {
            const apptDate = new Date(appt.appointment_date + 'T' + appt.appointment_time);
            const hoursUntil = (apptDate - now) / (1000 * 60 * 60);
            return Math.abs(hoursUntil - 8) <= 0.5;
          });
          
          if (inWindow) {
            console.log(`⚠️ PROBLEMA ENCONTRADO:`);
            console.log(`   Profissional: ${professional.name} (${professional.id})`);
            console.log(`   Plano: ${userPlan}`);
            console.log(`   Tem agendamentos na janela de 8h: SIM`);
            console.log(`   Lembretes permitidos: NÃO`);
            console.log(`\n   🎯 CAUSA RAIZ:`);
            console.log(`   O workflow processa este profissional primeiro`);
            console.log(`   O nó "Verificar Plano" lança um erro`);
            console.log(`   O erro interrompe TODO o fluxo`);
            console.log(`   Profissionais START/PRO nunca são processados`);
            console.log(`\n   💡 SOLUÇÃO:`);
            console.log(`   Modificar o nó "Verificar Plano" para FILTRAR ao invés de LANÇAR ERRO`);
            console.log(`   Ou mover a verificação de plano para ANTES de buscar agendamentos`);
          }
        }
      }
    }
    
  } catch (error) {
    console.error('\n❌ Erro:', error.message);
  }
}

checkProcessingOrder()
  .then(() => {
    console.log('\n✅ Análise concluída!');
    process.exit(0);
  })
  .catch(error => {
    console.error('\n❌ Erro:', error);
    process.exit(1);
  });
