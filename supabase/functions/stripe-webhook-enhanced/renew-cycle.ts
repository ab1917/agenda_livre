// Função auxiliar para renovar o ciclo de cobrança em plan_limits
// Esta função é chamada quando um pagamento é bem-sucedido

import { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";

export interface RenewCycleParams {
  userId: string;
  planId: string;
  periodStart: Date;
  periodEnd: Date;
}

/**
 * Renova o ciclo de cobrança criando um novo registro em plan_limits
 * com as datas do novo período e resetando os contadores de uso
 */
export async function renewBillingCycle(
  supabase: SupabaseClient,
  params: RenewCycleParams
): Promise<boolean> {
  console.log('🔄 [RENEW] ========================================');
  console.log('🔄 [RENEW] Iniciando renovação de ciclo');
  console.log('🔄 [RENEW] User ID:', params.userId);
  console.log('🔄 [RENEW] Plan ID:', params.planId);
  console.log('🔄 [RENEW] Período:', params.periodStart.toISOString(), '→', params.periodEnd.toISOString());
  console.log('🔄 [RENEW] ========================================');

  // 1. Buscar limites do plano
  const { data: plan, error: planError } = await supabase
    .from('plans')
    .select('appointments_limit, whatsapp_messages_limit, services_limit, clients_limit')
    .eq('id', params.planId)
    .single();

  if (planError || !plan) {
    console.error('❌ [RENEW] Erro ao buscar limites do plano:', planError);
    throw new Error(`Plano não encontrado: ${planError?.message || 'Unknown error'}`);
  }

  console.log('✅ [RENEW] Limites do plano encontrados:', {
    appointments_limit: plan.appointments_limit,
    whatsapp_messages_limit: plan.whatsapp_messages_limit,
    services_limit: plan.services_limit,
    clients_limit: plan.clients_limit
  });

  // 2. Buscar contagens atuais de serviços e clientes (não resetam entre ciclos)
  const { data: professional } = await supabase
    .from('professionals')
    .select('id')
    .eq('user_id', params.userId)
    .single();

  if (!professional) {
    console.error('❌ [RENEW] Profissional não encontrado para user_id:', params.userId);
    throw new Error('Profissional não encontrado');
  }

  console.log('✅ [RENEW] Profissional encontrado:', professional.id);

  const { count: servicesCount } = await supabase
    .from('services')
    .select('*', { count: 'exact', head: true })
    .eq('professional_id', professional.id);

  const { count: clientsCount } = await supabase
    .from('clients')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', params.userId);

  console.log('✅ [RENEW] Contagens atuais:', {
    services: servicesCount || 0,
    clients: clientsCount || 0
  });

  // 3. Verificar idempotency: se já existe ciclo para este período E mesmo plano, não criar duplicata
  console.log('🔍 [RENEW] Verificando se ciclo já existe para este período e plano...');

  const { data: existingCycle, error: checkError } = await supabase
    .from('plan_limits')
    .select('id, current_period_start, current_period_end, plan_id')
    .eq('user_id', params.userId)
    .eq('current_period_start', params.periodStart.toISOString())
    .eq('plan_id', params.planId)
    .maybeSingle();

  if (checkError) {
    console.error('❌ [RENEW] Erro ao verificar ciclo existente:', checkError);
    throw new Error(`Erro ao verificar ciclo: ${checkError.message}`);
  }

  if (existingCycle) {
    console.log('ℹ️ [RENEW] Ciclo já existe para este período e plano (idempotency):', existingCycle.id);
    console.log('✅ [RENEW] Pulando criação (já processado)');
    return true;
  }

  // Se existe ciclo para o mesmo período mas plano diferente (upgrade/downgrade),
  // atualizar o registro existente com os novos limites
  const { data: existingOtherPlan } = await supabase
    .from('plan_limits')
    .select('id')
    .eq('user_id', params.userId)
    .eq('current_period_start', params.periodStart.toISOString())
    .maybeSingle();

  if (existingOtherPlan) {
    console.log('ℹ️ [RENEW] Ciclo existe para período mas plano diferente (upgrade/downgrade), atualizando limites...');
    const { error: updateErr } = await supabase
      .from('plan_limits')
      .update({
        plan_id: params.planId,
        appointments_limit: plan.appointments_limit,
        whatsapp_messages_limit: plan.whatsapp_messages_limit,
        services_limit: plan.services_limit,
        clients_limit: plan.clients_limit,
        current_period_end: params.periodEnd.toISOString(),
        updated_at: new Date().toISOString()
      })
      .eq('id', existingOtherPlan.id);

    if (updateErr) {
      console.error('❌ [RENEW] Erro ao atualizar ciclo existente:', updateErr);
      throw new Error(`Falha ao atualizar ciclo: ${updateErr.message}`);
    }
    console.log('✅ [RENEW] Ciclo atualizado com novos limites do plano');
    return true;
  }

  console.log('✅ [RENEW] Nenhum ciclo existente encontrado, criando novo...');

  // 4. Criar novo registro em plan_limits com contadores resetados
  const { data: newCycle, error: insertError } = await supabase
    .from('plan_limits')
    .insert({
      user_id: params.userId,
      plan_id: params.planId,
      current_period_start: params.periodStart.toISOString(),
      current_period_end: params.periodEnd.toISOString(),
      // Resetar contadores de uso do ciclo
      appointments_used: 0,
      whatsapp_messages_used: 0,
      // Manter contagens totais (não resetam)
      services_used: servicesCount || 0,
      clients_used: clientsCount || 0,
      // Limites do plano
      appointments_limit: plan.appointments_limit,
      whatsapp_messages_limit: plan.whatsapp_messages_limit,
      services_limit: plan.services_limit,
      clients_limit: plan.clients_limit,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    })
    .select('id')
    .single();

  if (insertError) {
    console.error('❌ [RENEW] Erro ao criar novo ciclo:', insertError);
    console.error('❌ [RENEW] Detalhes:', {
      userId: params.userId,
      planId: params.planId,
      periodStart: params.periodStart.toISOString(),
      periodEnd: params.periodEnd.toISOString(),
      error: insertError
    });
    // Lançar erro para que o webhook retorne 500 e o Stripe reenvie o evento
    throw new Error(`Falha ao criar ciclo de cobrança: ${insertError.message}`);
  }

  console.log('✅ [RENEW] Novo ciclo criado com sucesso!');
  console.log('✅ [RENEW] ID do ciclo:', newCycle.id);
  console.log('✅ [RENEW] Período:', params.periodStart.toISOString(), '→', params.periodEnd.toISOString());
  console.log('✅ [RENEW] Contadores resetados:', {
    appointments_used: 0,
    whatsapp_messages_used: 0,
    services_used: servicesCount || 0,
    clients_used: clientsCount || 0
  });
  console.log('✅ [RENEW] ========================================');

  return true;
}

/**
 * Atualiza o ciclo existente com novas datas
 * Usado quando o ciclo já existe mas precisa ser ajustado
 */
export async function updateExistingCycle(
  supabase: SupabaseClient,
  params: RenewCycleParams
): Promise<boolean> {
  console.log('🔄 [UPDATE] Atualizando ciclo existente:', {
    userId: params.userId,
    periodStart: params.periodStart.toISOString(),
    periodEnd: params.periodEnd.toISOString()
  });

  // Buscar o ciclo mais recente
  const { data: existingCycles } = await supabase
    .from('plan_limits')
    .select('id, current_period_end')
    .eq('user_id', params.userId)
    .order('created_at', { ascending: false })
    .limit(1);

  if (!existingCycles || existingCycles.length === 0) {
    console.log('ℹ️ [UPDATE] Nenhum ciclo existente encontrado, criando novo...');
    return await renewBillingCycle(supabase, params);
  }

  const currentCycle = existingCycles[0];
  const currentEnd = new Date(currentCycle.current_period_end);
  const newStart = params.periodStart;

  // Se o novo período começa depois do fim do período atual, criar novo ciclo
  if (newStart > currentEnd) {
    console.log('ℹ️ [UPDATE] Novo período após o atual, criando novo ciclo...');
    return await renewBillingCycle(supabase, params);
  }

  // Caso contrário, atualizar o ciclo existente
  const { error: updateError } = await supabase
    .from('plan_limits')
    .update({
      plan_id: params.planId,
      current_period_start: params.periodStart.toISOString(),
      current_period_end: params.periodEnd.toISOString(),
      updated_at: new Date().toISOString()
    })
    .eq('id', currentCycle.id);

  if (updateError) {
    console.error('❌ [UPDATE] Erro ao atualizar ciclo:', updateError);
    throw new Error(`Falha ao atualizar ciclo: ${updateError.message}`);
  }

  console.log('✅ [UPDATE] Ciclo atualizado com sucesso:', currentCycle.id);
  return true;
}
