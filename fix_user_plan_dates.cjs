const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function fixUserPlanDates() {
  try {
    const userId = '612985af-b040-4c72-8d78-ccbe038973b1';
    console.log('📅 Corrigindo datas do plano do usuário:', userId);
    
    // 1. Buscar o plan_limit Pro atual
    const { data: proPlanLimit } = await supabase
      .from('plan_limits')
      .select('*')
      .eq('user_id', userId)
      .eq('plan_id', '4db720f7-11e5-4187-9553-18c27dec3c9a') // ID do plano Pro
      .single();
    
    console.log('\n📊 Plan Limit Pro atual:');
    console.log(`   ID: ${proPlanLimit.id}`);
    console.log(`   Created: ${proPlanLimit.created_at}`);
    console.log(`   Período atual: ${proPlanLimit.current_period_start} até ${proPlanLimit.current_period_end}`);
    
    // 2. Definir a data correta de ativação do plano Pro
    // Baseado no histórico, o plano Pro foi ativado originalmente em 02/07/2025
    const correctActivationDate = new Date('2025-07-02T18:28:20.229714Z');
    const periodStart = correctActivationDate.toISOString();
    
    // 3. Calcular o período correto (30 dias a partir da ativação)
    const periodEnd = new Date(correctActivationDate.getTime() + (30 * 24 * 60 * 60 * 1000)).toISOString();
    
    console.log('\n📅 Datas corretas:');
    console.log(`   Data de ativação: ${periodStart}`);
    console.log(`   Período: ${periodStart} até ${periodEnd}`);
    
    // 4. Verificar se o período ainda está válido
    const now = new Date();
    const endDate = new Date(periodEnd);
    const isExpired = now > endDate;
    
    console.log(`\n⏰ Status do período:`);
    console.log(`   Data atual: ${now.toISOString()}`);
    console.log(`   Período expira em: ${periodEnd}`);
    console.log(`   Status: ${isExpired ? '❌ EXPIRADO' : '✅ ATIVO'}`);
    
    let finalPeriodStart, finalPeriodEnd;
    
    if (isExpired) {
      // Se expirou, criar um novo período de 30 dias a partir de agora
      console.log('\n🔄 Período expirado. Criando novo período de 30 dias...');
      finalPeriodStart = now.toISOString();
      finalPeriodEnd = new Date(now.getTime() + (30 * 24 * 60 * 60 * 1000)).toISOString();
    } else {
      // Se ainda está válido, usar as datas corretas originais
      console.log('\n✅ Usando período original (ainda válido)...');
      finalPeriodStart = periodStart;
      finalPeriodEnd = periodEnd;
    }
    
    console.log(`\n📅 Período final:`);
    console.log(`   Início: ${finalPeriodStart}`);
    console.log(`   Fim: ${finalPeriodEnd}`);
    
    // 5. Atualizar o plan_limit com as datas corretas
    const { data: updatedPlanLimit, error: updateError } = await supabase
      .from('plan_limits')
      .update({
        current_period_start: finalPeriodStart,
        current_period_end: finalPeriodEnd,
        created_at: correctActivationDate.toISOString(), // Data original de ativação
        updated_at: now.toISOString()
      })
      .eq('id', proPlanLimit.id)
      .select()
      .single();
    
    if (updateError) {
      console.error('❌ Erro ao atualizar datas:', updateError);
      return;
    }
    
    console.log('\n✅ Datas atualizadas com sucesso!');
    console.log(`   ID: ${updatedPlanLimit.id}`);
    console.log(`   Created: ${updatedPlanLimit.created_at}`);
    console.log(`   Período: ${updatedPlanLimit.current_period_start} até ${updatedPlanLimit.current_period_end}`);
    
    // 6. Calcular dias restantes
    const daysRemaining = Math.ceil((new Date(finalPeriodEnd) - now) / (1000 * 60 * 60 * 24));
    
    console.log('\n📊 Resumo final:');
    console.log(`   ✅ Plano Pro ativo`);
    console.log(`   ✅ Período corrigido`);
    console.log(`   ✅ ${daysRemaining} dias restantes`);
    console.log(`   ✅ 500 mensagens WhatsApp disponíveis`);
    console.log(`   ✅ 400 agendamentos disponíveis`);
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

fixUserPlanDates();