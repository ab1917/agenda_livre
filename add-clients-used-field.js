import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function addClientsUsedField() {
  try {
    console.log('🔧 Atualizando campo clients_used em plan_limits...\n');

    // Buscar todos os plan_limits
    const { data: planLimits, error: fetchError } = await supabase
      .from('plan_limits')
      .select('*');

    if (fetchError) {
      console.error('❌ Erro ao buscar plan_limits:', fetchError);
      return;
    }

    console.log(`📋 Encontrados ${planLimits.length} registros de plan_limits\n`);

    let updated = 0;
    let errors = 0;

    for (const limit of planLimits) {
      // Contar clientes reais do usuário
      const { count, error: countError } = await supabase
        .from('clients')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', limit.user_id);

      if (countError) {
        console.error(`❌ Erro ao contar clientes para user ${limit.user_id}:`, countError);
        errors++;
        continue;
      }

      // Atualizar plan_limits com a contagem real
      const { error: updateError } = await supabase
        .from('plan_limits')
        .update({ 
          clients_used: count || 0,
          updated_at: new Date().toISOString()
        })
        .eq('id', limit.id);

      if (updateError) {
        console.error(`❌ Erro ao atualizar plan_limits ${limit.id}:`, updateError);
        errors++;
      } else {
        console.log(`✅ User ${limit.user_id}: ${count} clientes`);
        updated++;
      }
    }

    console.log(`\n${'═'.repeat(60)}`);
    console.log(`\n📊 RESUMO:`);
    console.log(`   ✅ Atualizados: ${updated}`);
    console.log(`   ❌ Erros: ${errors}`);
    console.log(`   📋 Total: ${planLimits.length}`);
    console.log(`\n${'═'.repeat(60)}`);

  } catch (error) {
    console.error('❌ Erro:', error);
  }
}

addClientsUsedField();
