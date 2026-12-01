#!/usr/bin/env node

/**
 * Script para debugar variáveis de ambiente
 */

console.log('🔍 Verificando variáveis de ambiente...');
console.log('=' .repeat(60));

// Verificar variáveis do Stripe
console.log('\n📦 STRIPE:');
console.log('VITE_STRIPE_PUBLISHABLE_KEY:', process.env.VITE_STRIPE_PUBLISHABLE_KEY ? 'Configurada' : 'NÃO CONFIGURADA');
console.log('STRIPE_SECRET_KEY:', process.env.STRIPE_SECRET_KEY ? 'Configurada' : 'NÃO CONFIGURADA');
console.log('STRIPE_WEBHOOK_SECRET:', process.env.STRIPE_WEBHOOK_SECRET ? 'Configurada' : 'NÃO CONFIGURADA');

// Verificar variáveis do Supabase
console.log('\n🗄️ SUPABASE:');
console.log('VITE_SUPABASE_URL:', process.env.VITE_SUPABASE_URL ? 'Configurada' : 'NÃO CONFIGURADA');
console.log('VITE_SUPABASE_ANON_KEY:', process.env.VITE_SUPABASE_ANON_KEY ? 'Configurada' : 'NÃO CONFIGURADA');
console.log('SUPABASE_SERVICE_ROLE_KEY:', process.env.SUPABASE_SERVICE_ROLE_KEY ? 'Configurada' : 'NÃO CONFIGURADA');

// Verificar se as chaves têm formato correto
if (process.env.VITE_STRIPE_PUBLISHABLE_KEY) {
  const isValidFormat = process.env.VITE_STRIPE_PUBLISHABLE_KEY.startsWith('pk_');
  console.log('\n✅ Formato da chave Stripe:', isValidFormat ? 'VÁLIDO' : 'INVÁLIDO');
  if (!isValidFormat) {
    console.log('❌ A chave deve começar com "pk_"');
  }
}

if (process.env.VITE_SUPABASE_ANON_KEY) {
  const isValidFormat = process.env.VITE_SUPABASE_ANON_KEY.startsWith('eyJ');
  console.log('✅ Formato da chave Supabase:', isValidFormat ? 'VÁLIDO' : 'INVÁLIDO');
  if (!isValidFormat) {
    console.log('❌ A chave deve ser um JWT válido');
  }
}

console.log('\n' + '=' .repeat(60));
console.log('🏁 Verificação concluída!');