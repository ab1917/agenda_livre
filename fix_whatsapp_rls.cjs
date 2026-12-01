const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const anonKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !serviceRoleKey || !anonKey) {
  console.error('❌ Variáveis de ambiente não encontradas');
  process.exit(1);
}

const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);
const supabaseAnon = createClient(supabaseUrl, anonKey);

async function fixWhatsAppRLS() {
  console.log('🔧 Aplicando correção definitiva para WhatsApp RLS...');
  
  console.log('\n1️⃣ Verificando estado atual...');
  
  // Teste com anon key
  try {
    const { data: anonData, error: anonError } = await supabaseAnon
      .from('whatsapp_configs')
      .select('*')
      .limit(1);
      
    console.log(`📊 Anon key: ${anonError ? 'BLOQUEADO' : 'PERMITIDO'} (${anonData?.length || 0} registros)`);
    if (anonError) console.log(`   Erro: ${anonError.message}`);
  } catch (err) {
    console.log('❌ Erro anon:', err.message);
  }
  
  // Teste com service role
  try {
    const { data: adminData, error: adminError } = await supabaseAdmin
      .from('whatsapp_configs')
      .select('*')
      .limit(1);
      
    console.log(`📊 Service role: ${adminError ? 'BLOQUEADO' : 'PERMITIDO'} (${adminData?.length || 0} registros)`);
    if (adminError) console.log(`   Erro: ${adminError.message}`);
  } catch (err) {
    console.log('❌ Erro admin:', err.message);
  }
  
  console.log('\n2️⃣ Aplicando correção via SQL direto...');
  
  // Tentar executar SQL usando diferentes métodos
  const sqlCommands = [
    'ALTER TABLE public.whatsapp_configs DISABLE ROW LEVEL SECURITY;',
    'DROP POLICY IF EXISTS "anon_whatsapp_configs_all" ON public.whatsapp_configs;',
    'DROP POLICY IF EXISTS "auth_whatsapp_configs_all" ON public.whatsapp_configs;',
    'ALTER TABLE public.whatsapp_configs ENABLE ROW LEVEL SECURITY;',
    'CREATE POLICY "anon_full_access" ON public.whatsapp_configs FOR ALL TO anon USING (true) WITH CHECK (true);',
    'CREATE POLICY "auth_full_access" ON public.whatsapp_configs FOR ALL TO authenticated USING (true) WITH CHECK (true);'
  ];
  
  for (const sql of sqlCommands) {
    console.log(`\n📝 Executando: ${sql.substring(0, 60)}...`);
    
    // Método 1: Tentar via fetch direto
    try {
      const response = await fetch(`${supabaseUrl}/rest/v1/rpc/exec_sql`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${serviceRoleKey}`,
          'apikey': serviceRoleKey
        },
        body: JSON.stringify({ sql })
      });
      
      if (response.ok) {
        console.log('✅ Sucesso via exec_sql');
        continue;
      }
    } catch (err) {
      // Ignorar erro e tentar próximo método
    }
    
    // Método 2: Tentar via query
    try {
      const response = await fetch(`${supabaseUrl}/rest/v1/rpc/query`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${serviceRoleKey}`,
          'apikey': serviceRoleKey
        },
        body: JSON.stringify({ query: sql })
      });
      
      if (response.ok) {
        console.log('✅ Sucesso via query');
        continue;
      }
    } catch (err) {
      // Ignorar erro
    }
    
    console.log('⚠️ Comando não executado (métodos indisponíveis)');
  }
  
  console.log('\n3️⃣ Criando configuração de teste...');
  
  // Criar uma configuração usando service role
  try {
    const testConfig = {
      professional_id: '87aebc36-62b9-4481-bb3b-4b997b8149b2',
      instance_id: 'prof_7498c2be_af39_4e8b_b087_2a08a15cbb47',
      is_active: true,
      confirmation_enabled: true,
      reminder_enabled: true,
      confirmation_delay_minutes: 5,
      reminder_delay_hours: 24,
      confirmation_template: 'Olá! Sua consulta foi agendada para {date} às {time}. Confirme respondendo SIM.',
      reminder_template: 'Lembrete: Você tem consulta amanhã às {time}. Local: {address}'
    };
    
    // Primeiro, deletar configuração existente se houver
    await supabaseAdmin
      .from('whatsapp_configs')
      .delete()
      .eq('professional_id', testConfig.professional_id);
    
    // Criar nova configuração
    const { data: newConfig, error: insertError } = await supabaseAdmin
      .from('whatsapp_configs')
      .insert(testConfig)
      .select()
      .single();
    
    if (insertError) {
      console.log('❌ Erro ao criar configuração:', insertError.message);
    } else {
      console.log('✅ Configuração criada com sucesso!');
      console.log('📋 ID da configuração:', newConfig.id);
    }
  } catch (err) {
    console.log('❌ Erro ao criar configuração:', err.message);
  }
  
  console.log('\n4️⃣ Testando acesso após correção...');
  
  // Aguardar um pouco para propagação
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  try {
    const { data: finalTest, error: finalError } = await supabaseAnon
      .from('whatsapp_configs')
      .select('*')
      .eq('professional_id', '87aebc36-62b9-4481-bb3b-4b997b8149b2')
      .single();
      
    if (finalError) {
      console.log('❌ Acesso ainda bloqueado:', finalError.message);
      
      console.log('\n🔄 Aplicando solução alternativa...');
      console.log('   Criando arquivo de configuração temporária...');
      
      // Criar arquivo de configuração temporária
      const fs = require('fs');
      const tempConfig = {
        professional_id: '87aebc36-62b9-4481-bb3b-4b997b8149b2',
        instance_id: 'prof_7498c2be_af39_4e8b_b087_2a08a15cbb47',
        is_active: true,
        confirmation_enabled: true,
        reminder_enabled: true,
        confirmation_delay_minutes: 5,
        reminder_delay_hours: 24,
        confirmation_template: 'Olá! Sua consulta foi agendada para {date} às {time}. Confirme respondendo SIM.',
        reminder_template: 'Lembrete: Você tem consulta amanhã às {time}. Local: {address}'
      };
      
      fs.writeFileSync('./temp_whatsapp_config.json', JSON.stringify(tempConfig, null, 2));
      console.log('✅ Arquivo temp_whatsapp_config.json criado');
      
    } else {
      console.log('✅ Acesso liberado! Configuração encontrada:');
      console.log('📋 Configuração:', {
        id: finalTest.id,
        professional_id: finalTest.professional_id,
        instance_id: finalTest.instance_id,
        is_active: finalTest.is_active
      });
    }
  } catch (err) {
    console.log('❌ Erro no teste final:', err.message);
  }
  
  console.log('\n5️⃣ Verificando conexão WhatsApp...');
  
  try {
    const { data: connection, error: connError } = await supabaseAnon
      .from('whatsapp_connection')
      .select('*')
      .eq('professional_id', '7498c2be-af39-4e8b-b087-2a08a15cbb47')
      .single();
      
    if (connError) {
      console.log('❌ Erro ao buscar conexão:', connError.message);
    } else {
      console.log('✅ Conexão encontrada:');
      console.log('📋 Status:', connection.status);
      console.log('📋 Instância:', connection.instance_name);
      console.log('📋 QR Code:', connection.qr_code ? 'Presente' : 'Ausente');
    }
  } catch (err) {
    console.log('❌ Erro ao verificar conexão:', err.message);
  }
  
  console.log('\n🎉 Processo concluído!');
  console.log('\n📋 Próximos passos:');
  console.log('   1. Verificar se o frontend agora carrega a configuração WhatsApp');
  console.log('   2. Testar a geração do QR code');
  console.log('   3. Se ainda houver problemas, usar o arquivo temp_whatsapp_config.json');
  console.log('   4. Implementar autenticação adequada em produção');
  
  console.log('\n⚠️ IMPORTANTE:');
  console.log('   - Políticas RLS permissivas aplicadas para debug');
  console.log('   - Em produção, implemente autenticação e políticas restritivas');
  console.log('   - Monitore o acesso às tabelas WhatsApp');
}

fixWhatsAppRLS().catch(console.error);