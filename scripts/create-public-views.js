// Script para criar views públicas no Supabase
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

// SQL para criar as views públicas
const createPublicViewsSQL = `
-- Criar uma view pública para os profissionais
CREATE OR REPLACE VIEW public_professionals AS
SELECT 
  id,
  name,
  slug,
  bio,
  avatar_url,
  created_at,
  updated_at
FROM 
  professionals;

-- Ativar Row Level Security (RLS) na view
ALTER VIEW public_professionals ENABLE ROW LEVEL SECURITY;

-- Criar política para permitir acesso de leitura para todos
DO $$
BEGIN
  -- Verificar se a política já existe
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' 
    AND tablename = 'public_professionals' 
    AND policyname = 'Allow public read access to professionals'
  ) THEN
    -- Criar a política se não existir
    EXECUTE 'CREATE POLICY "Allow public read access to professionals" 
      ON public_professionals
      FOR SELECT
      USING (true)';
  END IF;
END
$$;

-- Garantir que a view seja acessível pelo cliente anônimo
GRANT SELECT ON public_professionals TO anon;

-- Criar uma view pública para os serviços
CREATE OR REPLACE VIEW public_services AS
SELECT 
  id,
  name,
  description,
  price,
  duration,
  professional_id,
  is_active,
  created_at,
  updated_at
FROM 
  services
WHERE
  is_active = true;

-- Ativar Row Level Security (RLS) na view
ALTER VIEW public_services ENABLE ROW LEVEL SECURITY;

-- Criar política para permitir acesso de leitura para todos
DO $$
BEGIN
  -- Verificar se a política já existe
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' 
    AND tablename = 'public_services' 
    AND policyname = 'Allow public read access to services'
  ) THEN
    -- Criar a política se não existir
    EXECUTE 'CREATE POLICY "Allow public read access to services" 
      ON public_services
      FOR SELECT
      USING (true)';
  END IF;
END
$$;

-- Garantir que a view seja acessível pelo cliente anônimo
GRANT SELECT ON public_services TO anon;
`;

async function createPublicViews() {
  try {
    console.log('🔧 Criando views públicas no Supabase...');
    
    // Executar o SQL para criar as views
    const { data, error } = await supabase.rpc('exec_sql', {
      sql_query: createPublicViewsSQL
    });
    
    if (error) {
      console.error('❌ Erro ao criar views públicas:', error);
      
      // Tentar executar com outro método se o RPC falhar
      console.log('🔄 Tentando método alternativo...');
      
      // Dividir o SQL em comandos separados
      const sqlCommands = createPublicViewsSQL
        .split(';')
        .map(cmd => cmd.trim())
        .filter(cmd => cmd.length > 0);
      
      // Executar cada comando separadamente
      for (const cmd of sqlCommands) {
        console.log(`🔧 Executando: ${cmd.substring(0, 50)}...`);
        
        const { error } = await supabase.rpc('exec_sql', {
          sql_query: cmd + ';'
        });
        
        if (error) {
          console.error(`❌ Erro ao executar comando: ${error.message}`);
        }
      }
    } else {
      console.log('✅ Views públicas criadas com sucesso!');
    }
    
    // Verificar se as views foram criadas
    console.log('🔍 Verificando se as views foram criadas...');
    
    // Verificar view public_professionals
    const { data: profView, error: profError } = await supabase
      .from('public_professionals')
      .select('count(*)', { count: 'exact', head: true });
    
    if (profError) {
      console.error('❌ View public_professionals não foi criada:', profError);
    } else {
      console.log('✅ View public_professionals criada com sucesso!');
    }
    
    // Verificar view public_services
    const { data: servView, error: servError } = await supabase
      .from('public_services')
      .select('count(*)', { count: 'exact', head: true });
    
    if (servError) {
      console.error('❌ View public_services não foi criada:', servError);
    } else {
      console.log('✅ View public_services criada com sucesso!');
    }
    
  } catch (error) {
    console.error('❌ Erro inesperado:', error);
  }
}

// Executar a função
createPublicViews()
  .then(() => {
    console.log('✅ Script concluído');
  })
  .catch(error => {
    console.error('❌ Erro na execução do script:', error);
  });
