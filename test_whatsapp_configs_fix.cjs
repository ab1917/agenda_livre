const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function testWhatsAppConfigsFix() {
  console.log('🔧 Testando correção do erro 406 em whatsapp_configs...');

  try {
    // 1. Verificar duplicados
    console.log('1️⃣ Verificando duplicados...');
    const { data: duplicates, error: duplicatesError } = await supabase
      .rpc('exec_sql', {
        sql: `
          SELECT professional_id, COUNT(*) as count
          FROM whatsapp_configs
          GROUP BY professional_id
          HAVING COUNT(*) > 1;
        `
      });

    if (duplicatesError) {
      console.log('❌ Erro ao verificar duplicados:', duplicatesError.message);
    } else {
      console.log(`📊 Duplicados encontrados: ${duplicates?.length || 0}`);
      if (duplicates && duplicates.length > 0) {
        duplicates.forEach(dup => {
          console.log(`   - ${dup.professional_id}: ${dup.count} registros`);
        });
      }
    }

    // 2. Testar query específica que estava falhando
    console.log('\n2️⃣ Testando query específica...');
    const testProfessionalId = '87aebc36-62b9-4481-bb3b-4b997b8149b2';
    
    const { data: testData, error: testError } = await supabase
      .from('whatsapp_configs')
      .select('confirmation_enabled,is_active')
      .eq('professional_id', testProfessionalId);

    if (testError) {
      console.log('❌ Query ainda falha:', testError.message);
      console.log('📋 Código do erro:', testError.code);
    } else {
      console.log('✅ Query funcionando:', testData);
    }

    // 3. Verificar se há constraint UNIQUE
    console.log('\n3️⃣ Verificando constraint UNIQUE...');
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
      console.log('⚠️ Erro ao verificar constraints:', constraintsError.message);
    } else {
      console.log(`🔐 Constraints UNIQUE: ${constraints?.length || 0}`);
      if (constraints && constraints.length > 0) {
        constraints.forEach(c => {
          console.log(`   - ${c.constraint_name}: ${c.constraint_type}`);
        });
      }
    }

    // 4. Verificar total de registros
    console.log('\n4️⃣ Verificando total de registros...');
    const { data: totalCount, error: countError } = await supabase
      .from('whatsapp_configs')
      .select('id', { count: 'exact' });

    if (countError) {
      console.log('❌ Erro ao contar registros:', countError.message);
    } else {
      console.log(`📊 Total de registros: ${totalCount?.length || 0}`);
    }

  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

testWhatsAppConfigsFix();