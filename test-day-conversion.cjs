const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function testDayConversion() {
  console.log('🧪 TESTE DE CONVERSÃO DE DIAS DA SEMANA\n');
  
  // Buscar dados do banco
  const { data: availabilitySlots, error } = await supabase
    .from('availability_slots')
    .select('day_of_week, start_time, end_time')
    .order('day_of_week');
    
  if (error) {
    console.error('❌ Erro ao buscar dados:', error);
    return;
  }
  
  console.log('📊 Dados no banco de dados:');
  const uniqueDays = [...new Set(availabilitySlots.map(slot => slot.day_of_week))];
  uniqueDays.forEach(day => {
    const dayName = {
      0: 'Domingo',
      1: 'Segunda-feira', 
      2: 'Terça-feira',
      3: 'Quarta-feira',
      4: 'Quinta-feira',
      5: 'Sexta-feira',
      6: 'Sábado'
    }[day];
    console.log(`   Dia ${day}: ${dayName}`);
  });
  
  console.log('\n🗓️ Testando conversão para diferentes datas:');
  
  const testDates = [
    new Date('2025-01-19'), // Domingo
    new Date('2025-01-20'), // Segunda
    new Date('2025-01-21'), // Terça
    new Date('2025-01-22'), // Quarta
    new Date('2025-01-23'), // Quinta
    new Date('2025-01-24'), // Sexta
    new Date('2025-01-25'), // Sábado
  ];
  
  testDates.forEach(date => {
    const jsDay = date.getDay();
    const dbDay = jsDay === 0 ? 0 : jsDay; // Conversão atual
    const hasSlots = availabilitySlots.some(slot => slot.day_of_week === dbDay);
    
    console.log(`   ${date.toDateString()} - JS: ${jsDay}, DB: ${dbDay}, Tem slots: ${hasSlots ? '✅' : '❌'}`);
  });
  
  console.log('\n🔍 Análise do problema:');
  console.log('   - JavaScript: 0=Domingo, 1=Segunda, 2=Terça, 3=Quarta, 4=Quinta, 5=Sexta, 6=Sábado');
  console.log('   - Banco de dados: 1=Segunda, 2=Terça, 3=Quarta, 4=Quinta, 5=Sexta, 6=Sábado, 0=Domingo');
  console.log('   - Conversão atual: JS 0->DB 0, JS 1->DB 1, JS 2->DB 2, etc.');
  console.log('   - Problema: Não há slots para domingo (0) no banco, mas há para dias 1-5');
}

testDayConversion().catch(console.error);