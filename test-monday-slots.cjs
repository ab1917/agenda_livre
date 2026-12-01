const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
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

const generateSlotsFromAvailability = (availabilitySlots, selectedDate) => {
  const dayOfWeek = selectedDate.getDay(); // 0 = Domingo, 1 = Segunda, etc.
  const dbDayOfWeek = dayOfWeek === 0 ? 0 : dayOfWeek;
  
  console.log('🗓️ Data selecionada:', selectedDate.toDateString());
  console.log('📅 JS dayOfWeek:', dayOfWeek, '- DB dayOfWeek:', dbDayOfWeek);
  
  const slotsForDay = availabilitySlots.filter(slot => slot.day_of_week === dbDayOfWeek);
  
  console.log('🔍 Slots encontrados para o dia:', slotsForDay.length);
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
    
    // Converter horários para minutos para facilitar o cálculo
    const startMinutes = timeToMinutes(startTime);
    const endMinutes = timeToMinutes(endTime);
    
    console.log(`⏰ Processando slot: ${startTime} (${startMinutes}min) até ${endTime} (${endMinutes}min) com duração ${duration}min`);
    
    // Gerar slots de acordo com a duração
    for (let minutes = startMinutes; minutes < endMinutes; minutes += duration) {
      const timeSlot = minutesToTime(minutes);
      if (!allSlots.includes(timeSlot)) {
        allSlots.push(timeSlot);
        console.log(`   ✅ Adicionado slot: ${timeSlot}`);
      }
    }
  });
  
  return allSlots.sort();
};

async function testMondaySlots() {
  console.log('🧪 TESTE DE GERAÇÃO DE SLOTS PARA SEGUNDA-FEIRA\n');
  
  try {
    // Buscar profissional SafertyBr79
    const { data: professional, error: profError } = await supabase
      .from('professionals')
      .select('*')
      .eq('slug', 'safetybr79')
      .single();
      
    if (profError) {
      console.error('❌ Erro ao buscar profissional:', profError);
      return;
    }
    
    console.log('👤 Profissional encontrado:', professional.name, '(ID:', professional.id + ')');
    
    // Buscar configurações de disponibilidade
    const { data: availabilitySlots, error: availError } = await supabase
      .from('availability_slots')
      .select('*')
      .eq('professional_id', professional.id)
      .order('day_of_week')
      .order('start_time');
      
    if (availError) {
      console.error('❌ Erro ao buscar slots:', availError);
      return;
    }
    
    console.log('📊 Total de configurações encontradas:', availabilitySlots.length);
    
    // Testar para segunda-feira (20/01/2025)
    const mondayDate = new Date(2025, 0, 20); // Ano, mês (0-indexado), dia
    console.log('\n🎯 Testando geração de slots para segunda-feira...');
    console.log('📅 Data criada:', mondayDate.toDateString(), '- getDay():', mondayDate.getDay());
    
    const generatedSlots = generateSlotsFromAvailability(availabilitySlots, mondayDate);
    
    console.log('\n📋 RESULTADO:');
    console.log('✅ Slots gerados:', generatedSlots.length);
    if (generatedSlots.length > 0) {
      console.log('🕐 Horários disponíveis:');
      generatedSlots.forEach(slot => console.log(`   - ${slot}`));
    } else {
      console.log('❌ Nenhum slot foi gerado!');
    }
    
  } catch (error) {
    console.error('❌ Erro no teste:', error);
  }
}

testMondaySlots().catch(console.error);