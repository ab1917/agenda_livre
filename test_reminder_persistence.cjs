/**
 * Teste específico para identificar o problema de persistência
 * das configurações de lembrete
 */

const { createClient } = require('@supabase/supabase-js');

// Configuração do Supabase
const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Variáveis de ambiente VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY são obrigatórias');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

// Função para testar a estrutura da tabela
async function testTableStructure() {
  console.log('🔍 Testando estrutura da tabela reminder_settings...');
  
  try {
    // Verificar se a tabela existe e sua estrutura
    const { data, error } = await supabase
      .from('reminder_settings')
      .select('*')
      .limit(1);
    
    if (error) {
      console.error('❌ Erro ao acessar tabela:', error);
      return false;
    }
    
    console.log('✅ Tabela reminder_settings acessível');
    return true;
  } catch (error) {
    console.error('❌ Erro na verificação da tabela:', error);
    return false;
  }
}

// Função para limpar dados de teste existentes
async function cleanupTestData(professionalId) {
  console.log('\n🧹 Limpando dados de teste existentes...');
  
  try {
    const { error } = await supabase
      .from('reminder_settings')
      .delete()
      .eq('professional_id', professionalId);
    
    if (error) {
      console.log('⚠️ Aviso na limpeza:', error.message);
    } else {
      console.log('✅ Dados de teste limpos');
    }
  } catch (error) {
    console.log('⚠️ Erro na limpeza:', error);
  }
}

// Função para testar inserção simples
async function testSimpleInsert(professionalId) {
  console.log('\n📝 Testando inserção simples...');
  
  const testData = {
    professional_id: professionalId,
    is_active: true,
    reminder_times: [60, 30], // 1h, 30min
    notification_channels: ['whatsapp'],
    whatsapp_template: 'Teste simples: {clientName}',
    email_template: 'Email teste',
    sms_template: 'SMS teste',
    auto_cancel_hours: 1
  };
  
  try {
    const { data, error } = await supabase
      .from('reminder_settings')
      .insert(testData)
      .select()
      .single();
    
    if (error) {
      console.error('❌ Erro na inserção:', error);
      return null;
    }
    
    console.log('✅ Inserção bem-sucedida:', data.id);
    return data;
  } catch (error) {
    console.error('❌ Erro na inserção:', error);
    return null;
  }
}

// Função para testar atualização
async function testUpdate(professionalId) {
  console.log('\n🔄 Testando atualização...');
  
  const updateData = {
    reminder_times: [120, 60, 15], // 2h, 1h, 15min
    whatsapp_template: 'Template atualizado: {clientName} - {appointmentDate}',
    auto_cancel_hours: 3
  };
  
  try {
    const { data, error } = await supabase
      .from('reminder_settings')
      .update(updateData)
      .eq('professional_id', professionalId)
      .select()
      .single();
    
    if (error) {
      console.error('❌ Erro na atualização:', error);
      return null;
    }
    
    console.log('✅ Atualização bem-sucedida');
    return data;
  } catch (error) {
    console.error('❌ Erro na atualização:', error);
    return null;
  }
}

// Função para testar UPSERT
async function testUpsert(professionalId) {
  console.log('\n🔀 Testando UPSERT...');
  
  const upsertData = {
    professional_id: professionalId,
    is_active: false,
    reminder_times: [1440, 240, 60], // 24h, 4h, 1h
    notification_channels: ['whatsapp', 'email'],
    whatsapp_template: 'UPSERT template: {clientName}',
    email_template: 'UPSERT email: {clientName}',
    sms_template: 'UPSERT SMS',
    auto_cancel_hours: 6
  };
  
  try {
    const { data, error } = await supabase
      .from('reminder_settings')
      .upsert(upsertData, {
        onConflict: 'professional_id',
        ignoreDuplicates: false
      })
      .select()
      .single();
    
    if (error) {
      console.error('❌ Erro no UPSERT:', error);
      return null;
    }
    
    console.log('✅ UPSERT bem-sucedido');
    return data;
  } catch (error) {
    console.error('❌ Erro no UPSERT:', error);
    return null;
  }
}

