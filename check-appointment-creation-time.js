// Verificar quando os agendamentos de hoje foram criados
// Para confirmar se foram criados depois da janela de lembrete

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function checkAppointmentCreationTime() {
  console.log('🕐 VERIFICANDO HORÁRIO DE CRIAÇÃO DOS AGENDAMENTOS\n');
  console.log('=' .repeat(70));
  
  const today = new Date().toISOString().split('T')[0];
  
  const { data: appointments } = await supabase
    .from('appointments')
    .select('id, professional_id, client_name, appointment_date, appointment_time, status, created_at')
    .eq('appointment_date', today)
    .eq('status', 'confirmed')
    .order('created_at', { ascending: true });
  
  if (!appointments || appointments.length === 0) {
    console.log('❌ Nenhum agendamento confirmado para hoje');
    return;
  }
  
  console.log(`\n📋 ${appointments.length} agendamento(s) confirmado(s) para hoje:\n`);
  
  for (const apt of appointments) {
    const createdAt = new Date(apt.created_at);
    const appointmentDateTime = new Date(apt.appointment_date + 'T' + apt.appointment_time);
    
    // Calcular quando deveria ter enviado lembrete de 8h antes
    const reminder8hBefore = new Date(appointmentDateTime);
    reminder8hBefore.setHours(reminder8hBefore.getHours() - 8);
    
    // Verificar se foi criado antes ou depois da janela de 8h
    const createdBeforeReminder = createdAt < reminder8hBefore;
    
    console.log(`Cliente: ${apt.client_name}`);
    console.log(`Agendamento: ${apt.appointment_date} ${apt.appointment_time}`);
    console.log(`Criado em: ${createdAt.toLocaleString('pt-BR')}`);
    console.log(`Lembrete 8h deveria enviar em: ${reminder8hBefore.toLocaleString('pt-BR')}`);
    
    if (createdBeforeReminder) {
      const hoursBeforeReminder = (reminder8hBefore - createdAt) / (1000 * 60 * 60);
      console.log(`✅ Criado ${hoursBeforeReminder.toFixed(1)}h ANTES da janela de lembrete`);
      console.log(`   → Lembrete DEVERIA ter sido enviado`);
    } else {
      const hoursAfterReminder = (createdAt - reminder8hBefore) / (1000 * 60 * 60);
      console.log(`❌ Criado ${hoursAfterReminder.toFixed(1)}h DEPOIS da janela de lembrete`);
      console.log(`   → Lembrete NÃO PODE ser enviado (fora da janela)`);
    }
    
    // Verificar plano do profissional
    const { data: professional } = await supabase
      .from('professionals')
      .select('name, plan')
      .eq('id', apt.professional_id)
      .single();
    
    const plan = (professional?.plan || 'free').toLowerCase();
    console.log(`Profissional: ${professional?.name || 'N/A'} (Plano: ${plan})`);
    
    if (plan === 'free') {
      console.log(`⚠️ Plano FREE - Lembretes bloqueados pelo workflow`);
    }
    
    console.log('');
  }
  
  // Resumo
  console.log('=' .repeat(70));
  console.log('\n📊 RESUMO:\n');
  
  const createdBefore = appointments.filter(apt => {
    const createdAt = new Date(apt.created_at);
    const appointmentDateTime = new Date(apt.appointment_date + 'T' + apt.appointment_time);
    const reminder8hBefore = new Date(appointmentDateTime);
    reminder8hBefore.setHours(reminder8hBefore.getHours() - 8);
    return createdAt < reminder8hBefore;
  });
  
  const createdAfter = appointments.length - createdBefore.length;
  
  console.log(`Total de agendamentos: ${appointments.length}`);
  console.log(`Criados ANTES da janela de 8h: ${createdBefore.length} ✅`);
  console.log(`Criados DEPOIS da janela de 8h: ${createdAfter} ❌`);
  
  if (createdBefore.length > 0) {
    console.log('\n⚠️ ATENÇÃO: Alguns agendamentos foram criados ANTES da janela');
    console.log('   Esses deveriam ter recebido lembrete!');
    console.log('\n   Possíveis causas:');
    console.log('   1. Profissional tem plano FREE (lembretes bloqueados)');
    console.log('   2. Workflow não estava ativo no horário');
    console.log('   3. Cliente sem telefone/email');
    console.log('   4. Conexão WhatsApp não estava ativa');
  }
  
  if (createdAfter > 0) {
    console.log('\n✅ Agendamentos criados DEPOIS da janela não recebem lembrete');
    console.log('   Isso é comportamento esperado do sistema');
  }
  
  console.log('\n' + '=' .repeat(70));
}

checkAppointmentCreationTime()
  .then(() => {
    console.log('\n✅ Verificação concluída!');
    process.exit(0);
  })
  .catch(error => {
    console.error('\n❌ Erro:', error);
    process.exit(1);
  });
