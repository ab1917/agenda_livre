// Script para verificar assinaturas duplicadas no sistema

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import fs from 'fs';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_SERVICE_ROLE_KEY
);

async function checkDuplicates() {
  console.log('🔍 VERIFICANDO ASSINATURAS DUPLICADAS\n');
  console.log('=' .repeat(70));
  
  try {
    // Ler arquivo CSV de assinaturas
    const csvContent = fs.readFileSync('docs/subscriptions.csv', 'utf-8');
    const lines = csvContent.split('\n').filter(line => line.trim());
    
    // Pular header
    const subscriptions = lines.slice(1).map(line => {
      const parts = line.split(',');
      return {
        id: parts[0],
        customerId: parts[1],
        email: parts[3],
        plan: parts[4],
        status: parts[9],
        created: parts[10],
        periodStart: parts[12],
        periodEnd: parts[13],
        customerName: parts[14]
      };
    });
    
    console.log(`\n📊 Total de assinaturas: ${subscriptions.length}\n`);
    
    // Agrupar por email
    const byEmail = {};
    for (const sub of subscriptions) {
      if (!sub.email) continue;
      
      if (!byEmail[sub.email]) {
        byEmail[sub.email] = [];
      }
      byEmail[sub.email].push(sub);
    }
    
    // Verificar duplicatas
    console.log(`👥 Usuários únicos: ${Object.keys(byEmail).length}\n`);
    
    const duplicates = [];
    for (const [email, subs] of Object.entries(byEmail)) {
      const activeSubs = subs.filter(s => s.status === 'active');
      
      if (activeSubs.length > 1) {
        duplicates.push({
          email,
          name: subs[0].customerName,
          count: activeSubs.length,
          subscriptions: activeSubs
        });
      }
    }
    
    if (duplicates.length === 0) {
      console.log('✅ Nenhuma duplicata encontrada!\n');
      return;
    }
    
    console.log(`🚨 DUPLICATAS ENCONTRADAS: ${duplicates.length} usuário(s)\n`);
    console.log('=' .repeat(70));
    
    for (const dup of duplicates) {
      console.log(`\n📧 ${dup.email}`);
      console.log(`👤 ${dup.name}`);
      console.log(`🔢 ${dup.count} assinaturas ativas\n`);
      
      let totalAmount = 0;
      
      for (let i = 0; i < dup.subscriptions.length; i++) {
        const sub = dup.subscriptions[i];
        console.log(`   ${i + 1}. Subscription: ${sub.id}`);
        console.log(`      Customer: ${sub.customerId}`);
        console.log(`      Plano: ${sub.plan}`);
        console.log(`      Criada: ${sub.created}`);
        console.log(`      Período: ${sub.periodStart} - ${sub.periodEnd}`);
        console.log('');
        
        // Calcular valor (assumindo R$ 24,90 para START)
        if (sub.plan.includes('hr0N7YMy')) { // START
          totalAmount += 24.90;
        } else if (sub.plan.includes('al89rE2W')) { // PRO
          totalAmount += 79.90;
        } else if (sub.plan.includes('uOjga8um')) { // SUPER_PLUS
          totalAmount += 159.90;
        }
      }
      
      console.log(`   💰 Total cobrado: R$ ${totalAmount.toFixed(2)}/mês`);
      console.log(`   ⚠️ Cobrança indevida: R$ ${(totalAmount - (totalAmount / dup.count)).toFixed(2)}/mês`);
      console.log(`\n   🔧 AÇÃO NECESSÁRIA:`);
      console.log(`      • Cancelar ${dup.count - 1} assinatura(s)`);
      console.log(`      • Reembolsar R$ ${(totalAmount - (totalAmount / dup.count)).toFixed(2)}`);
      console.log(`      • Atualizar IDs no sistema`);
      
      console.log(`\n${'='.repeat(70)}`);
    }
    
    // Resumo
    console.log(`\n\n📋 RESUMO:\n`);
    console.log(`   Total de usuários: ${Object.keys(byEmail).length}`);
    console.log(`   Usuários com duplicatas: ${duplicates.length}`);
    console.log(`   Total de assinaturas extras: ${duplicates.reduce((sum, d) => sum + (d.count - 1), 0)}`);
    
    let totalWasted = 0;
    for (const dup of duplicates) {
      const amount = dup.count * 24.90; // Assumindo START
      totalWasted += (amount - 24.90);
    }
    console.log(`   Valor total desperdiçado: R$ ${totalWasted.toFixed(2)}/mês`);
    
  } catch (error) {
    console.error('\n❌ Erro:', error.message);
  }
}

checkDuplicates()
  .then(() => {
    console.log('\n✅ Verificação concluída!');
    process.exit(0);
  })
  .catch(error => {
    console.error('\n❌ Erro:', error);
    process.exit(1);
  });
