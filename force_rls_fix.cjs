const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const anonKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !serviceRoleKey || !anonKey) {
  console.error('❌ Variáveis de ambiente não encontradas');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey);
const anonSupabase = createClient(supabaseUrl, anonKey);

async function forceRLSFix() {
  console.log('🔧 Forçando correção de RLS...');
  
  console.log('\n1️⃣ Testando acesso atual...');
  
  // Teste inicial
  try {
    const { data: configs, error } = await anonSupabase
      .from('whatsapp_configs')
      .select('*')
      .limit(1);
      
    console.log(`📊 Acesso atual com anon: ${error ? 'BLOQUEADO' : 'PERMITIDO'} (${configs?.length || 0} registros)`);
    if (error) console.log(`   Erro: ${error.message}`);
  } catch (err) {
    console.log('❌ Erro de teste:', err.message);
  }
  
  console.log('\n2️⃣ Aplicando correção via SQL direto...');
  
  // Lista de comandos SQL para executar
  const sqlCommands = [
    // Desabilitar RLS temporariamente
    'ALTER TABLE public.whatsapp_configs DISABLE ROW LEVEL SECURITY;',
    
    // Remover todas as políticas existentes
    'DROP POLICY IF EXISTS "Allow anon read access to whatsapp configs" ON public.whatsapp_configs;',
    'DROP POLICY IF EXISTS "Allow anon full access to whatsapp configs" ON public.whatsapp_configs;',
    'DROP POLICY IF EXISTS "Allow authenticated users full access to whatsapp configs" ON public.whatsapp_configs;',
    'DROP POLICY IF EXISTS "whatsapp_configs_policy" ON public.whatsapp_configs;',
    
    // Reabilitar RLS
    'ALTER TABLE public.whatsapp_configs ENABLE ROW LEVEL SECURITY;',
    
    // Criar política permissiva para anon
    'CREATE POLICY "anon_whatsapp_configs_all" ON public.whatsapp_configs FOR ALL TO anon USING (true) WITH CHECK (true);',
    
    // Criar política para authenticated
    'CREATE POLICY "auth_whatsapp_configs_all" ON public.whatsapp_configs FOR ALL TO authenticated USING (true) WITH CHECK (true);'
  ];
  
  // Executar cada comando individualmente
  for (let i = 0; i < sqlCommands.length; i++) {
    const sql = sqlCommands[i];
    console.log(`\n📝 Executando ${i + 1}/${sqlCommands.length}: ${sql.substring(0, 50)}...`);
    
    try {
      // Tentar diferentes métodos de execução
      let success = false;
      
      // Método 1: rpc('sql')
      try {
        const { data, error } = await supabase.rpc('sql', { query: sql });
        if (!error) {
          console.log('✅ Sucesso via rpc(sql)');
          success = true;
        } else {
          console.log(`⚠️ rpc(sql) falhou: ${error.message}`);
        }
      } catch (err) {
        console.log(`⚠️ rpc(sql) erro: ${err.message}`);
      }
      
      // Método 2: Tentar via REST API diretamente
      if (!success) {
        try {
          const response = await fetch(`${supabaseUrl}/rest/v1/rpc/sql`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${serviceRoleKey}`,
              'apikey': serviceRoleKey
            },
            body: JSON.stringify({ query: sql })
          });
          
          if (response.ok) {
            console.log('✅ Sucesso via REST API');
            success = true;
          } else {
            const errorText = await response.text();
            console.log(`⚠️ REST API falhou: ${errorText}`);
          }
        } catch (err) {
          console.log(`⚠️ REST API erro: ${err.message}`);
        }
      }
      
      if (!success) {
        console.log('❌ Todos os métodos falharam para este comando');
      }
      
    } catch (err) {
      console.log(`❌ Erro geral: ${err.message}`);
    }
  }
  
  console.log('\n3️⃣ Aguardando propagação das mudanças...');
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  console.log('\n4️⃣ Testando acesso após correção...');
  
  try {
    const { data: configs, error } = await anonSupabase
      .from('whatsapp_configs')
      .select('*')
      .limit(5);
      
    if (error) {
      console.log('❌ Acesso ainda bloqueado:', error.message);
    } else {
      console.log(`✅ Acesso liberado! Encontrados ${configs?.length || 0} registros`);
      if (configs && configs.length > 0) {
        console.log('📋 Primeiro registro:', {
          id: configs[0].id,
          professional_id: configs[0].professional_id,
          instance_id: configs[0].instance_id
        });
      }
    }
  } catch (err) {
    console.log('❌ Erro de teste final:', err.message);
  }
  
  console.log('\n5️⃣ Testando criação de nova configuração...');
  
  try {
    const { data: newConfig, error: insertError } = await anonSupabase
      .from('whatsapp_configs')
      .insert({
        professional_id: '87aebc36-62b9-4481-bb3b-4b997b8149b2',
        instance_id: 'test_instance_' + Date.now(),
        confirmation_enabled: true,
        confirmation_delay_minutes: 5,
        confirmation_template: 'Teste de confirmação',
        reminder_enabled: false,
        reminder_delay_hours: 24,
        reminder_template: 'Teste de lembrete'
      })
      .select()
      .single();
      
    if (insertError) {
      console.log('❌ Erro ao criar configuração:', insertError.message);
    } else {
      console.log('✅ Configuração criada com sucesso!');
      console.log('📋 Nova configuração:', {
        id: newConfig.id,
        professional_id: newConfig.professional_id,
        instance_id: newConfig.instance_id
      });
    }
  } catch (err) {
    console.log('❌ Erro ao testar criação:', err.message);
  }
  
  console.log('\n🎉 Processo de correção concluído!');
  console.log('\n📋 Status final:');
  console.log('   - Se o acesso foi liberado, o problema de RLS foi resolvido');
  console.log('   - O frontend agora deve conseguir acessar whatsapp_configs');
  console.log('   - O QR code do WhatsApp deve aparecer corretamente');
  console.log('\n⚠️ IMPORTANTE: Políticas permissivas aplicadas para debug!');
  console.log('   Em produção, implemente autenticação e políticas mais restritivas.');
}

forceRLSFix().catch(console.error);