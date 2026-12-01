// Teste da integração WhatsApp
// Este script testa se a função Edge send-whatsapp está funcionando corretamente

const SUPABASE_URL = 'https://oujlbmfqsgwsxddgualz.supabase.co'
const FUNCTION_URL = `${SUPABASE_URL}/functions/v1/send-whatsapp`

async function testWhatsAppIntegration() {
  console.log('🧪 Iniciando teste da integração WhatsApp...')
  
  const testData = {
    number: '5511999999999', // Número de teste
    message: 'Teste de integração WhatsApp - ' + new Date().toLocaleString('pt-BR'),
    instanceId: 'test-instance'
  }
  
  try {
    console.log('📤 Enviando dados para a função Edge:', testData)
    
    const response = await fetch(FUNCTION_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im91amxibWZxc2d3c3hkZGd1YWx6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTEwNzUyNzMsImV4cCI6MjA2NjY1MTI3M30.4JZeJ0k2BhxCZhvzD3KU2jnR8b51KiYEdZHRWE10t18'
      },
      body: JSON.stringify(testData)
    })
    
    console.log('📊 Status da resposta:', response.status)
    console.log('📋 Headers da resposta:', Object.fromEntries(response.headers.entries()))
    
    const result = await response.json()
    console.log('📥 Resultado:', result)
    
    if (result.success) {
      console.log('✅ Teste bem-sucedido! Mensagem enviada.')
    } else {
      console.log('❌ Teste falhou:', result.error)
    }
    
  } catch (error) {
    console.error('💥 Erro durante o teste:', error)
  }
}

// Executar o teste
if (typeof window === 'undefined') {
  // Node.js environment
  testWhatsAppIntegration()
} else {
  // Browser environment
  console.log('Para executar o teste no navegador, chame: testWhatsAppIntegration()')
}

// Exportar para uso em outros arquivos
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { testWhatsAppIntegration }
}