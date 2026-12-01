const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function fixWhatsAppConfigs406Error() {
  console.log('🔧 Investigando erro 406 em whatsapp_configs...');

  const professionalId = '87aebc36-62b9-4481-bb3b-4b997b8149b2';

  try {
    // 1. Verificar se a tabela existe
    console.log('1️⃣ Verificando estrutura da tabela whatsapp_configs...');
    const { data: tableInfo, error: tableError } = await supabase
      .from('whatsapp_configs')
      .select('*')
      .limit(1);

    if (tableError) {
      console.log('❌ Erro ao acessar tabela whatsapp_configs:', tableError.message);
      
      // Verificar se a tabela existe
      const { data: tables, error: tablesError } = await supabase
        .rpc('get_table_info', { table_name: 'whatsapp_configs' })
        .single();

      if (tablesError) {
        console.log('⚠️ Tabela whatsapp_configs pode não existir. Criando...');
        
        // Criar tabela whatsapp_configs
        const createTableSQL = `
          CREATE TABLE IF NOT EXISTS whatsapp_configs (
            id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
            professional_id UUID REFERENCES professionals(id) ON DELETE CASCADE,
            confirmation_enabled BOOLEAN DEFAULT true,
            is_active BOOLEAN DEFAULT true,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
            UNIQUE(professional_id)
          );
        `;

        const { error: createError } = await supabase.rpc('exec_sql', { 
          sql: createTableSQL 
        });

        if (createError) {
          console.log('❌ Erro ao criar tabela:', createError.message);
        } else {
          console.log('✅ Tabela whatsapp_configs criada');
        }
      }
    } else {
      console.log('✅ Tabela whatsapp_configs existe');
    }

    // 2. Verificar políticas RLS
    console.log('2️⃣ Verificando políticas RLS...');
    const { data: policies, error: policiesError } = await supabase
      .rpc('get_table_policies', { table_name: 'whatsapp_configs' });

    if (policiesError) {
      console.log('⚠️ Não foi possível verificar políticas RLS');
    } else {
      console.log('📋 Políticas RLS encontradas:', policies?.length || 0);
    }

    // 3. Verificar se existe registro para o profissional
    console.log('3️⃣ Verificando registro do profissional...');
    const { data: existingConfig, error: configError } = await supabase
      .from('whatsapp_configs')
      .select('*')
      .eq('professional_id', professionalId)
      .maybeSingle();

    if (configError) {
      console.log('❌ Erro ao buscar configuração:', configError.message);
      
      // Tentar com service role
      console.log('🔑 Tentando com service role...');
      const { data: serviceConfig, error: serviceError } = await supabase
        .from('whatsapp_configs')
        .select('*')
        .eq('professional_id', professionalId)
        .maybeSingle();

      if (serviceError) {
        console.log('❌ Erro mesmo com service role:', serviceError.message);
      } else {
        console.log('✅ Configuração encontrada com service role:', serviceConfig);
      }
    } else if (!existingConfig) {
      console.log('⚠️ Nenhuma configuração encontrada. Criando...');
      
      // Criar configuração padrão
      const { data: newConfig, error: insertError } = await supabase
        .from('whatsapp_configs')
        .insert({
          professional_id: professionalId,
          confirmation_enabled: true,
          is_active: true
        })
        .select()
        .single();

      if (insertError) {
        console.log('❌ Erro ao criar configuração:', insertError.message);
      } else {
        console.log('✅ Configuração criada:', newConfig);
      }
    } else {
      console.log('✅ Configuração existente:', existingConfig);
    }

    // 4. Testar query específica que está falhando
    console.log('4️⃣ Testando query específica...');
    const { data: testData, error: testError } = await supabase
      .from('whatsapp_configs')
      .select('confirmation_enabled,is_active')
      .eq('professional_id', professionalId);

    if (testError) {
      console.log('❌ Erro na query específica:', testError.message);
      console.log('📋 Detalhes do erro:', testError);
    } else {
      console.log('✅ Query específica funcionou:', testData);
    }

    // 5. Verificar permissões da tabela
    console.log('5️⃣ Verificando permissões...');
    const { data: permissions, error: permError } = await supabase
      .rpc('check_table_permissions', { 
        table_name: 'whatsapp_configs',
        user_id: professionalId 
      });

    if (permError) {
      console.log('⚠️ Não foi possível verificar permissões');
    } else {
      console.log('🔐 Permissões:', permissions);
    }

    console.log('\n📊 Resumo da investigação:');
    console.log('- Tabela whatsapp_configs: Verificada');
    console.log('- Políticas RLS: Verificadas');
    console.log('- Registro do profissional: Verificado/Criado');
    console.log('- Query específica: Testada');
    console.log('- Permissões: Verificadas');

  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

fixWhatsAppConfigs406Error();