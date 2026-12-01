// Script para verificar a estrutura da tabela professionals no Supabase
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

// Carregar variáveis de ambiente
dotenv.config();

// Configurar cliente Supabase
const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Variáveis de ambiente VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY são necessárias');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

// Função para verificar a estrutura da tabela
async function checkTableStructure() {
  try {
    console.log('🔍 Verificando a estrutura da tabela professionals...');
    
    // Buscar um registro para ver os campos disponíveis
    const { data, error } = await supabase
      .from('professionals')
      .select('*')
      .limit(1);
    
    if (error) {
      console.error('❌ Erro ao consultar tabela:', error);
      return;
    }
    
    if (data && data.length > 0) {
      console.log('✅ Estrutura da tabela professionals:');
      const columns = Object.keys(data[0]);
      columns.forEach(column => {
        console.log(`- ${column}: ${typeof data[0][column]}`);
      });
      
      console.log('\n📊 Exemplo de registro:');
      console.log(JSON.stringify(data[0], null, 2));
    } else {
      console.log('⚠️ Nenhum registro encontrado na tabela professionals');
      
      // Tentar obter a definição da tabela via RPC ou outra abordagem
      console.log('🔍 Tentando obter definição da tabela via SQL...');
      
      // Verificar se a tabela existe
      const { data: tableExists, error: tableError } = await supabase
        .rpc('table_exists', { table_name: 'professionals' });
      
      if (tableError) {
        console.error('❌ Erro ao verificar existência da tabela:', tableError);
      } else {
        console.log(`✅ Tabela professionals existe: ${tableExists ? 'Sim' : 'Não'}`);
      }
    }
  } catch (error) {
    console.error('❌ Erro inesperado:', error);
  }
}

// Executar a função
checkTableStructure()
  .then(() => {
    console.log('✅ Script concluído');
  })
  .catch(error => {
    console.error('❌ Erro na execução do script:', error);
  });
