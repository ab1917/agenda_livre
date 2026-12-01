const fs = require('fs');
const path = require('path');

// Função para ler o arquivo .env
function loadEnv() {
  try {
    const envPath = path.join(__dirname, '.env');
    const envContent = fs.readFileSync(envPath, 'utf8');
    const envVars = {};
    
    envContent.split('\n').forEach(line => {
      const [key, ...valueParts] = line.split('=');
      if (key && valueParts.length > 0) {
        envVars[key.trim()] = valueParts.join('=').trim().replace(/^["']|["']$/g, '');
      }
    });
    
    return envVars;
  } catch (error) {
    console.error('❌ Erro ao ler arquivo .env:', error.message);
    return {};
  }
}

// Função para testar conectividade básica
async function testBasicConnection() {
  console.log('🧪 Testando conectividade básica com Supabase...');
  
  const env = loadEnv();
  
  if (!env.VITE_SUPABASE_URL || !env.VITE_SUPABASE_ANON_KEY) {
    console.error('❌ Variáveis de ambiente do Supabase não encontradas');
    return;
  }
  
  console.log('🔗 URL do Supabase:', env.VITE_SUPABASE_URL);
  console.log('🔑 Chave anônima:', env.VITE_SUPABASE_ANON_KEY.substring(0, 20) + '...');
  
  try {
    // Teste simples de conectividade
    const response = await fetch(`${env.VITE_SUPABASE_URL}/rest/v1/`, {
      method: 'GET',
      headers: {
        'apikey': env.VITE_SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${env.VITE_SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log('📡 Status da resposta:', response.status);
    console.log('📡 Headers da resposta:', Object.fromEntries(response.headers.entries()));
    
    if (response.ok) {
      console.log('✅ Conectividade básica com Supabase OK');
      
      // Testar busca de profissional específico
      await testProfessionalQuery(env);
    } else {
      console.error('❌ Erro na conectividade:', response.statusText);
      const errorText = await response.text();
      console.error('❌ Detalhes do erro:', errorText);
    }
  } catch (error) {
    console.error('❌ Erro de rede:', error.message);
    console.error('❌ Stack trace:', error.stack);
  }
}

// Função para testar busca de profissional
async function testProfessionalQuery(env) {
  console.log('\n👤 Testando busca de profissional...');
  
  try {
    const response = await fetch(`${env.VITE_SUPABASE_URL}/rest/v1/professionals?slug=eq.safetybr79&select=*`, {
      method: 'GET',
      headers: {
        'apikey': env.VITE_SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${env.VITE_SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log('📡 Status da busca de profissional:', response.status);
    
    if (response.ok) {
      const data = await response.json();
      console.log('✅ Profissional encontrado:', data.length > 0 ? 'SIM' : 'NÃO');
      if (data.length > 0) {
        console.log('👤 Dados do profissional:', {
          id: data[0].id,
          name: data[0].name,
          slug: data[0].slug
        });
        
        // Testar busca de availability_slots
        await testAvailabilitySlots(env, data[0].id);
      }
    } else {
      console.error('❌ Erro na busca de profissional:', response.statusText);
      const errorText = await response.text();
      console.error('❌ Detalhes:', errorText);
    }
  } catch (error) {
    console.error('❌ Erro ao buscar profissional:', error.message);
  }
}

// Função para testar busca de availability_slots
async function testAvailabilitySlots(env, professionalId) {
  console.log('\n⏰ Testando busca de availability_slots...');
  
  try {
    const response = await fetch(`${env.VITE_SUPABASE_URL}/rest/v1/availability_slots?professional_id=eq.${professionalId}&select=*&order=day_of_week,start_time`, {
      method: 'GET',
      headers: {
        'apikey': env.VITE_SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${env.VITE_SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log('📡 Status da busca de slots:', response.status);
    
    if (response.ok) {
      const data = await response.json();
      console.log('✅ Slots de disponibilidade encontrados:', data.length);
      if (data.length > 0) {
        console.log('⏰ Primeiros 3 slots:', data.slice(0, 3).map(slot => ({
          day_of_week: slot.day_of_week,
          start_time: slot.start_time,
          end_time: slot.end_time,
          duration: slot.duration
        })));
      }
    } else {
      console.error('❌ Erro na busca de slots:', response.statusText);
      const errorText = await response.text();
      console.error('❌ Detalhes:', errorText);
    }
  } catch (error) {
    console.error('❌ Erro ao buscar slots:', error.message);
  }
}

// Executar teste
testBasicConnection().then(() => {
  console.log('\n🏁 Teste de conectividade concluído.');
}).catch(error => {
  console.error('❌ Erro no teste:', error);
});