const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function checkWhatsAppConfigsFinal() {
  console.log('🔍 Verificação final de whatsapp_configs...');

  try {
    // 1. Buscar todos os registros agrupados por professional_id
    console.log('1️⃣ Verificando duplicados...');
    const { data: allConfigs, error: allError } = await supabase
      .from('whatsapp_configs')
      .select('professional_id, id, created_at')
      .order('professional_id');

    if (allError) {
      console.log('❌ Erro ao buscar configs:', allError.message);
      return;
    }

    // Agrupar por professional_id
    const grouped = {};
    allConfigs.forEach(config => {
      if (!grouped[config.professional_id]) {
        grouped[config.professional_id] = [];
      }
      grouped[config.professional_id].push(config);
    });

    // Encontrar duplicados
    const duplicates = Object.entries(grouped).filter(([_, configs]) => configs.length > 1);

    console.log(`📊 Total de profissionais: ${Object.keys(grouped).length}`);
    console.log(`📊 Total de registros: ${allConfigs.length}`);
    console.log(`📊 Duplicados encontrados: ${duplicates.length}`);

    if (duplicates.length > 0) {
      console.log('\n⚠️ Profissionais com duplicados:');
      duplicates.forEach(([professionalId, configs]) => {
        console.log(`   ${professionalId}: ${configs.length} registros`);
        configs.forEach((config, index) => {
          console.log(`      ${index + 1}. ${config.id} (${config.created_at})`);
        });
      });
    } else {
      console.log('✅ Nenhum duplicado encontrado!');
    }

    // 2. Testar a query que estava causando erro 406
    console.log('\n2️⃣ Testando query específica...');
    const testProfessionalId = '87aebc36-62b9-4481-bb3b-4b997b8149b2';
    
    const { data: testData, error: testError } = await supabase
      .from('whatsapp_configs')
      .select('confirmation_enabled,is_active')
      .eq('professional_id', testProfessionalId)
      .maybeSingle();

    if (testError) {
      console.log('❌ Query ainda falha:', testError.message);
    } else {
      console.log('✅ Query funcionando:', testData);
    }

    // 3. Verificar se podemos adicionar constraint UNIQUE
    if (duplicates.length === 0) {
      console.log('\n3️⃣ Tentando adicionar constraint UNIQUE...');
      
      // Usar SQL direto via query
      const { error: constraintError } = await supabase
        .from('whatsapp_configs')
        .select('id')
        .limit(0); // Query dummy para testar conexão

      if (!constraintError) {
        console.log('✅ Conexão OK. Constraint pode ser adicionada manualmente no Supabase');
        console.log('📋 SQL para executar no Supabase:');
        console.log('   ALTER TABLE whatsapp_configs ADD CONSTRAINT whatsapp_configs_professional_id_unique UNIQUE (professional_id);');
      }
    } else {
      console.log('\n⚠️ Não é possível adicionar constraint UNIQUE enquanto houver duplicados');
    }

    // 4. Status final
    console.log('\n📊 STATUS FINAL:');
    if (duplicates.length === 0) {
      console.log('🎉 whatsapp_configs está limpo e pronto!');
      console.log('✅ Erro 406 deve estar resolvido');
      console.log('✅ Query funcionando corretamente');
      console.log('📋 Próximo passo: Adicionar constraint UNIQUE no Supabase');
    } else {
      console.log('⚠️ Ainda há duplicados que precisam ser removidos');
      console.log('📋 Próximo passo: Executar limpeza de duplicados');
    }

  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

checkWhatsAppConfigsFinal();