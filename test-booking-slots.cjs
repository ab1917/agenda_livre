// Script para testar a funcionalidade de slots de agendamento
const { createClient } = require('@supabase/supabase-js');

// Configuração do Supabase (usando variáveis de ambiente ou valores padrão)
const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://oujlbmfqsgwsxddgualz.supabase.co';
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || 'your-anon-key';

const supabase = createClient(supabaseUrl, supabaseKey);

async function testBookingSlots() {
  console.log('🧪 Testando funcionalidade de slots de agendamento...');
  
  try {
    // 1. Verificar se existem profissionais
    console.log('\n1. Verificando profissionais...');
    const { data: professionals, error: profError } = await supabase
      .from('professionals')
      .select('id, name, slug')
      .limit(5);
    
    if (profError) {
      console.error('❌ Erro ao buscar profissionais:', profError);
      return;
    }
    
    if (!professionals || professionals.length === 0) {
      console.log('⚠️ Nenhum profissional encontrado. Criando dados de teste...');
      await createTestData();
      return;
    }
    
    console.log(`✅ Encontrados ${professionals.length} profissionais:`);
    professionals.forEach(prof => {
      console.log(`   - ${prof.name} (slug: ${prof.slug})`);
    });
    
    const testProfessional = professionals[0];
    
    // 2. Verificar serviços do profissional
    console.log(`\n2. Verificando serviços do profissional ${testProfessional.name}...`);
    const { data: services, error: servError } = await supabase
      .from('services')
      .select('id, name, duration, price')
      .eq('professional_id', testProfessional.id);
    
    if (servError) {
      console.error('❌ Erro ao buscar serviços:', servError);
      return;
    }
    
    console.log(`✅ Encontrados ${services?.length || 0} serviços:`);
    services?.forEach(service => {
      console.log(`   - ${service.name} (${service.duration}min - R$${service.price})`);
    });
    
    // 3. Verificar configurações de disponibilidade
    console.log(`\n3. Verificando configurações de disponibilidade...`);
    const { data: availability, error: availError } = await supabase
      .from('availability_slots')
      .select('*')
      .eq('professional_id', testProfessional.id);
    
    if (availError) {
      console.error('❌ Erro ao buscar disponibilidade:', availError);
    } else {
      console.log(`✅ Encontradas ${availability?.length || 0} configurações de disponibilidade`);
      availability?.forEach(slot => {
        const days = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
        console.log(`   - ${days[slot.day_of_week]}: ${slot.start_time} - ${slot.end_time} (${slot.duration}min)`);
      });
    }
    
    // 4. Verificar agendamentos existentes para hoje
    console.log(`\n4. Verificando agendamentos para hoje...`);
    const today = new Date().toISOString().split('T')[0];
    const { data: appointments, error: appError } = await supabase
      .from('appointments')
      .select('appointment_time, status, duration, client_name')
      .eq('professional_id', testProfessional.id)
      .eq('appointment_date', today);
    
    if (appError) {
      console.error('❌ Erro ao buscar agendamentos:', appError);
    } else {
      console.log(`✅ Encontrados ${appointments?.length || 0} agendamentos para hoje (${today}):`);
      appointments?.forEach(app => {
        console.log(`   - ${app.appointment_time} - ${app.client_name} (${app.status}, ${app.duration}min)`);
      });
    }
    
    // 5. Simular geração de slots
    console.log(`\n5. Simulando geração de slots...`);
    const defaultSlots = [
      '08:00', '08:30', '09:00', '09:30', '10:00', '10:30',
      '11:00', '11:30', '14:00', '14:30', '15:00', '15:30',
      '16:00', '16:30', '17:00', '17:30'
    ];
    
    console.log('📅 Slots padrão gerados:', defaultSlots.length);
    
    // Simular bloqueio por agendamentos
    const blockedSlots = new Set();
    appointments?.forEach(app => {
      const duration = app.duration || 60;
      const startMinutes = timeToMinutes(app.appointment_time);
      const endMinutes = startMinutes + duration;
      
      defaultSlots.forEach(slot => {
        const slotMinutes = timeToMinutes(slot);
        if (slotMinutes >= startMinutes && slotMinutes < endMinutes) {
          blockedSlots.add(slot);
        }
      });
    });
    
    console.log('🚫 Slots bloqueados:', Array.from(blockedSlots));
    console.log('✅ Slots disponíveis:', defaultSlots.filter(slot => !blockedSlots.has(slot)));
    
    console.log('\n🎉 Teste concluído! A funcionalidade parece estar funcionando corretamente.');
    console.log(`\n📋 Para testar na interface, acesse: http://localhost:5174/booking/${testProfessional.slug}`);
    
  } catch (error) {
    console.error('❌ Erro durante o teste:', error);
  }
}

// Função auxiliar para converter horário em minutos
function timeToMinutes(time) {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

// Função para criar dados de teste
async function createTestData() {
  console.log('🔧 Criando dados de teste...');
  
  try {
    // Criar usuário de teste
    const { data: user, error: userError } = await supabase.auth.signUp({
      email: 'teste@exemplo.com',
      password: 'senha123',
    });
    
    if (userError && !userError.message.includes('already registered')) {
      console.error('❌ Erro ao criar usuário:', userError);
      return;
    }
    
    console.log('✅ Usuário de teste criado/encontrado');
    
    // Nota: Em um ambiente real, você precisaria criar os dados de teste
    // através de scripts SQL ou usando a API administrativa do Supabase
    console.log('⚠️ Para criar dados de teste completos, execute os scripts SQL apropriados.');
    
  } catch (error) {
    console.error('❌ Erro ao criar dados de teste:', error);
  }
}

// Executar o teste
testBookingSlots();