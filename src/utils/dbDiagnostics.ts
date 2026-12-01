import { supabase } from '@/integrations/supabase/client';

export const initializeDatabase = async () => {
  try {
    // First check basic Supabase connection
    const { data: authData, error: authError } = await supabase.auth.getSession();
    if (authError) {
      throw new Error(`Supabase auth check failed: ${authError.message}`);
    }
    console.log('Supabase connection OK');

    // Check profissionals table structure
    const { data: tableData, error: tableError } = await supabase
      .from('profissionals')
      .select('*')
      .limit(0);

    if (tableError) {
      throw new Error(`Profissionals table check failed: ${tableError.message}`);
    }
    console.log('Profissionals table columns:', tableData);
    return true;
  } catch (err) {
    console.error('Database initialization error:', err);
    throw err;
  }
};

// Call this during app startup
// initializeDatabase().then(() => console.log('Database ready')).catch(console.error);


export const checkDatabaseConnection = async () => {
  const startTime = Date.now();
  try {
    const { data, error } = await supabase.from('users').select('count').limit(1);
    const endTime = Date.now();
    const duration = endTime - startTime;
    
    console.log(`🔍 Teste de conexão com o banco: ${duration}ms`);
    
    if (error) {
      console.error('❌ Erro no teste de conexão:', error);
      return { success: false, duration, error };
    }
    
    return { success: true, duration, data };
  } catch (error) {
    const endTime = Date.now();
    const duration = endTime - startTime;
    console.error('❌ Exceção no teste de conexão:', error);
    return { success: false, duration, error };
  }
};

// Adicionar esta função ao arquivo existente
export const monitorDatabasePerformance = async () => {
  const results = [];
  
  for (let i = 0; i < 3; i++) {
    const result = await checkDatabaseConnection();
    results.push(result);
    await new Promise(resolve => setTimeout(resolve, 1000)); // Esperar 1 segundo entre testes
  }
  
  const avgDuration = results.reduce((sum, r) => sum + r.duration, 0) / results.length;
  const allSuccessful = results.every(r => r.success);
  
  console.log(`📊 Performance do banco: ${allSuccessful ? 'Estável' : 'Instável'}, Tempo médio: ${avgDuration}ms`);
  return {
    stable: allSuccessful,
    avgDuration,
    results
  };
};

// Chamar esta função durante a inicialização da aplicação
// monitorDatabasePerformance().then(console.log).catch(console.error);
