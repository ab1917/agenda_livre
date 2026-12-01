const { createClient } = require('@supabase/supabase-js');
const { format, addDays } = require('date-fns');

// Carregar variáveis de ambiente
require('dotenv').config();

// Configuração do Supabase
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

const log = {
  info: (msg) => console.log(`ℹ️  ${msg}`),
  success: (msg) => console.log(`✅ ${msg}`),
  warning: (msg) => console.log(`⚠️  ${msg}`),
  error: (msg) => console.log(`❌ ${msg}`),
  header: (msg) => {
    console.log('\n' + '='.repeat(60));
    console.log(`🔧 ${msg}`);
    console.log('='.repeat(60));
  }
};

// Função auxiliar para converter horário (HH:MM) em minutos
function timeToMinutes(time) {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

// Função para calcular quais slots devem ser bloqueados baseado na duração do serviço
function getBlockedSlotsByDuration(appointmentTime, durationMinutes, allSlots) {
  const blockedSlots = [];
  const startMinutes = timeToMinutes(appointmentTime);
  const endMinutes = startMinutes + durationMinutes;
  
  // Encontrar todos os slots que estão dentro do período do agendamento
  allSlots.forEach(slot => {
    const slotMinutes = timeToMinutes(slot);
    // Se o slot está dentro do período do agendamento, deve ser bloqueado
    if (slotMinutes >= startMinutes && slotMinutes < endMinutes) {
      blockedSlots.push(slot);
    }
  });
  
  return blockedSlots;
}

async function testDurationBlocking() {
  try {
    log.header('TESTE DE BLOQUEIO POR DURAÇÃO DE SERVIÇO');
    
    // 1. Buscar qualquer profissional
    log.info('1. Buscando profissional...');
    const { data: professionals, error: profError } = await supabase
      .from('professionals')
      .select('id, name, user_id')
      .limit(1);
    
    if (profError || !professionals || professionals.length === 0) {
      log.error('Nenhum profissional ativo encontrado');
      return;
    }
    
    const professional = professionals[0];
    log.success(`Profissional encontrado: ${professional.name} (ID: ${professional.id})`);
    
    // 2. Buscar qualquer serviço do profissional
    log.info('2. Buscando serviço do profissional...');
    const { data: services, error: serviceError } = await supabase
      .from('services')
      .select('id, name, duration, price')
      .eq('professional_id', professional.id)
      .limit(1);
    
    let service;
    if (serviceError || !services || services.length === 0) {
      log.warning('Nenhum serviço encontrado. Criando serviço de teste...');
      
      // Criar um serviço de teste
      const { data: newService, error: createServiceError } = await supabase
        .from('services')
        .insert({
          name: 'Serviço de Teste - Bloqueio por Duração',
          duration: 90, // 1h30min para testar bloqueio
          price: 100.00,
          professional_id: professional.id,
          is_active: true
        })
        .select()
        .single();
      
      if (createServiceError) {
        log.error('Erro ao criar serviço de teste:', createServiceError);
        return;
      }
      
      service = newService;
      log.success(`Serviço de teste criado: ${service.name} (Duração: ${service.duration} min)`);
    } else {
      service = services[0];
      log.success(`Serviço encontrado: ${service.name} (Duração: ${service.duration} min, Preço: R$ ${service.price})`);
    }
    
    // 3. Criar data de teste (amanhã)
    const testDate = format(addDays(new Date(), 1), 'yyyy-MM-dd');
    log.info(`3. Data de teste: ${testDate}`);
    
    // 4. Criar agendamento de teste
    log.info('4. Criando agendamento de teste...');
    const testAppointment = {
      professional_id: professional.id,
      service_id: service.id,
      client_name: 'Teste Duração',
      client_phone: '11999999999',
      client_email: 'teste@teste.com',
      appointment_date: testDate,
      appointment_time: '10:00',
      duration: service.duration,
      total_price: service.price,
      status: 'confirmed',
      notes: 'Teste de bloqueio por duração'
    };
    
    const { data: createdAppointment, error: createError } = await supabase
      .from('appointments')
      .insert([testAppointment])
      .select()
      .single();
    
    if (createError) {
      log.error(`Erro ao criar agendamento: ${createError.message}`);
      return;
    }
    
    log.success(`Agendamento criado: ID ${createdAppointment.id}`);
    
    // 5. Simular busca de slots disponíveis
    log.info('5. Simulando busca de slots disponíveis...');
    
    // Buscar agendamentos existentes para a data
    const { data: existingAppointments, error: appointmentsError } = await supabase
      .from('appointments')
      .select(`
        appointment_time, 
        status, 
        duration,
        service:services(duration)
      `)
      .eq('professional_id', professional.id)
      .eq('appointment_date', testDate);
    
    if (appointmentsError) {
      log.error(`Erro ao buscar agendamentos: ${appointmentsError.message}`);
      return;
    }
    
    // Slots padrão
    const defaultSlots = [
      '08:00', '08:30', '09:00', '09:30', '10:00', '10:30',
      '11:00', '11:30', '14:00', '14:30', '15:00', '15:30',
      '16:00', '16:30', '17:00', '17:30'
    ];
    
    // Calcular slots bloqueados
    const allBlockedSlots = new Set();
    
    existingAppointments?.forEach(appointment => {
      const duration = appointment.duration || appointment.service?.duration || 60;
      
      const blockedSlots = getBlockedSlotsByDuration(
        appointment.appointment_time, 
        duration, 
        defaultSlots
      );
      
      log.info(`Agendamento às ${appointment.appointment_time} (${duration}min) bloqueia: ${blockedSlots.join(', ')}`);
      
      blockedSlots.forEach(slot => allBlockedSlots.add(slot));
    });
    
    // Marcar status dos slots
    const slotsWithStatus = defaultSlots.map(slot => {
      const existingAppointment = existingAppointments?.find(app => app.appointment_time === slot);
      
      if (allBlockedSlots.has(slot)) {
        if (existingAppointment) {
          return { time: slot, status: existingAppointment.status === 'pending' ? 'reserved' : 'booked' };
        } else {
          return { time: slot, status: 'booked' }; // Bloqueado pela duração
        }
      } else {
        return { time: slot, status: 'available' };
      }
    });
    
    // 6. Mostrar resultados
    log.info('6. Resultado do teste:');
    console.log('\n📅 Status dos slots:');
    slotsWithStatus.forEach(slot => {
      const icon = slot.status === 'available' ? '🟢' : 
                   slot.status === 'reserved' ? '🟡' : '🔴';
      console.log(`${icon} ${slot.time} - ${slot.status}`);
    });
    
    console.log(`\n🚫 Total de slots bloqueados: ${Array.from(allBlockedSlots).length}`);
    console.log(`🚫 Slots bloqueados: ${Array.from(allBlockedSlots).join(', ')}`);
    
    const availableSlots = slotsWithStatus.filter(s => s.status === 'available');
    console.log(`🟢 Slots disponíveis: ${availableSlots.length}`);
    
    // 7. Limpar agendamento de teste
    log.info('7. Limpando agendamento de teste...');
    const { error: deleteError } = await supabase
      .from('appointments')
      .delete()
      .eq('id', createdAppointment.id);
    
    if (deleteError) {
      log.error(`Erro ao deletar agendamento: ${deleteError.message}`);
    } else {
      log.success('Agendamento de teste removido com sucesso');
    }
    
    log.success('Teste de bloqueio por duração concluído!');
    
  } catch (error) {
    log.error(`Erro durante o teste: ${error.message}`);
  }
}

// Executar teste
testDurationBlocking().then(() => {
  console.log('\n🏁 Teste finalizado');
  process.exit(0);
}).catch(error => {
  console.error('❌ Erro fatal:', error);
  process.exit(1);
});