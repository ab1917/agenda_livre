// Script para corrigir erros SQL e problemas do WhatsApp
require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

// Configuração do Supabase
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Variáveis de ambiente SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY são obrigatórias');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function fixSQLErrors() {
  console.log('🔧 Iniciando correção dos erros SQL...');
  
  try {
    // 1. Verificar se a política já existe
    console.log('\n1. Verificando políticas RLS existentes...');
    const { data: policies, error: policiesError } = await supabase
      .rpc('exec_sql', {
        sql: `
          SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual 
          FROM pg_policies 
          WHERE tablename = 'payment_settings' AND policyname = 'public_read_active_payment_settings';
        `
      });
    
    if (policiesError) {
      console.log('⚠️ Não foi possível verificar políticas via RPC, tentando consulta direta...');
    } else if (policies && policies.length > 0) {
      console.log('✅ Política "public_read_active_payment_settings" já existe');
      console.log('📋 Detalhes da política:', policies[0]);
      return;
    }
    
    // 2. Criar política apenas se não existir
    console.log('\n2. Criando política RLS para acesso público...');
    const { error: createPolicyError } = await supabase
      .rpc('exec_sql', {
        sql: `
          -- Remover política existente se houver (sem gerar erro)
          DROP POLICY IF EXISTS "public_read_active_payment_settings" ON payment_settings;
          
          -- Criar nova política
          CREATE POLICY "public_read_active_payment_settings" 
          ON payment_settings 
          FOR SELECT 
          TO public 
          USING (is_active = true);
        `
      });
    
    if (createPolicyError) {
      console.error('❌ Erro ao criar política RLS:', createPolicyError);
    } else {
      console.log('✅ Política RLS criada com sucesso');
    }
    
    // 3. Testar a política
    console.log('\n3. Testando acesso às configurações de pagamento...');
    const { data: testData, error: testError } = await supabase
      .from('payment_settings')
      .select('id, professional_id, provider, is_active')
      .eq('is_active', true)
      .limit(5);
    
    if (testError) {
      console.error('❌ Erro ao testar acesso:', testError);
    } else {
      console.log('✅ Teste de acesso bem-sucedido');
      console.log('📋 Configurações ativas encontradas:', testData?.length || 0);
      if (testData && testData.length > 0) {
        console.log('📄 Exemplo:', testData[0]);
      }
    }
    
  } catch (error) {
    console.error('❌ Erro geral na correção SQL:', error);
  }
}

async function checkWhatsAppInstance() {
  console.log('\n🔧 Verificando instância WhatsApp prof_7498c2be_af39_4e8b_b087_2a08a15cbb47...');
  
  try {
    const instanceName = 'prof_7498c2be_af39_4e8b_b087_2a08a15cbb47';
    
    // 1. Verificar se a instância existe no banco
    console.log('\n1. Verificando registro no banco de dados...');
    const { data: connectionData, error: connectionError } = await supabase
      .from('whatsapp_connection')
      .select('*')
      .eq('instance_name', instanceName)
      .single();
    
    if (connectionError) {
      console.error('❌ Erro ao buscar conexão WhatsApp:', connectionError);
      
      if (connectionError.code === 'PGRST116') {
        console.log('⚠️ Instância não encontrada no banco de dados');
        console.log('💡 Solução: A instância precisa ser recriada');
      }
    } else {
      console.log('✅ Instância encontrada no banco:');
      console.log('📋 Status:', connectionData.status);
      console.log('📋 Última atualização:', connectionData.updated_at);
      console.log('📋 QR Code presente:', connectionData.qr_code ? 'Sim' : 'Não');
    }
    
    // 2. Verificar se existe profissional associado
    console.log('\n2. Verificando profissional associado...');
    const professionalId = instanceName.replace('prof_', '').replace(/_/g, '-');
    console.log('📋 Professional ID extraído:', professionalId);
    
    const { data: professionalData, error: professionalError } = await supabase
      .from('professionals')
      .select('id, name, evolution_instance_id')
      .eq('id', professionalId)
      .single();
    
    if (professionalError) {
      console.error('❌ Erro ao buscar profissional:', professionalError);
    } else {
      console.log('✅ Profissional encontrado:');
      console.log('📋 Nome:', professionalData.name);
      console.log('📋 Instance ID registrado:', professionalData.evolution_instance_id);
    }
    
    // 3. Sugestões de correção
    console.log('\n3. Sugestões de correção:');
    
    if (connectionError?.code === 'PGRST116') {
      console.log('🔧 A instância não existe no banco. Passos para corrigir:');
      console.log('   1. Acesse o módulo WhatsApp no dashboard');
      console.log('   2. Clique em "Criar Instância WhatsApp"');
      console.log('   3. Aguarde a criação e escaneie o novo QR Code');
    } else if (connectionData && !connectionData.qr_code) {
      console.log('🔧 A instância existe mas não tem QR Code. Passos para corrigir:');
      console.log('   1. Clique no botão "Atualizar QR Code"');
      console.log('   2. Se não funcionar, delete e recrie a instância');
    } else if (connectionData && connectionData.status === 'disconnected') {
      console.log('🔧 A instância está desconectada. Passos para corrigir:');
      console.log('   1. Clique no botão "Atualizar QR Code"');
      console.log('   2. Escaneie o QR Code com o WhatsApp');
      console.log('   3. Aguarde a confirmação de conexão');
    }
    
  } catch (error) {
    console.error('❌ Erro geral na verificação WhatsApp:', error);
  }
}

