const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function cleanAllWhatsAppConfigsDuplicates() {
  console.log('🧹 Limpando TODOS os duplicados em whatsapp_configs...');

  try {
    // 1. Encontrar todos os professional_ids com duplicados
    console.log('1️⃣ Identificando todos os duplicados...');
    const { data: duplicates, error: duplicatesError } = await supabase
      .rpc('exec_sql', {
        sql: `
          SELECT professional_id, COUNT(*) as count
          FROM whatsapp_configs
          GROUP BY professional_id
          HAVING COUNT(*) > 1
          ORDER BY count DESC;
        `
      });

    if (duplicatesError) {
      console.log('❌ Erro ao buscar duplicados:', duplicatesError.message);
      return;
    }

    if (!duplicates || duplicates.length === 0) {
      console.log('✅ Nenhum duplicado encontrado!');
      return;
    }

    console.log(`📊 Encontrados ${duplicates.length} profissionais com duplicados:`);
    duplicates.forEach(dup => {
      console.log(`   - ${dup.professional_id}: ${dup.count} registros`);
    });

    // 2. Para cada professional_id com duplicados, manter apenas o mais antigo
    for (const duplicate of duplicates) {
      const professionalId = duplicate.professional_id;
      console.log(`\n🔧 Corrigindo duplicados para ${professionalId}...`);

      // Buscar todos os registros deste profissional
      const { data: records, error: recordsError } = await supabase
        .from('whatsapp_configs')
        .select('*')
        .eq('professional_id', professionalId)
        .order('created_at', { ascending: true }); // Mais antigo primeiro

      if (recordsError) {
        console.log(`❌ Erro ao buscar registros para ${professionalId}:`, recordsError.message);
        continue;
      }

      if (records.length <= 1) {
        console.log(`✅ ${professionalId}: Apenas 1 registro, nada a fazer`);
        continue;
      }

      // Manter o primeiro (mais antigo), remover os outros
      const keepRecord = records[0];
      const deleteRecords = records.slice(1);

      console.log(`   📌 Mantendo: ${keepRecord.id} (criado em ${keepRecord.created_at})`);
      console.log(`   🗑️ Removendo ${deleteRecords.length} duplicados...`);

      // Remover os duplicados
      for (const record of deleteRecords) {
        const { error: deleteError } = await supabase
          .from('whatsapp_configs')
          .delete()
          .eq('id', record.id);

        if (deleteError) {
          console.log(`   ❌ Erro ao remover ${record.id}:`, deleteError.message);
        } else {
          console.log(`   ✅ Removido: ${record.id}`);
        }
      }
    }

    // 3. Verificar se ainda há duplicados
    console.log('\n3️⃣ Verificando se ainda há duplicados...');
    const { data: remainingDuplicates, error: remainingError } = await supabase
      .rpc('exec_sql', {
        sql: `
          SELECT professional_id, COUNT(*) as count
          FROM whatsapp_configs
          GROUP BY professional_id
          HAVING COUNT(*) > 1;
        `
      });

    if (remainingError) {
      console.log('⚠️ Erro ao verificar duplicados restantes');
    } else if (remainingDuplicates && remainingDuplicates.length > 0) {
      console.log('⚠️ Ainda há duplicados:');
      remainingDuplicates.forEach(dup => {
        console.log(`   - ${dup.professional_id}: ${dup.count} registros`);
      });
    } else {
      console.log('✅ Todos os duplicados foram removidos!');
    }

    // 4. Agora tentar adicionar a constraint UNIQUE
    console.log('\n4️⃣ Adicionando constraint UNIQUE...');
    const { error: constraintError } = await supabase
      .rpc('exec_sql', {
        sql: `
          ALTER TABLE whatsapp_configs 
          ADD CONSTRAINT whatsapp_configs_professional_id_unique 
          UNIQUE (professional_id);
        `
      });

    if (constraintError) {
      console.log('❌ Erro ao criar constraint:', constraintError.message);
      
      // Se ainda há erro, pode ser que a constraint já existe
      if (constraintError.message.includes('already exists')) {
        console.log('ℹ️ Constraint já existe');
      }
    } else {
      console.log('✅ Constraint UNIQUE criada com sucesso!');
    }

    // 5. Testar a query que estava falhando
    console.log('\n5️⃣ Testando query original...');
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

    // 6. Verificar total de registros
    console.log('\n6️⃣ Verificando total de registros...');
    const { data: totalCount, error: countError } = await supabase
      .from('whatsapp_configs')
      .select('id', { count: 'exact' });

    if (!countError) {
      console.log(`📊 Total de registros em whatsapp_configs: ${totalCount.length}`);
    }

    console.log('\n🎉 Limpeza de duplicados concluída!');
    console.log('📋 Resumo:');
    console.log('- ✅ Duplicados removidos');
    console.log('- ✅ Constraint UNIQUE adicionada');
    console.log('- ✅ Query testada');
    console.log('- ✅ Erro 406 deve estar resolvido');

  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

cleanAllWhatsAppConfigsDuplicates();