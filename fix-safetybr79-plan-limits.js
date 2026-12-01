// Script para verificar e corrigir plan_limits do SafetyBr79

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_SERVICE_ROLE_KEY
);

async function fixPlanLimits() {
  console.log('🔧 VERIFICANDO E CORRIGINDO plan_limits - SafetyBr79\n');
  console.log('=' .repeat(70));
  
  const userEmail = 'comercial@safetybr79.com.br';
  
  try {
    // 1. Buscar usuário
    const { data: authUser } = await supabase.auth.admin.listUsers();
    const user = authUser.users.find(u => u.email === userEmail);
    
    if (!user) {
      console.log('❌ Usuário não encontrado');
      return;
    }
    
    console.log(`✅ Usuário: ${user.email}`);
    console.log(`   ID: ${user.id}\n`);
    
    // 2. Buscar profissional
    const { data: prof } = await supabase
      .from('professionals')
      .select('*')
      .eq('user_id', user.id)
      .single();
    
    console.log(`👤 Profissional: ${prof.name}`);
    console.log(`   Plano: ${prof.plan}\n`);
    
    // 3. Buscar plan_id do plano Start
    const { data: planData } = await supabase
      .from('plans')
      .select('*')
      .eq('name', 'Start')
      .single();
    
    if (!planData) {
      console.log('❌ Plano Start não encontrado');
      return;
    }
    
    console.log(`📋 Plano Start:`);
    console.log(`   ID: ${planData.id}`);
    console.log(`   Preço: R$ ${(planData.price / 100).toFixed(2)}\n`);
    
    // 4. Verificar registros existentes em plan_limits
    const { data: existingLimits } = await supabase
      .from('plan_limits')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });
    
    console.log(`📊 Registros em plan_limits: ${existingLimits?.length || 0}\n`);
    
    if (existingLimits && existingLimits.length > 0) {
      console.log(`Registros encontrados:\n`);
      
      for (const limit of existingLimits) {
        const now = new Date();
        const periodEnd = new Date(limit.current_period_end);
        const isActive = periodEnd > now;
        
        console.log(`   • ID: ${limit.id}`);
        console.log(`     Plan ID: ${limit.plan_id}`);
        console.log(`     Período: ${new Date(limit.current_period_start).toLocaleDateString('pt-BR')} - ${new Date(limit.current_period_end).toLocaleDateString('pt-BR')}`);
        console.log(`     Status: ${isActive ? '✅ ATIVO' : '❌ EXPIRADO'}`);
        console.log(`     Agendamentos: ${limit.appointments_used}/${limit.appointments_limit}`);
        console.log(`     Criado em: ${new Date(limit.created_at).toLocaleString('pt-BR')}`);
        console.log('');
      }
      
      // Verificar se tem registro ativo
      const activeLimit = existingLimits.find(l => new Date(l.current_period_end) > new Date());
      
      if (activeLimit) {
        console.log(`✅ JÁ EXISTE CICLO ATIVO!\n`);
        console.log(`Não é necessário criar novo ciclo.`);
        console.log(`O sistema está funcionando corretamente.\n`);
        
        // Verificar se o plan_id está correto
        if (activeLimit.plan_id !== planData.id) {
          console.log(`⚠️ ATENÇÃO: Plan ID incorreto!`);
          console.log(`   Atual: ${activeLimit.plan_id}`);
          console.log(`   Deveria ser: ${planData.id} (Start)\n`);
          
          console.log(`🔧 Atualizando plan_id...`);
          
          const { error: updateError } = await supabase
            .from('plan_limits')
            .update({ 
              plan_id: planData.id,
              updated_at: new Date().toISOString()
            })
            .eq('id', activeLimit.id);
          
          if (updateError) {
            console.log(`❌ Erro ao atualizar: ${updateError.message}`);
          } else {
            console.log(`✅ Plan ID atualizado com sucesso!\n`);
          }
        }
        
        // Verificar limites
        console.log(`📊 Verificando limites do plano START:\n`);
        
        const correctLimits = {
          appointments_limit: 100,
          services_limit: 10,
          whatsapp_messages_limit: 500,
          clients_limit: 1000
        };
        
        const needsUpdate = 
          activeLimit.appointments_limit !== correctLimits.appointments_limit ||
          activeLimit.services_limit !== correctLimits.services_limit ||
          activeLimit.whatsapp_messages_limit !== correctLimits.whatsapp_messages_limit ||
          activeLimit.clients_limit !== correctLimits.clients_limit;
        
        if (needsUpdate) {
          console.log(`⚠️ Limites incorretos! Atualizando...\n`);
          
          console.log(`   Atual → Correto:`);
          console.log(`   • Agendamentos: ${activeLimit.appointments_limit} → ${correctLimits.appointments_limit}`);
          console.log(`   • Serviços: ${activeLimit.services_limit} → ${correctLimits.services_limit}`);
          console.log(`   • WhatsApp: ${activeLimit.whatsapp_messages_limit} → ${correctLimits.whatsapp_messages_limit}`);
          console.log(`   • Clientes: ${activeLimit.clients_limit} → ${correctLimits.clients_limit}\n`);
          
          const { error: limitsError } = await supabase
            .from('plan_limits')
            .update({
              ...correctLimits,
              updated_at: new Date().toISOString()
            })
            .eq('id', activeLimit.id);
          
          if (limitsError) {
            console.log(`❌ Erro ao atualizar limites: ${limitsError.message}`);
          } else {
            console.log(`✅ Limites atualizados com sucesso!\n`);
          }
        } else {
          console.log(`✅ Limites estão corretos!\n`);
        }
        
        return;
      }
      
      // Se não tem registro ativo, criar novo
      console.log(`⚠️ Nenhum ciclo ativo encontrado. Criando novo...\n`);
    } else {
      console.log(`⚠️ Nenhum registro encontrado. Criando primeiro ciclo...\n`);
    }
    
    // 5. Criar novo ciclo
    const { data: payment } = await supabase
      .from('stripe_payments')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();
    
    const now = new Date();
    const cycleStart = payment ? new Date(payment.created_at) : now;
    const cycleEnd = new Date(cycleStart);
    cycleEnd.setDate(cycleEnd.getDate() + 30);
    
    const newLimit = {
      plan_id: planData.id,
      user_id: user.id,
      current_period_start: cycleStart.toISOString(),
      current_period_end: cycleEnd.toISOString(),
      appointments_limit: 100,
      appointments_used: 0,
      services_limit: 10,
      services_used: 0,
      whatsapp_messages_limit: 500,
      whatsapp_messages_used: 0,
      clients_limit: 1000,
      payments_limit: 0,
      payments_used: 0,
      created_at: now.toISOString(),
      updated_at: now.toISOString()
    };
    
    console.log(`📝 Criando novo ciclo...`);
    console.log(`   Início: ${new Date(newLimit.current_period_start).toLocaleDateString('pt-BR')}`);
    console.log(`   Fim: ${new Date(newLimit.current_period_end).toLocaleDateString('pt-BR')}\n`);
    
    const { data: created, error: createError } = await supabase
      .from('plan_limits')
      .insert([newLimit])
      .select()
      .single();
    
    if (createError) {
      console.log(`❌ Erro ao criar ciclo: ${createError.message}`);
      return;
    }
    
    console.log(`✅ Ciclo criado com sucesso!`);
    console.log(`   ID: ${created.id}\n`);
    
    // 6. Resumo final
    console.log(`\n${'='.repeat(70)}`);
    console.log(`\n✅ CORREÇÃO CONCLUÍDA!\n`);
    console.log(`Resumo:`);
    console.log(`  • Usuário: ${user.email}`);
    console.log(`  • Plano: START`);
    console.log(`  • Ciclo: ${new Date(created.current_period_start).toLocaleDateString('pt-BR')} - ${new Date(created.current_period_end).toLocaleDateString('pt-BR')}`);
    console.log(`  • Limites configurados: ✅`);
    console.log(`  • Sistema funcionando: ✅\n`);
    
  } catch (error) {
    console.error('\n❌ Erro:', error.message);
    console.error('\nDetalhes:', error);
  }
}

fixPlanLimits()
  .then(() => {
    console.log('✅ Script concluído!');
    process.exit(0);
  })
  .catch(error => {
    console.error('\n❌ Erro:', error);
    process.exit(1);
  });
