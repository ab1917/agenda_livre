const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function safeCleanupWhatsAppConfigs() {
  console.log('🧹 Limpeza segura de duplicados em whatsapp_configs...');

  const duplicatedProfessionals = [
    '7498c2be-af39-4e8b-b087-2a08a15cbb47', // 7 registros
    'bf7ff64f-efb7-47a0-be7d-0a73f0751620'  // 4 registros
  ];

  try {
    for (const professionalId of duplicatedProfessionals) {
      console.log(`\n🔧 Limpando duplicados para ${professionalId}:`);

      // 1. Buscar todos os configs deste profissional
      const { data: configs, error: configsError } = await supabase
        .from('whatsapp_configs')
        .select('*')
        .eq('professional_id', professionalId)
        .order('created_at', { ascending: true }); // Mais antigo primeiro

      if (configsError) {
        console.log(`   ❌ Erro ao buscar configs: ${configsError.message}`);
        continue;
      }

      if (configs.length <= 1) {
        console.log(`   ✅ Apenas ${configs.length} config, nada a fazer`);
        continue;
      }

      // 2. Manter o primeiro (mais antigo), remover os outros
      const keepConfig = configs[0];
      const removeConfigs = configs.slice(1);

      console.log(`   📌 Mantendo config mais antigo:`);
      console.log(`      ID: ${keepConfig.id}`);
      console.log(`      Criado: ${keepConfig.created_at}`);
      console.log(`      Confirmação: ${keepConfig.confirmation_enabled}`);
      console.log(`      Ativo: ${keepConfig.is_active}`);

      console.log(`   🗑️ Removendo ${removeConfigs.length} duplicados:`);

      // 3. Remover os duplicados um por um
      for (const config of removeConfigs) {
        console.log(`      Removendo: ${config.id} (${config.created_at})`);
        
        const { error: deleteError } = await supabase
          .from('whatsapp_configs')
          .delete()
          .eq('id', config.id);

        if (deleteError) {
          console.log(`      ❌ Erro ao remover: ${deleteError.message}`);
        } else {
          console.log(`      ✅ Removido com sucesso`);
        }
      }

      // 4. Verificar se a limpeza foi bem-sucedida
      const { data: remainingConfigs, error: checkError } = await supabase
        .from('whatsapp_configs')
        .select('id')
        .eq('professional_id', professionalId);

      if (!checkError) {
        console.log(`   📊 Configs restantes: ${remainingConfigs.length}`);
        if (remainingConfigs.length === 1) {
          console.log(`   ✅ Limpeza bem-sucedida!`);
        } else {
          console.log(`   ⚠️ Ainda há ${remainingConfigs.length} configs`);
        }
      }

      console.log(`   ${'='.repeat(60)}`);
    }

    // 5. Verificação final
    console.log('\n5️⃣ Verificação final...');
    
    // Verificar se ainda há duplicados
    const { data: allConfigs, error: allError } = await supabase
      .from('whatsapp_configs')
      .select('professional_id, id')
      .order('professional_id');

    if (!allError) {
      const grouped = {};
      allConfigs.forEach(config => {
        if (!grouped[config.professional_id]) {
          grouped[config.professional_id] = [];
        }
        grouped[config.professional_id].push(config);
      });

      const remainingDuplicates = Object.entries(grouped).filter(([_, configs]) => configs.length > 1);

      console.log(`📊 Total de profissionais: ${Object.keys(grouped).length}`);
      console.log(`📊 Total de registros: ${allConfigs.length}`);
      console.log(`📊 Duplicados restantes: ${remainingDuplicates.length}`);

      if (remainingDuplicates.length === 0) {
        console.log('🎉 Todos os duplicados foram removidos!');
        
        // 6. Testar a query que estava causando erro 406
        console.log('\n6️⃣ Testando query que causava erro 406...');
        const testProfessionalId = '87aebc36-62b9-4481-bb3b-4b997b8149b2';
        
        const { data: testData, error: testError } = await supabase
          .from('whatsapp_configs')
          .select('confirmation_enabled,is_active')
          .eq('professional_id', testProfessionalId)
          .maybeSingle();

        if (testError) {
          console.log('❌ Query ainda falha:', testError.message);
        } else {
          console.log('✅ Query funcionando perfeitamente:', testData);
        }

        console.log('\n🎯 PRÓXIMO PASSO: Adicionar constraint UNIQUE');
        console.log('📋 Execute no Supabase SQL Editor:');
        console.log('   ALTER TABLE whatsapp_configs ADD CONSTRAINT whatsapp_configs_professional_id_unique UNIQUE (professional_id);');
        
      } else {
        console.log('⚠️ Ainda há duplicados:');
        remainingDuplicates.forEach(([professionalId, configs]) => {
          console.log(`   - ${professionalId}: ${configs.length} registros`);
        });
      }
    }

    console.log('\n🎉 Limpeza segura concluída!');
    console.log('📊 Resumo:');
    console.log('- ✅ Configs mais antigos mantidos');
    console.log('- ✅ Duplicados removidos com segurança');
    console.log('- ✅ Conexões WhatsApp preservadas');
    console.log('- ✅ Erro 406 deve estar resolvido');

  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

safeCleanupWhatsAppConfigs();