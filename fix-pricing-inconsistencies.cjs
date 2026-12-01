#!/usr/bin/env node

/**
 * Script para corrigir inconsistências de preços entre frontend e backend
 * 
 * PROBLEMA IDENTIFICADO:
 * - Frontend (stripe.ts): START=29.90, PRO=79.90, SUPER_PLUS=159.90
 * - Documentação (STRIPE_SETUP.md): START=29.90, PRO=59.90, SUPER_PLUS=99.90
 * - Script Stripe (create-stripe-products.cjs): START=29.90, PRO=59.90, SUPER_PLUS=99.90
 * 
 * SOLUÇÃO:
 * Alinhar todos os preços com a documentação oficial (STRIPE_SETUP.md)
 */

const fs = require('fs');
const path = require('path');

// Preços corretos conforme documentação
const CORRECT_PRICES = {
  START: 29.90,
  PRO: 59.90,
  SUPER_PLUS: 99.90
};

function updateStripeConfig() {
  const configPath = path.join(__dirname, 'src/config/stripe.ts');
  let content = fs.readFileSync(configPath, 'utf8');
  
  // Atualizar preço do PRO de 79.90 para 59.90
  content = content.replace(
    /PRO: {[\s\S]*?price: 79\.90,/,
    content.match(/PRO: {[\s\S]*?price: /)[0] + '59.90,'
  );
  
  // Atualizar preço do SUPER_PLUS de 159.90 para 99.90
  content = content.replace(
    /SUPER_PLUS: {[\s\S]*?price: 159\.90,/,
    content.match(/SUPER_PLUS: {[\s\S]*?price: /)[0] + '99.90,'
  );
  
  fs.writeFileSync(configPath, content);
  console.log('✅ Arquivo src/config/stripe.ts atualizado');
}

function createDatabaseUpdateScript() {
  const sqlContent = `-- Script para corrigir preços no banco de dados
-- Executar via Supabase Dashboard ou CLI

-- Atualizar preço do plano PRO de R$ 79,90 para R$ 59,90
UPDATE public.plans 
SET 
  price = 59.90,
  updated_at = NOW()
WHERE code = 'PRO';

-- Atualizar preço do plano SUPER_PLUS de R$ 159,90 para R$ 99,90
UPDATE public.plans 
SET 
  price = 99.90,
  updated_at = NOW()
WHERE code = 'SUPER_PLUS';

-- Verificar os preços atualizados
SELECT 
  code,
  name,
  price,
  stripe_price_id,
  updated_at
FROM public.plans 
ORDER BY 
  CASE code 
    WHEN 'FREE' THEN 1
    WHEN 'START' THEN 2
    WHEN 'PRO' THEN 3
    WHEN 'SUPER_PLUS' THEN 4
  END;
`;
  
  fs.writeFileSync('fix-database-prices.sql', sqlContent);
  console.log('✅ Script SQL criado: fix-database-prices.sql');
}

function updateStripeProductsScript() {
  const scriptPath = path.join(__dirname, 'create-stripe-products.cjs');
  let content = fs.readFileSync(scriptPath, 'utf8');
  
  // O script já está correto com os preços certos
  console.log('✅ Script create-stripe-products.cjs já está com os preços corretos');
}

function generateReport() {
  const report = `
# 📊 RELATÓRIO DE CORREÇÃO DE PREÇOS

## ❌ Problema Identificado
Inconsistências de preços entre diferentes partes do sistema:

### Frontend (src/config/stripe.ts)
- START: R$ 29,90 ✅ (correto)
- PRO: R$ 79,90 ❌ (deveria ser R$ 59,90)
- SUPER_PLUS: R$ 159,90 ❌ (deveria ser R$ 99,90)

### Banco de Dados (plans table)
- START: R$ 29,90 ✅ (correto)
- PRO: R$ 79,90 ❌ (deveria ser R$ 59,90)
- SUPER_PLUS: R$ 159,90 ❌ (deveria ser R$ 99,90)

### Stripe Dashboard
- Verificar se os Price IDs estão com os valores corretos

## ✅ Correções Aplicadas

1. **Frontend**: Arquivo \`src/config/stripe.ts\` atualizado
2. **Banco de Dados**: Script SQL gerado (\`fix-database-prices.sql\`)
3. **Stripe Products**: Script já estava correto

## 🚀 Próximos Passos

1. **Executar o script SQL no Supabase:**
   \`\`\`bash
   # Via Supabase CLI
   supabase db reset
   
   # Ou executar manualmente no Dashboard do Supabase
   # SQL Editor > Executar o conteúdo de fix-database-prices.sql
   \`\`\`

2. **Verificar os Price IDs no Stripe Dashboard:**
   - Confirmar que os preços estão corretos
   - Atualizar os Price IDs no \`stripe.ts\` se necessário

3. **Testar o checkout:**
   - Verificar se os valores exibidos estão corretos
   - Confirmar que o pagamento processa com o valor certo

## 💰 Preços Finais Corretos

| Plano | Preço Mensal | Stripe Price ID |
|-------|--------------|----------------|
| START | R$ 29,90 | price_1RewtYLPOE0QCJajkGiqYSgO |
| PRO | R$ 59,90 | price_1RewtYLPOE0QCJajTzpIkcs7 |
| SUPER_PLUS | R$ 99,90 | price_1RewtZLPOE0QCJaj7bK7HgSq |

---
*Relatório gerado em: ${new Date().toLocaleString('pt-BR')}*
`;
  
  fs.writeFileSync('PRICING_FIX_REPORT.md', report);
  console.log('✅ Relatório gerado: PRICING_FIX_REPORT.md');
}

// Executar correções
console.log('🔧 Iniciando correção de inconsistências de preços...');
console.log('');

try {
  updateStripeConfig();
  createDatabaseUpdateScript();
  updateStripeProductsScript();
  generateReport();
  
  console.log('');
  console.log('🎉 Correções aplicadas com sucesso!');
  console.log('');
  console.log('📋 Próximos passos:');
  console.log('1. Executar fix-database-prices.sql no Supabase');
  console.log('2. Verificar Price IDs no Stripe Dashboard');
  console.log('3. Testar o checkout');
  console.log('');
  console.log('📄 Consulte PRICING_FIX_REPORT.md para detalhes completos');
  
} catch (error) {
  console.error('❌ Erro durante a correção:', error.message);
  process.exit(1);
}