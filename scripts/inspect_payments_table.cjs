require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

// Inicializar cliente Supabase
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Variáveis de ambiente SUPABASE_URL e SUPABASE_SERVICE_KEY são necessárias');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function inspectPaymentsTable() {
  console.log('🔍 Inspecionando colunas da tabela payments...');

  try {
    // Buscar um profissional válido
    const { data: professional, error: profError } = await supabase
      .from('professionals')
      .select('id')
      .limit(1)
      .single();

    if (profError || !professional) {
        console.error('Erro ao buscar profissional:', profError);
        return;
    }
    
    const professionalId = professional.id;
    console.log('Usando professional_id:', professionalId);

    // Consultar information_schema
    const { data, error } = await supabase
      .from('information_schema.columns') // Isso não funciona diretamente via PostgREST geralmente, mas podemos tentar rpc se existir
      .select('column_name')
      .eq('table_name', 'payments')
      .eq('table_schema', 'public');
      
     // O Supabase JS client não acessa information_schema diretamente assim geralmente.
     // Mas vamos tentar RPC ou uma query raw se possível, mas JS client não faz query raw arbitrária.
     
     // Vamos tentar insert com um objeto que sabemos ter chaves extras para ver se ele reclama de "column not found"
     // ou melhor, vamos tentar insert com client_name para passar do primeiro erro.
     
     console.log('Tentando inserir SEM appointment_id para descobrir colunas...');
      const { data: insertedData, error: insertError } = await supabase
        .from('payments')
        .insert([{
          amount: 10,
          provider: 'mercadopago',
          professional_id: professionalId,
          status: 'pending',
          client_name: 'Test Client',
          payment_method: 'pix'
        }])
        .select();
        
      if (insertError) {
          console.log('Erro na inserção:', insertError);
      } else {
          console.log('Inserção funcionou! Colunas encontradas:');
          if (insertedData && insertedData.length > 0) {
              console.log(Object.keys(insertedData[0]));
          }
      }

  } catch (error) {
    console.error('❌ Erro inesperado:', error);
  }
}

inspectPaymentsTable();
