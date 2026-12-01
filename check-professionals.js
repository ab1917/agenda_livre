import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

async function checkProfessionals() {
  console.log('🔍 Verificando profissionais e seus planos...\n');

  // Query 1: Profissionais por plano
  const { data: professionals, error } = await supabase
    .from('professionals')
    .select('id, name, plan, user_id')
    .order('plan', { ascending: true });

  if (error) {
    console.error('❌ Erro:', error.message);
    return;
  }

  console.log('📊 PROFISSIONAIS POR PLANO:\n');
  
  const planCounts = {
    free: 0,
    start: 0,
    pro: 0,
    super_plus: 0,
    null: 0
  };

  professionals.forEach(p => {
    const plan = p.plan || 'null';
    planCounts[plan] = (planCounts[plan] || 0) + 1;
    
    const status = (!p.plan || p.plan === 'free') 
      ? '❌ Lembretes BLOQUEADOS' 
      : '✅ Lembretes PERMITIDOS';
    
    console.log(`${status} | ${p.name} | Plano: ${p.plan || 'NULL'}`);
  });

  console.log('\n📈 RESUMO:');
  console.log(`Total: ${professionals.length} profissionais`);
  console.log(`FREE: ${planCounts.free + planCounts.null} (lembretes bloqueados)`);
  console.log(`START: ${planCounts.start || 0} (lembretes permitidos)`);
  console.log(`PRO: ${planCounts.pro || 0} (lembretes permitidos)`);
  console.log(`SUPER_PLUS: ${planCounts.super_plus || 0} (lembretes permitidos)`);

  // Query 2: Agendamentos confirmados próximos
  console.log('\n\n📅 AGENDAMENTOS CONFIRMADOS (Próximos 7 dias):\n');
  
  const { data: appointments } = await supabase
    .from('appointments')
    .select(`
      id,
      client_name,
      appointment_date,
      appointment_time,
      status,
      professionals (name, plan)
    `)
    .eq('status', 'confirmed')
    .gte('appointment_date', new Date().toISOString().split('T')[0])
    .lte('appointment_date', new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0])
    .order('appointment_date', { ascending: true })
    .limit(10);

  if (appointments && appointments.length > 0) {
    appointments.forEach(a => {
      const prof = a.professionals;
      const plan = prof?.plan || 'free';
      const status = plan === 'free' 
        ? '❌ Lembrete será BLOQUEADO' 
        : '✅ Lembrete será ENVIADO';
      
      console.log(`${status} | ${a.appointment_date} ${a.appointment_time} | ${a.client_name} | Prof: ${prof?.name} (${plan})`);
    });
  } else {
    console.log('Nenhum agendamento confirmado nos próximos 7 dias');
  }

  // Query 3: Lembretes recentes
  console.log('\n\n📨 LEMBRETES ENVIADOS/BLOQUEADOS (Últimas 24h):\n');
  
  const { data: logs } = await supabase
    .from('automation_logs')
    .select('created_at, event_type, event_data, status')
    .in('event_type', ['reminder_sent', 'reminder_blocked_by_plan'])
    .gte('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())
    .order('created_at', { ascending: false })
    .limit(20);

  if (logs && logs.length > 0) {
    logs.forEach(log => {
      const eventData = typeof log.event_data === 'string' 
        ? JSON.parse(log.event_data) 
        : log.event_data;
      
      const icon = log.event_type === 'reminder_sent' ? '✅' : '❌';
      const action = log.event_type === 'reminder_sent' ? 'ENVIADO' : 'BLOQUEADO';
      const plan = eventData?.plan || 'N/A';
      const client = eventData?.client_name || 'N/A';
      
      console.log(`${icon} ${action} | ${new Date(log.created_at).toLocaleString('pt-BR')} | Cliente: ${client} | Plano: ${plan}`);
    });
  } else {
    console.log('Nenhum lembrete enviado/bloqueado nas últimas 24h');
  }

  console.log('\n✅ Verificação completa!');
}

checkProfessionals().catch(console.error);
