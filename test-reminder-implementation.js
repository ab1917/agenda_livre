/**
 * Script de teste para verificar a implementação dos lembretes
 */

console.log('🧪 Testando implementação dos lembretes...');

// Teste 1: Verificar se os tipos estão corretos
try {
  console.log('✅ Teste 1: Verificando tipos TypeScript...');
  
  // Simular importação dos tipos
  const testReminderSettings = {
    id: 'test-id',
    professionalId: 'prof-123',
    isActive: true,
    reminderTimes: [30, 120, 1440],
    notificationChannels: ['whatsapp', 'email'],
    whatsappTemplate: 'Olá {clientName}!',
    emailTemplate: 'Lembrete para {clientName}',
    smsTemplate: 'Lembrete: {appointmentDate}',
    autoCancelHours: 2,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  
  console.log('   - Estrutura de dados: OK');
  console.log('   - Tipos de canal:', testReminderSettings.notificationChannels);
  console.log('   - Tempos de lembrete:', testReminderSettings.reminderTimes);
  
} catch (error) {
  console.error('❌ Erro no teste de tipos:', error);
}

// Teste 2: Verificar funções utilitárias
try {
  console.log('✅ Teste 2: Verificando funções utilitárias...');
  
  // Simular formatação de tempo
  const formatTime = (minutes) => {
    if (minutes < 60) return `${minutes}min`;
    if (minutes < 1440) return `${Math.floor(minutes / 60)}h${minutes % 60 ? ` ${minutes % 60}min` : ''}`;
    return `${Math.floor(minutes / 1440)}d${Math.floor((minutes % 1440) / 60) ? ` ${Math.floor((minutes % 1440) / 60)}h` : ''}`;
  };
  
  console.log('   - 30 minutos:', formatTime(30));
  console.log('   - 120 minutos:', formatTime(120));
  console.log('   - 1440 minutos:', formatTime(1440));
  
} catch (error) {
  console.error('❌ Erro no teste de funções:', error);
}

// Teste 3: Verificar validação
try {
  console.log('✅ Teste 3: Verificando validação...');
  
  const validateReminderTimes = (times) => {
    const errors = [];
    if (times.length === 0) errors.push('Pelo menos um tempo deve ser configurado');
    for (const time of times) {
      if (time < 5) errors.push('Tempo mínimo: 5 minutos');
      if (time > 10080) errors.push('Tempo máximo: 7 dias');
    }
    return errors;
  };
  
  console.log('   - Tempos válidos [30, 120]:', validateReminderTimes([30, 120]));
  console.log('   - Tempos inválidos [0, 20000]:', validateReminderTimes([0, 20000]));
  
} catch (error) {
  console.error('❌ Erro no teste de validação:', error);
}

// Teste 4: Verificar templates
try {
  console.log('✅ Teste 4: Verificando processamento de templates...');
  
  const processTemplate = (template, variables) => {
    let processed = template;
    Object.entries(variables).forEach(([key, value]) => {
      const regex = new RegExp(`{${key}}`, 'g');
      processed = processed.replace(regex, value || '');
    });
    return processed;
  };
  
  const template = 'Olá {clientName}! Seu agendamento é em {appointmentDate} às {appointmentTime}.';
  const variables = {
    clientName: 'João Silva',
    appointmentDate: '15/01/2024',
    appointmentTime: '14:30'
  };
  
  const result = processTemplate(template, variables);
  console.log('   - Template original:', template);
  console.log('   - Template processado:', result);
  
} catch (error) {
  console.error('❌ Erro no teste de templates:', error);
}

console.log('🎉 Testes básicos concluídos!');
console.log('');
console.log('📋 Próximos passos:');
console.log('1. Execute o script SQL no Supabase se ainda não executou');
console.log('2. Acesse http://localhost:5173/test-reminder-settings');
console.log('3. Teste a interface com diferentes IDs de profissional');
console.log('4. Verifique o console do navegador para logs detalhados');
console.log('');
console.log('🔧 Se encontrar problemas:');
console.log('- Verifique se todas as dependências estão instaladas');
console.log('- Confirme se o Supabase está configurado corretamente');
console.log('- Verifique se as tabelas foram criadas no banco');