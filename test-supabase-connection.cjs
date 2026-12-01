const { createClient } = require('@supabase/supabase-js');

// Configuração do Supabase (usando as mesmas configurações do projeto)
const supabaseUrl = 'https://ixjhkqfqcqjqjqjqjqjq.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Iml4amhrcWZxY3FqcWpxanFqcWpxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzU5MjY0MDAsImV4cCI6MjA1MTUwMjQwMH0.Ej8JgLOLJKOLJKOLJKOLJKOLJKOLJKOLJKOLJKOLJKO';

const testConnection = async () => {
  console.log('🧪 Testando conexão com Supabase...');
  
  try {
    // Testar com configuração local (arquivo .env)
    const fs = require('fs');
    const path = require('path');
    
    // Tentar ler o arquivo .env
    const envPath = path.join(__dirname, '.env');
    if (fs.existsSync(envPath)) {
      console.log('📄 Arquivo .env encontrado, lendo configurações...');
      const envContent = fs.readFileSync(envPath, 'utf8');
      console.log('📋 Conteúdo do .env (primeiras linhas):');
      envContent.split('\n').slice(0, 5).forEach(line => {
        if (line.includes('VITE_SUPABASE')) {
          console.log('  ', line.substring(0, 50) + '...');
        }
      });
    } else {
      console.log('❌ Arquivo .env não encontrado');
    }
    
    // Testar conexão direta com URL hardcoded
    console.log('\n🔗 Testando conexão direta...');
    const supabase = createClient(
      'https://ixjhkqfqcqjqjqjqjqjq.supabase.co',
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Iml4amhrcWZxY3FqcWpxanFqcWpxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzU5MjY0MDAsImV4cCI6MjA1MTUwMjQwMH0.Ej8JgLOLJKOLJKOLJKOLJKOLJKOLJKOLJKOLJKOLJKO'
    );
    
    // Testar busca de profissional
    console.log('👤 Testando busca de profissional...');
    const { data: professional, error: profError } = await supabase
      .from('professionals')
      .select('*')
      .eq('slug', 'safetybr79')
      .single();
    
    if (profError) {
      console.error('❌ Erro ao buscar profissional:', profError);
      return;
    }
    
    console.log('✅ Profissional encontrado:', professional.name, '(ID:', professional.id, ')');
    
    // Testar busca de availability_slots
    console.log('\n⏰ Testando busca de availability_slots...');
    const { data: slots, error: slotsError } = await supabase
      .from('availability_slots')
      .select('*')
      .eq('professional_id', professional.id)
      .order('day_of_week')
      .order('start_time');
    
    if (slotsError) {
      console.error('❌ Erro ao buscar slots:', slotsError);
      return;
    }
    
    console.log('✅ Slots encontrados:', slots?.length || 0);
    if (slots && slots.length > 0) {
      console.log('📋 Primeiros 3 slots:');
      slots.slice(0, 3).forEach((slot, index) => {
        console.log(`  ${index + 1}. Dia: ${slot.day_of_week}, ${slot.start_time}-${slot.end_time}, Duração: ${slot.duration}min`);
      });
    }
    
    // Testar busca de agendamentos para uma data específica
    console.log('\n📅 Testando busca de agendamentos para 2025-01-20...');
    const { data: appointments, error: appError } = await supabase
      .from('appointments')
      .select(`
        appointment_time, 
        status, 
        duration,
        service:services(duration)
      `)
      .eq('professional_id', professional.id)
      .eq('appointment_date', '2025-01-20');
    
    if (appError) {
      console.error('❌ Erro ao buscar agendamentos:', appError);
      return;
    }
    
    console.log('✅ Agendamentos encontrados:', appointments?.length || 0);
    
    console.log('\n🎯 RESULTADO: Conexão com Supabase está funcionando!');
    console.log('- Profissional encontrado: ✅');
    console.log('- Slots de disponibilidade:', slots?.length || 0);
    console.log('- Agendamentos para 2025-01-20:', appointments?.length || 0);
    
  } catch (error) {
    console.error('❌ Erro durante o teste:', error);
  }
};

// Executar o teste
testConnection().then(() => {
  console.log('\n🏁 Teste concluído.');
}).catch(error => {
  console.error('❌ Erro no teste:', error);
});