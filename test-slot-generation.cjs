const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Função para converter horário (HH:MM) em minutos
const timeToMinutes = (time) => {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
};

// Função para converter minutos em horário (HH:MM)
const minutesToTime = (minutes) => {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
};

// Função para gerar slots baseados na disponibilidade
const generateSlotsFromAvailability = (availabilitySlots, selectedDate) => {
  const dayOfWeek = selectedDate.getDay(); // 0 = Domingo, 1 = Segunda, etc.
  // Converter para o formato do banco: 0=Domingo vira 0, 1=Segunda vira 1, etc.
  // Mas no banco: 1=Segunda, 2=Terça, 3=Quarta, 4=Quinta, 5=Sexta, 6=Sábado, 0=Domingo
  const dbDayOfWeek = dayOfWeek === 0 ? 0 : dayOfWeek; // Manter 0 para domingo, outros dias ficam iguais
  console.log('📅 Data selecionada:', selectedDate.toDateString(), '- Dia da semana JS:', dayOfWeek, '- Dia no banco:', dbDayOfWeek);
  
  const slotsForDay = availabilitySlots.filter(slot => slot.day_of_week === dbDayOfWeek);
  
  console.log('🔍 Slots configurados para o dia da semana', dayOfWeek + ':', slotsForDay.length);
  slotsForDay.forEach(slot => {
    console.log(`   - ${slot.start_time} às ${slot.end_time} (duração: ${slot.duration || 30}min)`);
  });
  
  if (slotsForDay.length === 0) {
    console.log('⚠️ Nenhuma configuração de disponibilidade encontrada para o dia da semana:', dayOfWeek);
    return [];
  }
  
  const allSlots = [];
  
  slotsForDay.forEach(slot => {
    const startTime = slot.start_time;
    const endTime = slot.end_time;
    const duration = slot.duration || 30;
    
    console.log(`\n🕐 Gerando slots para ${startTime} - ${endTime} (intervalo: ${duration}min)`);
    
    // Converter horários para minutos para facilitar o cálculo
    const startMinutes = timeToMinutes(startTime);
    const endMinutes = timeToMinutes(endTime);
    
    console.log(`   - Início: ${startMinutes}min (${startTime})`);
    console.log(`   - Fim: ${endMinutes}min (${endTime})`);
    
    // Gerar slots de acordo com a duração
    for (let minutes = startMinutes; minutes < endMinutes; minutes += duration) {
      const timeSlot = minutesToTime(minutes);
      if (!allSlots.includes(timeSlot)) {
        allSlots.push(timeSlot);
        console.log(`   + Adicionado: ${timeSlot}`);
      }
    }
  });
  
  return allSlots.sort();
};

async function testSlotGeneration() {
  try {
    console.log('🧪 Testando geração de slots de horário\n');
    
    // Buscar o profissional SafertyBr79 que tem slots configurados
    const { data: professionals, error: profError } = await supabase
      .from('professionals')
      .select('*')
      .eq('slug', 'safetybr79')
      .limit(1);
    
    if (profError || !professionals || professionals.length === 0) {
      console.error('❌ Erro ao buscar profissional:', profError);
      return;
    }
    
    const professional = professionals[0];
    console.log('👨‍⚕️ Testando com profissional:', professional.name, '(ID:', professional.id + ')');
    
    // Buscar configurações de disponibilidade
    const { data: availabilitySlots, error: availError } = await supabase
      .from('availability_slots')
      .select('*')
      .eq('professional_id', professional.id)
      .order('day_of_week')
      .order('start_time');
    
    if (availError) {
      console.error('❌ Erro ao buscar slots de disponibilidade:', availError);
      return;
    }
    
    console.log('\n📋 Configurações de disponibilidade encontradas:', availabilitySlots?.length || 0);
    availabilitySlots?.forEach(slot => {
      const dayNames = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
      console.log(`   - ${dayNames[slot.day_of_week]}: ${slot.start_time} - ${slot.end_time} (${slot.duration || 30}min)`);
    });
    
    // Testar para diferentes dias da semana
    const testDates = [
      new Date('2025-01-20'), // Segunda-feira
      new Date('2025-01-21'), // Terça-feira
      new Date('2025-01-22'), // Quarta-feira
      new Date('2025-01-23'), // Quinta-feira
      new Date('2025-01-24'), // Sexta-feira
      new Date('2025-01-25'), // Sábado
      new Date('2025-01-26'), // Domingo
    ];
    
    console.log('\n🗓️ Testando geração de slots para diferentes dias:\n');
    
    testDates.forEach(date => {
      console.log('=' .repeat(60));
      const slots = generateSlotsFromAvailability(availabilitySlots || [], date);
      console.log(`\n✅ Slots gerados para ${date.toDateString()}:`, slots.length);
      if (slots.length > 0) {
        console.log('   Horários:', slots.join(', '));
      } else {
        console.log('   ⚠️ Nenhum horário disponível');
      }
      console.log('');
    });
    
  } catch (error) {
    console.error('❌ Erro no teste:', error);
  }
}

testSlotGeneration();