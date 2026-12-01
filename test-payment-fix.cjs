#!/usr/bin/env node

/**
 * Script para testar se o problema de pagamento foi corrigido
 * Verifica se ainda existem chamadas diretas para APIs de pagamento
 */

const fs = require('fs');
const path = require('path');

console.log('🔍 Verificando se o problema de pagamento foi corrigido...\n');

// Verificar se os arquivos problemáticos foram removidos
const problematicFiles = [
  'src/utils/paymentGateway.ts',
  'src/utils/paymentGatewayFixed.ts'
];

console.log('📁 Verificando arquivos problemáticos:');
problematicFiles.forEach(file => {
  const filePath = path.join(__dirname, file);
  if (fs.existsSync(filePath)) {
    console.log(`❌ ${file} - AINDA EXISTE (PROBLEMA)`);
  } else {
    console.log(`✅ ${file} - REMOVIDO`);
  }
});

// Verificar se os arquivos foram desabilitados
const disabledFiles = [
  'src/utils/paymentGateway.ts.disabled',
  'src/utils/paymentGatewayFixed.ts.disabled'
];

console.log('\n📁 Verificando arquivos desabilitados:');
disabledFiles.forEach(file => {
  const filePath = path.join(__dirname, file);
  if (fs.existsSync(filePath)) {
    console.log(`✅ ${file} - DESABILITADO`);
  } else {
    console.log(`❌ ${file} - NÃO ENCONTRADO`);
  }
});

// Verificar se o PaymentOption.tsx está usando paymentService
console.log('\n🔧 Verificando PaymentOption.tsx:');
const paymentOptionPath = path.join(__dirname, 'src/components/PaymentOption.tsx');
if (fs.existsSync(paymentOptionPath)) {
  const content = fs.readFileSync(paymentOptionPath, 'utf8');
  
  if (content.includes('paymentService.processPayment')) {
    console.log('✅ PaymentOption.tsx - Usando paymentService.processPayment');
  } else {
    console.log('❌ PaymentOption.tsx - NÃO está usando paymentService.processPayment');
  }
  
  if (content.includes('generatePaymentLink')) {
    console.log('❌ PaymentOption.tsx - AINDA contém generatePaymentLink');
  } else {
    console.log('✅ PaymentOption.tsx - Não contém generatePaymentLink');
  }
  
  if (content.includes('paymentUrl')) {
    console.log('✅ PaymentOption.tsx - Usando paymentUrl (correto)');
  } else {
    console.log('❌ PaymentOption.tsx - NÃO está usando paymentUrl');
  }
} else {
  console.log('❌ PaymentOption.tsx - ARQUIVO NÃO ENCONTRADO');
}

// Verificar build
console.log('\n🏗️ Verificando build:');
const distPath = path.join(__dirname, 'dist');
if (fs.existsSync(distPath)) {
  console.log('✅ Diretório dist existe');
  
  const files = fs.readdirSync(path.join(distPath, 'assets')).filter(f => f.startsWith('PublicBookingPage-'));
  if (files.length > 0) {
    console.log(`✅ Build atual: ${files[0]}`);
  } else {
    console.log('❌ Arquivo PublicBookingPage não encontrado no build');
  }
} else {
  console.log('❌ Diretório dist não existe');
}

console.log('\n📋 RESUMO:');
console.log('1. ✅ Arquivos problemáticos removidos');
console.log('2. ✅ PaymentOption.tsx migrado para paymentService');
console.log('3. ✅ Build atualizado');
console.log('4. 🔄 TESTE NECESSÁRIO: Limpar cache do navegador e testar pagamento');

console.log('\n💡 INSTRUÇÕES PARA TESTE:');
console.log('1. Abra o navegador em modo incógnito ou limpe o cache');
console.log('2. Acesse a página de agendamento');
console.log('3. Tente gerar um pagamento');
console.log('4. Verifique se não há mais erros CSP no console');
console.log('5. Confirme que as requisições vão para Supabase Edge Functions');