// Função para verificar persistência
async function verifyPersistence(professionalId, expectedData) {
  console.log('\n🔍 Verificando persistência...');
  
  try {
    // Aguardar um pouco para garantir que a transação foi commitada
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    const { data, error } = await supabase
      .from('reminder_settings')
      .select('*')
      .eq('professional_id', professionalId)
      .single();
    
    if (error) {
      console.error('❌ Erro ao verificar persistência:', error);
      return false;
    }
    
    console.log('📊 Dados atuais:', {
      reminder_times: data.reminder_times,
      whatsapp_template: data.whatsapp_template,
      auto_cancel_hours: data.auto_cancel_hours,
      is_active: data.is_active
    });
    
    // Verificar se os dados esperados estão presentes
    const timesMatch = JSON.stringify(data.reminder_times) === JSON.stringify(expectedData.reminder_times);
    const templateMatch = data.whatsapp_template === expectedData.whatsapp_template;
    const hoursMatch = data.auto_cancel_hours === expectedData.auto_cancel_hours;
    
    console.log('📋 Verificação:');
    console.log('  - Tempos:', timesMatch ? '✅' : '❌');
    console.log('  - Template:', templateMatch ? '✅' : '❌');
    console.log('  - Horas:', hoursMatch ? '✅' : '❌');
    
    return timesMatch && templateMatch && hoursMatch;
  } catch (error) {
    console.error('❌ Erro na verificação:', error);
    return false;
  }
}

// Função para limpar dados de teste
async function cleanup(professionalId) {
  console.log('\n🧹 Limpando dados de teste...');
  
  try {
    const { error } = await supabase
      .from('reminder_settings')
      .delete()
      .eq('professional_id', professionalId);
    
    if (error) {
      console.error('❌ Erro na limpeza:', error);
    } else {
      console.log('✅ Dados de teste removidos');
    }
  } catch (error) {
    console.error('❌ Erro na limpeza:', error);
  }
}

// Função para buscar um profissional existente
async function getExistingProfessional() {
  try {
    const { data, error } = await supabase
      .from('professionals')
      .select('id')
      .limit(1)
      .single();
    
    if (error || !data) {
      console.log('ℹ️ Nenhum profissional encontrado, criando UUID de teste...');
      return 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11'; // UUID válido para teste
    }
    
    return data.id;
  } catch (error) {
    console.log('ℹ️ Erro ao buscar profissional, usando UUID de teste...');
    return 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';
  }
}

// Função principal de teste
async function runTests() {
  console.log('🚀 Iniciando testes de persistência...');
  
  const testProfessionalId = await getExistingProfessional();
  console.log('📋 Professional ID de teste:', testProfessionalId);
  
  try {
    // 0. Limpar dados existentes
    await cleanupTestData(testProfessionalId);
    
    // 1. Verificar estrutura da tabela
    const tableOk = await testTableStructure();
    if (!tableOk) {
      console.log('❌ Falha na verificação da tabela. Abortando testes.');
      return;
    }
    
    // 2. Teste de inserção
    const insertedData = await testSimpleInsert(testProfessionalId);
    if (!insertedData) {
      console.log('❌ Falha na inserção. Abortando testes.');
      return;
    }
    
    // 3. Verificar persistência da inserção
    const insertPersisted = await verifyPersistence(testProfessionalId, {
      reminder_times: [60, 30],
      whatsapp_template: 'Teste simples: {clientName}',
      auto_cancel_hours: 1
    });
    
    console.log('📊 Inserção persistiu:', insertPersisted ? '✅' : '❌');
    
    // 4. Teste de atualização
    const updatedData = await testUpdate(testProfessionalId);
    if (updatedData) {
      const updatePersisted = await verifyPersistence(testProfessionalId, {
        reminder_times: [120, 60, 15],
        whatsapp_template: 'Template atualizado: {clientName} - {appointmentDate}',
        auto_cancel_hours: 3
      });
      
      console.log('📊 Atualização persistiu:', updatePersisted ? '✅' : '❌');
    }
    
    // 5. Teste de UPSERT
    const upsertedData = await testUpsert(testProfessionalId);
    if (upsertedData) {
      const upsertPersisted = await verifyPersistence(testProfessionalId, {
        reminder_times: [1440, 240, 60],
        whatsapp_template: 'UPSERT template: {clientName}',
        auto_cancel_hours: 6
      });
      
      console.log('📊 UPSERT persistiu:', upsertPersisted ? '✅' : '❌');
    }
    
    // 6. Limpeza final
    await cleanupTestData(testProfessionalId);
    
    console.log('\n🏁 Testes concluídos!');
    
  } catch (error) {
    console.error('💥 Erro geral nos testes:', error);
    await cleanupTestData(testProfessionalId);
  }
}

// Executar os testes
if (require.main === module) {
  runTests().then(() => {
    process.exit(0);
  }).catch(error => {
    console.error('💥 Erro fatal:', error);
    process.exit(1);
  });
}

module.exports = { runTests };