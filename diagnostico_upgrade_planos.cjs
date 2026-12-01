const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function diagnosticarUpgradePlanos() {
  try {
    // [1] Configuração inicial
    await verifyStripeEnvVars();

    // [2] Consulta eventos
    const { data: eventos, error } = await client
      .from('webhook_events')
      .select('*')
      .or('event_type.eq.customer.subscription.updated,event_type.eq.checkout.session.completed')
      .order('created_at', { ascending: false })
      .limit(5)
      .neq('event_data', null);

    if (!eventos || error) {
      console.error('❌ Erro ao buscar eventos:', error?.message);
      return;
    }

    // [3] Teste RPC preliminar
    try {
      console.log('\n=== TESTE RPC ===');
      const { data: rpcResult, error: rpcError } = await client
        .rpc('create_plan_limits_for_user', { user_id: 'usuario_teste' });

      if (rpcError) throw rpcError;
      console.log('✅ RPC bem-sucedido:', rpcResult);
    } catch (rpcError) {
      console.error('❌ Erro crítico no RPC:', rpcError.message);
      return;
    }

    // [4] Processamento de eventos
    console.log('\n🔍 Processando', eventos.length, 'eventos:');
    for (const evento of eventos) {
      try {
        console.log('\n🔎 Evento ID:', evento.event_id.slice(0,8));
        const subData = evento.event_data?.object;

        // Validação básica
        if (!subData?.id) {
          console.log('⚠️ Dados inválidos - pulando');
          continue;
        }

        // Declaração única de priceId
        const priceId = subData.items?.data[0]?.price?.id;

        // Validação básica
        if (!subData?.id) {
          console.log('⚠️ Evento inválido - sem ID de assinatura');
          continue;
        }

        if (!subData?.id) {
          console.log('⚠️ Evento sem dados de assinatura válidos');
          continue;
        }

  try {
    // Teste RPC único
    console.log('\n=== TESTE RPC ===');
    const { data: rpcResult, error: rpcError } = await client
      .rpc('create_plan_limits_for_user', { user_id: 'usuario_teste' });

    if (rpcError) throw rpcError;
    console.log('✅ RPC bem-sucedido:', rpcResult);
  } catch (rpcError) {
    console.error('❌ Erro no teste RPC:', rpcError.message);
    return;
  }

  // Processar eventos
  for (const evento of eventos) {
    try {
      console.log('\n🔎 Processando evento ID:', evento.event_id);
      const subData = evento.event_data?.object;

        if (!subData?.id) {
          console.log('⚠️ Evento sem dados válidos');
          continue;
        }

      if (!subData?.id) {
        console.log('⚠️ Evento sem dados de assinatura válidos');
        continue;
      }

      // Extrair informações da assinatura
      const novoPriceId = subData.items?.data[0]?.price?.id;
      const planoAtual = await client
        .from('subscriptions')
        .select('plan_code')
        .eq('stripe_id', subData.id)
        .single();
       // Processamento do evento
       console.log('\n🔎 Processando evento:', evento.event_id);
        const sub = evento.event_data?.object;
         if (!sub?.id) {
           console.log('⚠️ Evento sem dados de assinatura válidos');
           continue;
         }
    const planoPriceId = subData.items?.data[0]?.price?.id;
    
    console.log('\n🔍 Detalhes da assinatura:');
    console.log(`- Price ID: ${planoPriceId}`);
    console.log(`- Status: ${subData?.status}`);
    console.log(`- Plano atual: ${subData?.metadata?.plano || 'Não definido'}`);

    // 4. Verificar mapeamento price_id -> plan_code
    const planos = {
      [process.env.STRIPE_START_PRICE_ID]: 'START',
      [process.env.STRIPE_PRO_PRICE_ID]: 'PRO',
      [process.env.STRIPE_SUPER_PLUS_PRICE_ID]: 'SUPER_PLUS'
    };

    console.log('\n🔀 Mapeamento PriceID -> Plano:');
    Object.entries(planos).forEach(([id, plano]) => {
      console.log(`- ${id}: ${plano}${id === priceId ? ' (DETECTADO)' : ''}`);
    });

    // 5. Verificar atualização no banco
    const { data: subDB, error: dbError } = await supabase
      .from('subscriptions')
      .select('plan_id, plans(code)')
      .eq('stripe_subscription_id', subscription.id)
      .single();

    console.log('\n📦 Status no banco de dados:');
    if (subDB) {
      console.log(`- Plano registrado: ${subDB.plans?.code}`);
      console.log(`- Última atualização: ${subDB.updated_at}`);
    } else {
      console.log('❌ Assinatura não encontrada na base de dados');
    }

    // 6. Verificar histórico de atualizações
              console.log('📦 Dados completos do evento:', JSON.stringify(evento.event_data, null, 2));
      } catch (error) {
        console.error('❌ Erro no evento:', error.message);
      }
    }
  }
}
  } catch (mainError) {
    console.error('❌ Erro global:', mainError.message);
  } finally {
    console.log('\n=== RESUMO ===');
    console.log(`Eventos processados: ${eventos?.length || 0}`);
    console.log(`Finalizado em: ${new Date().toLocaleString()}`);
    console.log('✅ Diagnóstico concluído');
  }
}

// Iniciar diagnóstico
diagnosticarUpgradePlanos();
    console.log('\n🕰️ Últimas 5 atualizações de assinatura:');
    if (eventos && eventos.length > 0) {
      eventos.forEach((evento, index) => {
        console.log(`\nEvento ${index + 1}:`);
        console.log(`- Tipo: ${evento.event_type}`);
        console.log(`- ID: ${evento.event_id}`);
        console.log(`- Data: ${evento.created_at}`);
      });
    } else {
      console.log('Nenhum evento relevante encontrado nas últimas 24h');
    }

    // 7. Testar função de limites
    if (subDB) {
      console.log('\n🧪 Testando função create_plan_limits_for_user...');
      const { data, error: rpcError } = await supabase.rpc('create_plan_limits_for_user', {
        p_user_id: subDB.user_id,
        p_plan_id: subDB.plan_id
      });

      if (rpcError) {
        console.error('❌ Erro na função RPC:', rpcError.message);
      } else {
        console.log('✅ Função executada com sucesso:', data);
      }
    }

    try {
      // Teste da função RPC create_plan_limits_for_user
      const { data: rpcData, error: rpcError } = await client
        .rpc('create_plan_limits_for_user', { user_id: 'usuario_teste' })
    
      console.log('\n=== Teste RPC ===')
      if (rpcError) {
        console.error('Erro na função RPC:', rpcError)
      } else {
        console.log('RPC executado com sucesso:', rpcData)
      }
    } catch (error) {
      console.error('Erro no diagnóstico:', error);
    }
}

diagnosticarUpgradePlanos();