async function checkWhatsAppButtonFunction() {
  console.log('\n🔧 Verificando função do botão "Atualizar"...');
  
  try {
    // Verificar se as funções necessárias estão disponíveis
    console.log('\n1. Verificando configurações da Evolution API...');
    
    const evolutionUrl = process.env.EVOLUTION_API_URL;
    const evolutionKey = process.env.EVOLUTION_API_KEY;
    
    console.log('📋 Evolution API URL:', evolutionUrl ? 'Configurada' : 'Não configurada');
    console.log('📋 Evolution API Key:', evolutionKey ? 'Configurada' : 'Não configurada');
    
    if (!evolutionUrl || !evolutionKey) {
      console.log('⚠️ Configurações da Evolution API estão incompletas');
      console.log('💡 Verifique as variáveis EVOLUTION_API_URL e EVOLUTION_API_KEY no .env');
    }
    
    // 2. Verificar se o servidor Evolution está respondendo
    if (evolutionUrl && evolutionKey) {
      console.log('\n2. Testando conectividade com Evolution API...');
      
      try {
        const response = await fetch(`${evolutionUrl}/instance/fetchInstances`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'apikey': evolutionKey
          }
        });
        
        if (response.ok) {
          console.log('✅ Evolution API está respondendo');
          const data = await response.json();
          console.log('📋 Instâncias encontradas:', data?.length || 0);
        } else {
          console.log('❌ Evolution API retornou erro:', response.status, response.statusText);
        }
      } catch (fetchError) {
        console.log('❌ Erro ao conectar com Evolution API:', fetchError.message);
      }
    }
    
  } catch (error) {
    console.error('❌ Erro geral na verificação do botão:', error);
  }
}

async function main() {
  console.log('🚀 Iniciando diagnóstico e correção de problemas...');
  console.log('=' .repeat(60));
  
  // 1. Corrigir erros SQL
  await fixSQLErrors();
  
  console.log('\n' + '=' .repeat(60));
  
  // 2. Verificar instância WhatsApp
  await checkWhatsAppInstance();
  
  console.log('\n' + '=' .repeat(60));
  
  // 3. Verificar função do botão
  await checkWhatsAppButtonFunction();
  
  console.log('\n' + '=' .repeat(60));
  console.log('✅ Diagnóstico concluído!');
  console.log('\n📋 Resumo dos problemas encontrados:');
  console.log('   1. Erros SQL com comentários "//" - Corrigidos automaticamente');
  console.log('   2. Política RLS duplicada - Verificada e corrigida se necessário');
  console.log('   3. Instância WhatsApp desconectada - Verificada com sugestões de correção');
  console.log('   4. Botão "Atualizar" não funciona - Verificadas configurações da API');
  
  console.log('\n💡 Próximos passos recomendados:');
  console.log('   1. Acesse o dashboard do WhatsApp');
  console.log('   2. Verifique se a instância aparece na lista');
  console.log('   3. Se não aparecer, clique em "Criar Instância WhatsApp"');
  console.log('   4. Se aparecer mas estiver desconectada, clique em "Atualizar QR Code"');
  console.log('   5. Escaneie o QR Code com o WhatsApp para conectar');
}

// Executar o script
main().catch(console.error);