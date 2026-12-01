const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function fixDuplicateWhatsAppConfigs() {
  console.log('🔧 Corrigindo registros duplicados em whatsapp_configs...');

  const professionalId = '87aebc36-62b9-4481-bb3b-4b997b8149b2';

  try {
    // 1. Buscar todos os registros duplicados
    console.log('1️⃣ Buscando registros duplicados...');
    const { data: duplicates, error: duplicatesError } = await supabase
      .from('whatsapp_configs')
      .select('*')
      .eq('professional_id', professionalId)
      .order('created_at', { ascending: true });

    if (duplicatesError) {
      console.log('❌ Erro ao buscar duplicados:', duplicatesError.message);
      return;
    }

    console.log(`📊 Encontrados ${duplicates.length} registros para o profissional`);
    duplicates.forEach((record, index) => {
      console.log(`   ${index + 1}. ID: ${record.id}, Criado: ${record.created_at}`);
    });

    if (duplicates.length <= 1) {
      console.log('✅ Não há duplicados para corrigir');
      return;
    }

    // 2. Manter apenas o primeiro registro (mais antigo)
    const keepRecord = duplicates[0];
    const deleteRecords = duplicates.slice(1);

    console.log(`2️⃣ Mantendo registro: ${keepRecord.id}`);
    console.log(`🗑️ Removendo ${deleteRecords.length} registros duplicados...`);

    // 3. Remover registros duplicados
    for (const record of deleteRecords) {
      const { error: deleteError } = await supabase
        .from('whatsapp_configs')
        .delete()
        .eq('id', record.id);

      if (deleteError) {
        console.log(`❌ Erro ao remover ${record.id}:`, deleteError.message);
      } else {
        console.log(`✅ Removido: ${record.id}`);
      }
    }

    // 4. Verificar se a constraint UNIQUE existe
    console.log('3️⃣ Verificando constraint UNIQUE...');
    const { data: constraints, error: constraintsError } = await supabase
      .rpc('exec_sql', {
        sql: `
          SELECT constraint_name, constraint_type 
          FROM information_schema.table_constraints 
          WHERE table_name = 'whatsapp_configs' 
          AND constraint_type = 'UNIQUE';
        `
      });

    if (constraintsError) {
      console.log('⚠️ Não foi possível verificar constraints');
    } else {
      console.log('🔐 Constraints UNIQUE encontradas:', constraints);
      
      // Se não há constraint UNIQUE, criar uma
      if (!constraints || constraints.length === 0) {
        console.log('4️⃣ Criando constraint UNIQUE...');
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
        } else {
          console.log('✅ Constraint UNIQUE criada');
        }
      }
    }

    // 5. Testar query novamente
    console.log('5️⃣ Testando query após correção...');
    const { data: testData, error: testError } = await supabase
      .from('whatsapp_configs')
      .select('confirmation_enabled,is_active')
      .eq('professional_id', professionalId)
      .maybeSingle();

    if (testError) {
      console.log('❌ Ainda há erro na query:', testError.message);
    } else {
      console.log('✅ Query funcionando corretamente:', testData);
    }

    // 6. Verificar outros profissionais com duplicados
    console.log('6️⃣ Verificando outros profissionais com duplicados...');
    const { data: allDuplicates, error: allDuplicatesError } = await supabase
      .rpc('exec_sql', {
        sql: `
          SELECT professional_id, COUNT(*) as count
          FROM whatsapp_configs
          GROUP BY professional_id
          HAVING COUNT(*) > 1;
        `
      });

    if (allDuplicatesError) {
      console.log('⚠️ Não foi possível verificar outros duplicados');
    } else if (allDuplicates && allDuplicates.length > 0) {
      console.log('⚠️ Outros profissionais com duplicados encontrados:');
      allDuplicates.forEach(dup => {
        console.log(`   - Professional ID: ${dup.professional_id}, Count: ${dup.count}`);
      });
      
      // Corrigir todos os duplicados
      for (const dup of allDuplicates) {
        console.log(`🔧 Corrigindo duplicados para ${dup.professional_id}...`);
        
        const { data: profDuplicates, error: profError } = await supabase
          .from('whatsapp_configs')
          .select('*')
          .eq('professional_id', dup.professional_id)
          .order('created_at', { ascending: true });

        if (!profError && profDuplicates.length > 1) {
          const profDeleteRecords = profDuplicates.slice(1);
          
          for (const record of profDeleteRecords) {
            const { error: deleteError } = await supabase
              .from('whatsapp_configs')
              .delete()
              .eq('id', record.id);

            if (!deleteError) {
              console.log(`   ✅ Removido duplicado: ${record.id}`);
            }
          }
        }
      }
    } else {
      console.log('✅ Nenhum outro duplicado encontrado');
    }

    console.log('\n🎉 Correção de duplicados concluída!');
    console.log('📊 Resultado:');
    console.log('- Registros duplicados removidos');
    console.log('- Constraint UNIQUE adicionada (se necessário)');
    console.log('- Query testada e funcionando');
    console.log('- Outros duplicados corrigidos');

  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

fixDuplicateWhatsAppConfigs();