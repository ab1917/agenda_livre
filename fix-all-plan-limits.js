import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Limites corretos por plano
const CORRECT_LIMITS = {
  free: {
    appointments_limit: 10,
    services_limit: 3,
    whatsapp_messages_limit: 50,
    clients_limit: 100
  },
  start: {
    appointments_limit: 100,
    services_limit: 10,
    whatsapp_messages_limit: 500,
    clients_limit: 1000
  },
  pro: {
    appointments_limit: 400,
    services_limit: 100,
    whatsapp_messages_limit: 2000,
    clients_limit: 5000
  },
  super_plus: {
    appointments_limit: 999999,
    services_limit: 999999,
    whatsapp_messages_limit: 999999,
    clients_limit: 999999
  }
};

async function fixAllPlanLimits() {
  try {
    console.log('🔧 Corrigindo limites de todos os planos...\n');
    console.log('═'.repeat(80));

    // Buscar todos os profissionais
    const { data: professionals, error: profError } = await supabase
      .from('professionals')
      .select('id, user_id, plan, name')
      .order('plan', { ascending: true });

    if (profError) {
      console.error('❌ Erro ao buscar profissionais:', profError);
      return;
    }

    console.log(`📋 Total de profissionais: ${professionals.length}\n`);

    let fixed = 0;
    let errors = 0;
    let skipped = 0;

    for (const prof of professionals) {
      const planKey = prof.plan?.toLowerCase() || 'free';
      
      console.log(`\n${'─'.repeat(80)}`);
      console.log(`👤 ${prof.name} (${(prof.plan || 'FREE').toUpperCase()})`);

      // Buscar plan_limits atual
      const { data: planLimits, error: limitsError } = await supabase
        .from('plan_limits')
        .select('*')
        .eq('user_id', prof.user_id)
        .order('updated_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (limitsError || !planLimits) {
        console.log('   ⚠️  Sem plan_limits - pulando...');
        skipped++;
        continue;
      }

      const correctLimits = CORRECT_LIMITS[planKey] || CORRECT_LIMITS.free;
      const updates = {};
      const changes = [];

      // Verificar cada limite
      if (planLimits.appointments_limit !== correctLimits.appointments_limit) {
        updates.appointments_limit = correctLimits.appointments_limit;
        changes.push(`Agendamentos: ${planLimits.appointments_limit} → ${correctLimits.appointments_limit}`);
      }

      if (planLimits.services_limit !== correctLimits.services_limit) {
        updates.services_limit = correctLimits.services_limit;
        changes.push(`Serviços: ${planLimits.services_limit} → ${correctLimits.services_limit}`);
      }

      if (planLimits.whatsapp_messages_limit !== correctLimits.whatsapp_messages_limit) {
        updates.whatsapp_messages_limit = correctLimits.whatsapp_messages_limit;
        changes.push(`WhatsApp: ${planLimits.whatsapp_messages_limit} → ${correctLimits.whatsapp_messages_limit}`);
      }

      if (planLimits.clients_limit !== correctLimits.clients_limit) {
        updates.clients_limit = correctLimits.clients_limit;
        changes.push(`Clientes: ${planLimits.clients_limit} → ${correctLimits.clients_limit}`);
      }

      // Sincronizar contagem de agendamentos se houver divergência
      if (planLimits.current_period_start && planLimits.current_period_end) {
        const { count: realCount, error: countError } = await supabase
          .from('appointments')
          .select('*', { count: 'exact', head: true })
          .eq('professional_id', prof.id)
          .gte('created_at', planLimits.current_period_start)
          .lte('created_at', planLimits.current_period_end);

        if (!countError && realCount !== planLimits.appointments_used) {
          updates.appointments_used = realCount;
          changes.push(`Contagem: ${planLimits.appointments_used} → ${realCount} (sincronizado)`);
        }
      }

      if (Object.keys(updates).length === 0) {
        console.log('   ✅ Já está correto');
        skipped++;
        continue;
      }

      console.log('   🔧 Aplicando correções:');
      changes.forEach(change => console.log(`      - ${change}`));

      // Aplicar atualizações
      updates.updated_at = new Date().toISOString();

      const { error: updateError } = await supabase
        .from('plan_limits')
        .update(updates)
        .eq('id', planLimits.id);

      if (updateError) {
        console.log(`   ❌ Erro ao atualizar: ${updateError.message}`);
        errors++;
      } else {
        console.log('   ✅ Corrigido com sucesso!');
        fixed++;
      }
    }

    // Resumo final
    console.log(`\n${'═'.repeat(80)}`);
    console.log('\n📊 RESUMO DA CORREÇÃO\n');
    console.log(`✅ Corrigidos: ${fixed}`);
    console.log(`⏭️  Já corretos: ${skipped}`);
    console.log(`❌ Erros: ${errors}`);
    console.log(`📋 Total processado: ${professionals.length}`);

    if (fixed > 0) {
      console.log('\n✨ Correções aplicadas com sucesso!');
      console.log('\n💡 Próximos passos:');
      console.log('   1. Execute: node check-all-plan-limits.js (para verificar)');
      console.log('   2. Reinicie a aplicação: npm run build && pm2 restart all');
      console.log('   3. Limpe o cache do dashboard se necessário');
    }

    console.log(`\n${'═'.repeat(80)}`);

  } catch (error) {
    console.error('❌ Erro:', error);
  }
}

fixAllPlanLimits();
