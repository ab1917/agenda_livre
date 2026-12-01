const { createClient } = require('@supabase/supabase-js');

// Configuração do Supabase
const supabaseUrl = 'https://ixjhkqfqcqjqjqjqjqjq.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Iml4amhrcWZxY3FqcWpxanFqcWpxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzU5MjY0MDAsImV4cCI6MjA1MTUwMjQwMH0.Ej8JgLOLJKOLJKOLJKOLJKOLJKOLJKOLJKOLJKOLJKO';
const supabase = createClient(supabaseUrl, supabaseKey);

// Simular a lógica de fetchAvailableSlots
const simulateeDateClick = async () => {
  console.log('🧪 Simulando clique em uma data na interface pública...');
  
  // Dados simulados (como se fossem do estado do componente)
  const professional = { id: 'safetybr79' };
  const selectedDate = new Date(2025, 0, 20); // Segunda-feira, 20 de janeiro de 2025
  
  console.log('👤 Professional ID:', professional.id);
  console.log('📅 Data selecionada:', selectedDate.toDateString());
  console.log('📅 getDay():', selectedDate.getDay());
  
  try {
    // Verificar se professional?.id e selectedDate existem (condição do useEffect)
    if (!professional?.id || !selectedDate) {
      console.log('❌ Condições não atendidas para chamar fetchAvailableSlots');
      console.log('- professional?.id:', professional?.id);
      console.log('- selectedDate:', selectedDate);
      return;
    }
    
    console.log('✅ Condições atendidas, chamando fetchAvailableSlots...');
    
    // Formatar a data selecionada para YYYY-MM-DD
    const formattedDate = selectedDate.toISOString().split('T')[0];
    console.log('📅 Data formatada:', formattedDate);
    
    // Buscar configurações de disponibilidade do profissional
    console.log('🔍 Buscando configurações de disponibilidade...');
    const { data: availabilitySlots, error: availabilityError } = await supabase
      .from('availability_slots')
      .select('*')
      .eq('professional_id', professional.id)
      .order('day_of_week')
      .order('start_time');
    
    if (availabilityError) {
      console.error('❌ Erro ao buscar configurações de disponibilidade:', availabilityError);
      return;
    }
    
    console.log('📊 Configurações de disponibilidade encontradas:', availabilitySlots?.length || 0);
    if (availabilitySlots && availabilitySlots.length > 0) {
      console.log('📋 Primeiras 3 configurações:');
      availabilitySlots.slice(0, 3).forEach((slot, index) => {
        console.log(`  ${index + 1}. Dia: ${slot.day_of_week}, Horário: ${slot.start_time}-${slot.end_time}, Duração: ${slot.duration}min`);
      });
    }
    
    // Buscar agendamentos existentes para a data selecionada
    console.log('🔍 Buscando agendamentos existentes...');
    const { data: existingAppointments, error: appointmentsError } = await supabase
      .from('appointments')
      .select(`
        appointment_time, 
        status, 
        duration,
        service:services(duration)
      `)
      .eq('professional_id', professional.id)
      .eq('appointment_date', formattedDate);
      
    if (appointmentsError) {
      console.error('❌ Erro ao buscar agendamentos existentes:', appointmentsError);
      return;
    }
    
    console.log('📊 Agendamentos existentes encontrados:', existingAppointments?.length || 0);
    
    // Simular a função generateSlotsFromAvailability
    const generateSlotsFromAvailability = (availabilitySlots, selectedDate) => {
      const dayOfWeek = selectedDate.getDay(); // 0 = Domingo, 1 = Segunda, etc.
      const dbDayOfWeek = dayOfWeek === 0 ? 0 : dayOfWeek; // Domingo permanece 0, outros dias permanecem iguais
      console.log('🗓️ Data selecionada:', selectedDate.toDateString(), '- JS dayOfWeek:', dayOfWeek, '- DB dayOfWeek:', dbDayOfWeek);
      
      const slotsForDay = availabilitySlots.filter(slot => slot.day_of_week === dbDayOfWeek);
      
      if (slotsForDay.length === 0) {
        console.log('⚠️ Nenhuma configuração de disponibilidade encontrada para o dia da semana:', dayOfWeek);
        return [];
      }
      
      console.log('✅ Configurações encontradas para o dia:', slotsForDay.length);
      
      const allSlots = [];
      
      // Função auxiliar para converter horário (HH:MM) em minutos
      const timeToMinutes = (time) => {
        const [hours, minutes] = time.split(':').map(Number);
        return hours * 60 + minutes;
      };
      
      // Função auxiliar para converter minutos em horário (HH:MM)
      const minutesToTime = (minutes) => {
        const hours = Math.floor(minutes / 60);
        const mins = minutes % 60;
        return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
      };
      
      slotsForDay.forEach(slot => {
        const startTime = slot.start_time;
        const endTime = slot.end_time;
        const duration = slot.duration || 30;
        
        console.log(`⏰ Processando slot: ${startTime}-${endTime} (duração: ${duration}min)`);
        
        // Converter horários para minutos para facilitar o cálculo
        const startMinutes = timeToMinutes(startTime);
        const endMinutes = timeToMinutes(endTime);
        
        // Gerar slots de acordo com a duração
        for (let minutes = startMinutes; minutes < endMinutes; minutes += duration) {
          const timeSlot = minutesToTime(minutes);
          if (!allSlots.includes(timeSlot)) {
            allSlots.push(timeSlot);
          }
        }
      });
      
      return allSlots.sort();
    };
    
    // Gerar horários baseados nas configurações de disponibilidade
    let timeSlots = [];
    
    if (availabilitySlots && availabilitySlots.length > 0) {
      console.log('🔧 Gerando slots baseados nas configurações de disponibilidade...');
      timeSlots = generateSlotsFromAvailability(availabilitySlots, selectedDate);
      console.log('⏰ Slots gerados:', timeSlots.length);
      if (timeSlots.length > 0) {
        console.log('📋 Primeiros 5 slots:', timeSlots.slice(0, 5));
      }
    } else {
      console.log('⚠️ Nenhuma configuração de disponibilidade encontrada, usando slots padrão');
      // Slots padrão (como no código original)
      timeSlots = [
        "08:00", "08:30", "09:00", "09:30", "10:00", "10:30", "11:00", "11:30",
        "14:00", "14:30", "15:00", "15:30", "16:00", "16:30", "17:00", "17:30"
      ];
    }
    
    // Simular a criação do slotStatus
    const slotStatus = timeSlots.map(time => {
      const isBooked = existingAppointments?.some(apt => 
        apt.appointment_time === time && apt.status !== 'cancelled'
      );
      
      return {
        time,
        status: isBooked ? 'booked' : 'available'
      };
    });
    
    console.log('📊 Status final dos slots:');
    console.log('- Total de slots:', slotStatus.length);
    console.log('- Slots disponíveis:', slotStatus.filter(s => s.status === 'available').length);
    console.log('- Slots ocupados:', slotStatus.filter(s => s.status === 'booked').length);
    
    if (slotStatus.length > 0) {
      console.log('📋 Primeiros 5 slots com status:');
      slotStatus.slice(0, 5).forEach(slot => {
        console.log(`  ${slot.time}: ${slot.status}`);
      });
    }
    
    console.log('\n🎯 RESULTADO: A função fetchAvailableSlots deveria atualizar o estado slotStatus com', slotStatus.length, 'slots');
    
    if (slotStatus.length === 0) {
      console.log('❌ PROBLEMA: Nenhum slot foi gerado! Isso explicaria por que os horários não aparecem na interface.');
    } else {
      console.log('✅ Slots foram gerados corretamente. O problema pode estar em outro lugar.');
    }
    
  } catch (error) {
    console.error('❌ Erro durante a simulação:', error);
  }
};

// Executar a simulação
simulateeDateClick().then(() => {
  console.log('\n🏁 Simulação concluída.');
}).catch(error => {
  console.error('❌ Erro na simulação:', error);
});