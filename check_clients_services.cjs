require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

const userId = '612985af-b040-4c72-8d78-ccbe038973b1';

async function checkClientsAndServices() {
  try {
    console.log('🔍 Verificando clientes e serviços...');
    
    // Verificar clientes
    const { data: clients, error: clientsError } = await supabase
      .from('clients')
      .select('*')
      .eq('user_id', userId);
      
    if (clientsError) {
      console.error('❌ Erro ao buscar clientes:', clientsError);
    } else {
      console.log('👥 Clientes encontrados:', clients?.length || 0);
      if (clients && clients.length > 0) {
        console.log('📋 Primeiros clientes:', clients.slice(0, 3));
      }
    }
    
    // Verificar serviços
    const { data: services, error: servicesError } = await supabase
      .from('services')
      .select('*')
      .eq('professional_id', userId);
      
    if (servicesError) {
      console.error('❌ Erro ao buscar serviços:', servicesError);
    } else {
      console.log('🛠️ Serviços encontrados:', services?.length || 0);
      if (services && services.length > 0) {
        console.log('📋 Primeiros serviços:', services.slice(0, 3));
      }
    }
    
    // Verificar se as tabelas existem
    const { data: clientsSchema, error: clientsSchemaError } = await supabase
      .from('clients')
      .select('*', { count: 'exact', head: true })
      .limit(1);
      
    if (clientsSchemaError) {
      console.error('❌ Erro na estrutura da tabela clients:', clientsSchemaError);
    } else {
      console.log('✅ Tabela clients acessível');
    }
    
    const { data: servicesSchema, error: servicesSchemaError } = await supabase
      .from('services')
      .select('*', { count: 'exact', head: true })
      .limit(1);
      
    if (servicesSchemaError) {
      console.error('❌ Erro na estrutura da tabela services:', servicesSchemaError);
    } else {
      console.log('✅ Tabela services acessível');
    }
    
  } catch (err) {
    console.error('❌ Erro geral:', err);
  }
}

checkClientsAndServices();