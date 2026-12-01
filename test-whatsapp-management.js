// Script de teste para a função Edge de gerenciamento do WhatsApp
// Testa cancelamento e reagendamento de agendamentos

const SUPABASE_URL = 'https://oujlbmfqsgwsxddgualz.supabase.co'
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im91amxibWZxc2d3c3hkZGd1YWx6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTEwNzUyNzMsImV4cCI6MjA2NjY1MTI3M30.4JZeJ0k2BhxCZhvzD3KU2jnR8b51KiYEdZHRWE10t18'

// URL da função Edge de gerenciamento
const EDGE_FUNCTION_URL = `${SUPABASE_URL}/functions/v1/whatsapp-management`

// Função para testar cancelamento
async function testCancelamento() {
  console.log('🧪 Testando cancelamento de agendamento...')
  
  const payload = {
    appointment_id: '123',
    action: 'cancel',
    client_phone: '11999999999'
  }
  
  try {
    const response = await fetch(EDGE_FUNCTION_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
      },
      body: JSON.stringify(payload)
    })
    
    const result = await response.json()
    
    console.log('📊 Status:', response.status)
    console.log('📋 Resposta:', result)
    
    if (response.ok) {
      console.log('✅ Teste de cancelamento bem-sucedido!')
    } else {
      console.log('❌ Teste de cancelamento falhou')
    }
    
  } catch (error) {
    console.error('❌ Erro no teste de cancelamento:', error)
  }
}

// Função para testar reagendamento
async function testReagendamento() {
  console.log('\n🧪 Testando reagendamento de agendamento...')
  
  const payload = {
    appointment_id: '123',
    action: 'reschedule',
    client_phone: '11999999999',
    new_date: '2024-01-15',
    new_time: '14:30'
  }
  
  try {
    const response = await fetch(EDGE_FUNCTION_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
      },
      body: JSON.stringify(payload)
    })
    
    const result = await response.json()
    
    console.log('📊 Status:', response.status)
    console.log('📋 Resposta:', result)
    
    if (response.ok) {
      console.log('✅ Teste de reagendamento bem-sucedido!')
    } else {
      console.log('❌ Teste de reagendamento falhou')
    }
    
  } catch (error) {
    console.error('❌ Erro no teste de reagendamento:', error)
  }
}

// Função para testar validação de dados
async function testValidacao() {
  console.log('\n🧪 Testando validação de dados...')
  
  const payloadInvalido = {
    // appointment_id ausente
    action: 'cancel',
    client_phone: '11999999999'
  }
  
  try {
    const response = await fetch(EDGE_FUNCTION_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
      },
      body: JSON.stringify(payloadInvalido)
    })
    
    const result = await response.json()
    
    console.log('📊 Status:', response.status)
    console.log('📋 Resposta:', result)
    
    if (response.status === 400 && result.error) {
      console.log('✅ Validação funcionando corretamente!')
    } else {
      console.log('❌ Validação não está funcionando como esperado')
    }
    
  } catch (error) {
    console.error('❌ Erro no teste de validação:', error)
  }
}

// Executar todos os testes
async function executarTestes() {
  console.log('🚀 Iniciando testes da função de gerenciamento WhatsApp\n')
  console.log('📍 URL da função:', EDGE_FUNCTION_URL)
  console.log('🔑 Usando chave anônima do Supabase\n')
  
  await testCancelamento()
  await testReagendamento()
  await testValidacao()
  
  console.log('\n🏁 Testes concluídos!')
}

// Executar os testes
executarTestes().catch(console.error)