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
    appointments: 10,
    services: 3,
    whatsapp: 50,
    clients: 100
  },
  start: {
    appointments: 100,
    services: 10,
    whatsapp: 500,
    clients: 1000
  },
  pro: {
    appointments: 400,
    services: 100,
    whatsapp: 2000,
    clients: 5000
  },
  super_plus: {
    appointments: 999999, // Ilimitado (valor alto)
    services: 999999,
    whatsapp: 999999,
    clients: 999999
  }
};

async function checkAllPlanLimits() {
  try {
    console.log('🔍 Verificando limites de todos os planos...\n');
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

    console.log(`📋 Total de profissionais encontrados: ${professionals.length}\n`);

    const issues = [];
    const summary = {
      free: { total: 0, incorrect: 0 },
      start: { total: 0, incorrect: 0 },
      pro: { total: 0, incorrect: 0 },
      super_plus: { total: 0, incorrect: 0 }
    };

    for (const prof of professionals) {
      const planKey = prof.plan?.toLowerCase() || 'free';
      
      if (!summary[planKey]) {
        summary[planKey] = { total: 0, incorrect: 0 };
      }
      
      summary[planKey].total++;

      console.log(`\n${'─'.repeat(80)}`);
      console.log(`👤 Profissional: ${prof.name}`);
      console.log(`   ID: ${prof.id}`);
      console.log(`   User ID: ${prof.user_id}`);
      console.log(`   Plano: ${(prof.plan || 'FREE').toUpperCase()}`);

      // Buscar plan_limits
      const { data: planLimits, error: limitsError } = await supabase
        .from('plan_limits')
        .select('*')
        .eq('user_id', prof.user_id)
        .order('updated_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (limitsError || !planLimits) {
        console.log('   ⚠️  Sem plan_limits encontrado');
        issues.push({
          professional: prof.name,
          plan: prof.plan,
          issue: 'Sem plan_limits cadastrado',
          severity: 'HIGH'
        });
        summary[planKey].incorrect++;
        continue;
      }

      const correctLimits = CORRECT_LIMITS[planKey] || CORRECT_LIMITS.free;
      const hasIssues = [];

      console.log(`\n   📊 Limites Atuais:`);
      
      // Verificar agendamentos
      console.log(`      Agendamentos: ${planLimits.appointments_limit} (correto: ${correctLimits.appointments})`);
      if (planLimits.appointments_limit !== correctLimits.appointments) {
        console.log(`      ❌ INCORRETO! Deveria ser ${correctLimits.appointments}`);
        hasIssues.push(`appointments: ${planLimits.appointments_limit} → ${correctLimits.appointments}`);
      } else {
        console.log(`      ✅ Correto`);
      }

      // Verificar serviços
      console.log(`      Serviços: ${planLimits.services_limit} (correto: ${correctLimits.services})`);
      if (planLimits.services_limit !== correctLimits.services) {
        console.log(`      ❌ INCORRETO! Deveria ser ${correctLimits.services}`);
        hasIssues.push(`services: ${planLimits.services_limit} → ${correctLimits.services}`);
      } else {
        console.log(`      ✅ Correto`);
      }

      // Verificar WhatsApp
      console.log(`      WhatsApp: ${planLimits.whatsapp_messages_limit} (correto: ${correctLimits.whatsapp})`);
      if (planLimits.whatsapp_messages_limit !== correctLimits.whatsapp) {
        console.log(`      ❌ INCORRETO! Deveria ser ${correctLimits.whatsapp}`);
        hasIssues.push(`whatsapp: ${planLimits.whatsapp_messages_limit} → ${correctLimits.whatsapp}`);
      } else {
        console.log(`      ✅ Correto`);
      }

      // Verificar clientes
      console.log(`      Clientes: ${planLimits.clients_limit} (correto: ${correctLimits.clients})`);
      if (planLimits.clients_limit !== correctLimits.clients) {
        console.log(`      ❌ INCORRETO! Deveria ser ${correctLimits.clients}`);
        hasIssues.push(`clients: ${planLimits.clients_limit} → ${correctLimits.clients}`);
      } else {
        console.log(`      ✅ Correto`);
      }

      console.log(`\n   📈 Uso Atual:`);
      console.log(`      Agendamentos: ${planLimits.appointments_used}/${planLimits.appointments_limit}`);
      console.log(`      WhatsApp: ${planLimits.whatsapp_messages_used}/${planLimits.whatsapp_messages_limit}`);
      console.log(`      Ciclo: ${planLimits.current_period_start?.substring(0, 10)} até ${planLimits.current_period_end?.substring(0, 10)}`);

      // Contar agendamentos reais no ciclo
      if (planLimits.current_period_start && planLimits.current_period_end) {
        const { count: realCount, error: countError } = await supabase
          .from('appointments')
          .select('*', { count: 'exact', head: true })
          .eq('professional_id', prof.id)
          .gte('created_at', planLimits.current_period_start)
          .lte('created_at', planLimits.current_period_end);

        if (!countError) {
          console.log(`      Agendamentos Reais no Ciclo: ${realCount}`);
          
          if (realCount !== planLimits.appointments_used) {
            console.log(`      ⚠️  DIVERGÊNCIA! Plan Limits mostra ${planLimits.appointments_used} mas existem ${realCount} agendamentos reais`);
            hasIssues.push(`count_mismatch: ${planLimits.appointments_used} vs ${realCount} real`);
          }
        }
      }

      if (hasIssues.length > 0) {
        summary[planKey].incorrect++;
        issues.push({
          professional: prof.name,
          plan: prof.plan,
          userId: prof.user_id,
          issues: hasIssues,
          severity: 'MEDIUM'
        });
      }
    }

    // Resumo final
    console.log(`\n${'═'.repeat(80)}`);
    console.log('\n📊 RESUMO GERAL\n');
    
    let totalIncorrect = 0;
    Object.entries(summary).forEach(([plan, stats]) => {
      if (stats.total > 0) {
        const status = stats.incorrect === 0 ? '✅' : '❌';
        console.log(`${status} ${plan.toUpperCase().padEnd(12)} - ${stats.total} profissionais, ${stats.incorrect} com problemas`);
        totalIncorrect += stats.incorrect;
      }
    });

    console.log(`\n${'═'.repeat(80)}`);
    
    if (issues.length > 0) {
      console.log(`\n⚠️  PROBLEMAS ENCONTRADOS: ${issues.length}\n`);
      
      issues.forEach((issue, index) => {
        console.log(`${index + 1}. ${issue.professional} (${issue.plan?.toUpperCase() || 'FREE'})`);
        if (issue.issue) {
          console.log(`   Problema: ${issue.issue}`);
        }
        if (issue.issues) {
          issue.issues.forEach(i => console.log(`   - ${i}`));
        }
        console.log(`   Severidade: ${issue.severity}`);
        if (issue.userId) {
          console.log(`   User ID: ${issue.userId}`);
        }
        console.log('');
      });

      console.log(`\n💡 Para corrigir automaticamente, execute:`);
      console.log(`   node fix-all-plan-limits.js`);
    } else {
      console.log(`\n✅ Todos os limites estão corretos!`);
    }

    console.log(`\n${'═'.repeat(80)}`);

  } catch (error) {
    console.error('❌ Erro:', error);
  }
}

checkAllPlanLimits();
