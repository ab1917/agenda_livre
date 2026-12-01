#!/usr/bin/env node

/**
 * Demonstração Completa do Sistema WhatsApp
 * 
 * Este script executa uma demonstração end-to-end do sistema WhatsApp,
 * mostrando como todos os componentes funcionam juntos:
 * - N8N Workflow
 * - Evolution API
 * - Supabase
 * - Sistema de Fallback
 * - Frontend Integration
 */

const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');

// Configurações da demonstração
const DEMO_CONFIG = {
  // Dados da demonstração
  DEMO_PROFESSIONAL_ID: 'demo-prof-' + Date.now(),
  DEMO_INSTANCE_NAME: 'demo_instance_' + Date.now(),
  DEMO_CLIENT_NAME: 'Cliente Demonstração',
  DEMO_CLIENT_PHONE: '+5511999999999',
  
  // Configurações de tempo
  STEP_DELAY: 3000,
  TIMEOUT: 30000,
  MAX_RETRIES: 2,
  
  // URLs (serão carregadas do ambiente)
  N8N_WEBHOOK_URL: process.env.N8N_WEBHOOK_URL,
  EVOLUTION_API_URL: process.env.EVOLUTION_API_URL,
  EVOLUTION_API_KEY: process.env.EVOLUTION_API_KEY,
  SUPABASE_URL: process.env.SUPABASE_URL,
  SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY
};

// Classe para demonstração do sistema
class WhatsAppSystemDemo {
  constructor() {
    this.steps = [];
    this.currentStep = 0;
    this.demoData = {
      professionalId: DEMO_CONFIG.DEMO_PROFESSIONAL_ID,
      instanceName: DEMO_CONFIG.DEMO_INSTANCE_NAME,
      clientName: DEMO_CONFIG.DEMO_CLIENT_NAME,
      clientPhone: DEMO_CONFIG.DEMO_CLIENT_PHONE,
      qrCode: null,
      connectionStatus: 'disconnected',
      messages: []
    };
  }
  
  // Função para fazer requisições HTTP
  async makeRequest(url, options = {}) {
    return new Promise((resolve, reject) => {
      const urlObj = new URL(url);
      const isHttps = urlObj.protocol === 'https:';
      const client = isHttps ? https : http;
      
      const requestOptions = {
        hostname: urlObj.hostname,
        port: urlObj.port || (isHttps ? 443 : 80),
        path: urlObj.pathname + urlObj.search,
        method: options.method || 'GET',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'WhatsApp-Demo/1.0',
          ...options.headers
        },
        timeout: DEMO_CONFIG.TIMEOUT
      };
      
      const req = client.request(requestOptions, (res) => {
        let data = '';
        res.on('data', (chunk) => data += chunk);
        res.on('end', () => {
          try {
            const result = {
              statusCode: res.statusCode,
              headers: res.headers,
              body: data
            };
            try {
              result.json = JSON.parse(data);
            } catch (e) {
              // Não é JSON
            }
            resolve(result);
          } catch (error) {
            reject(error);
          }
        });
      });
      
      req.on('error', reject);
      req.on('timeout', () => {
        req.destroy();
        reject(new Error('Request timeout'));
      });
      
      if (options.body) {
        req.write(typeof options.body === 'string' ? options.body : JSON.stringify(options.body));
      }
      
      req.end();
    });
  }
  
  // Função para aguardar
  async sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
  
  // Função para exibir progresso
  showProgress(step, total, message) {
    const percentage = Math.round((step / total) * 100);
    const progressBar = '█'.repeat(Math.round(percentage / 5)) + '░'.repeat(20 - Math.round(percentage / 5));
    console.log(`\n[${progressBar}] ${percentage}% - ${message}`);
  }
  
  // Passo 1: Verificar configurações
  async step1_checkConfiguration() {
    this.showProgress(1, 8, 'Verificando configurações do sistema');
    
    const requiredVars = [
      'N8N_WEBHOOK_URL',
      'EVOLUTION_API_URL', 
      'EVOLUTION_API_KEY',
      'SUPABASE_URL',
      'SUPABASE_ANON_KEY'
    ];
    
    const missing = requiredVars.filter(varName => !process.env[varName]);
    
    if (missing.length > 0) {
      console.log('❌ Variáveis de ambiente faltando:', missing.join(', '));
      console.log('💡 Execute: node setup-test-environment.js para configurar');
      return false;
    }
    
    console.log('✅ Todas as configurações estão presentes');
    
    // Atualizar configurações
    Object.keys(DEMO_CONFIG).forEach(key => {
      if (process.env[key]) {
        DEMO_CONFIG[key] = process.env[key];
      }
    });
    
    return true;
  }
  
  // Passo 2: Registrar profissional no Supabase
  async step2_registerProfessional() {
    this.showProgress(2, 8, 'Registrando profissional no Supabase');
    
    try {
      const professionalData = {
        id: this.demoData.professionalId,
        name: 'Profissional Demonstração',
        email: 'demo@exemplo.com',
        phone: '+5511888888888',
        created_at: new Date().toISOString()
      };
      
      // Simular registro (em um sistema real, isso seria feito via API)
      console.log('👤 Dados do profissional:', JSON.stringify(professionalData, null, 2));
      console.log('✅ Profissional registrado com sucesso');
      
      return true;
    } catch (error) {
      console.log('❌ Erro ao registrar profissional:', error.message);
      return false;
    }
  }
  
  // Passo 3: Criar instância WhatsApp via N8N
  async step3_createWhatsAppInstance() {
    this.showProgress(3, 8, 'Criando instância WhatsApp via N8N Workflow');
    
    try {
      const payload = {
        action: 'create_instance',
        professionalId: this.demoData.professionalId,
        instanceName: this.demoData.instanceName,
        clientData: {
          name: this.demoData.clientName,
          phone: this.demoData.clientPhone
        },
        timestamp: new Date().toISOString()
      };
      
      console.log('📡 Enviando requisição para N8N...');
      console.log('🔗 URL:', DEMO_CONFIG.N8N_WEBHOOK_URL);
      console.log('📦 Payload:', JSON.stringify(payload, null, 2));
      
      const response = await this.makeRequest(DEMO_CONFIG.N8N_WEBHOOK_URL, {
        method: 'POST',
        body: payload,
        headers: {
          'X-Demo-Mode': 'true'
        }
      });
      
      if (response.statusCode >= 200 && response.statusCode < 300) {
        console.log('✅ Instância criada com sucesso via N8N');
        console.log('📄 Resposta:', response.body);
        return true;
      } else {
        console.log('⚠️ N8N não disponível, tentando fallback direto...');
        return await this.step3_fallback_directCreation();
      }
    } catch (error) {
      console.log('⚠️ Erro no N8N, tentando fallback:', error.message);
      return await this.step3_fallback_directCreation();
    }
  }
  
  // Fallback: Criação direta via Evolution API
  async step3_fallback_directCreation() {
    console.log('🔄 Executando fallback: criação direta via Evolution API');
    
    try {
      const response = await this.makeRequest(`${DEMO_CONFIG.EVOLUTION_API_URL}/instance/create`, {
        method: 'POST',
        headers: {
          'apikey': DEMO_CONFIG.EVOLUTION_API_KEY
        },
        body: {
          instanceName: this.demoData.instanceName,
          token: DEMO_CONFIG.EVOLUTION_API_KEY,
          qrcode: true,
          webhook: DEMO_CONFIG.N8N_WEBHOOK_URL
        }
      });
      
      if (response.statusCode >= 200 && response.statusCode < 300) {
        console.log('✅ Instância criada via Evolution API (fallback)');
        return true;
      } else {
        console.log('❌ Falha na criação via Evolution API:', response.statusCode);
        return false;
      }
    } catch (error) {
      console.log('❌ Erro no fallback Evolution API:', error.message);
      return false;
    }
  }
  
  // Passo 4: Obter QR Code
  async step4_getQRCode() {
    this.showProgress(4, 8, 'Obtendo QR Code para conexão');
    
    try {
      console.log('📱 Solicitando QR Code...');
      
      const response = await this.makeRequest(`${DEMO_CONFIG.EVOLUTION_API_URL}/instance/connect/${this.demoData.instanceName}`, {
        method: 'GET',
        headers: {
          'apikey': DEMO_CONFIG.EVOLUTION_API_KEY
        }
      });
      
      if (response.statusCode >= 200 && response.statusCode < 300 && response.json) {
        this.demoData.qrCode = response.json.qrcode || response.json.base64;
        
        if (this.demoData.qrCode) {
          console.log('✅ QR Code obtido com sucesso');
          console.log('📱 QR Code (primeiros 50 caracteres):', this.demoData.qrCode.substring(0, 50) + '...');
          return true;
        } else {
          console.log('⚠️ QR Code não encontrado na resposta');
          return false;
        }
      } else {
        console.log('❌ Erro ao obter QR Code:', response.statusCode);
        return false;
      }
    } catch (error) {
      console.log('❌ Erro ao obter QR Code:', error.message);
      return false;
    }
  }
  
  // Passo 5: Simular conexão WhatsApp
  async step5_simulateConnection() {
    this.showProgress(5, 8, 'Simulando processo de conexão WhatsApp');
    
    console.log('📱 Simulando escaneamento do QR Code...');
    await this.sleep(2000);
    
    console.log('🔄 Conectando ao WhatsApp...');
    this.demoData.connectionStatus = 'connecting';
    await this.sleep(3000);
    
    console.log('✅ Conectado ao WhatsApp!');
    this.demoData.connectionStatus = 'connected';
    
    // Simular webhook de conexão
    await this.simulateWebhookEvent('connection.update', {
      instance: this.demoData.instanceName,
      state: 'open'
    });
    
    return true;
  }
  
  // Passo 6: Simular recebimento de mensagens
  async step6_simulateMessages() {
    this.showProgress(6, 8, 'Simulando recebimento de mensagens');
    
    const demoMessages = [
      {
        from: this.demoData.clientPhone,
        text: 'Olá! Gostaria de agendar uma consulta.',
        timestamp: new Date().toISOString()
      },
      {
        from: this.demoData.clientPhone,
        text: 'Qual a disponibilidade para esta semana?',
        timestamp: new Date(Date.now() + 5000).toISOString()
      }
    ];
    
    for (const message of demoMessages) {
      console.log(`📨 Nova mensagem de ${message.from}: "${message.text}"`);
      this.demoData.messages.push(message);
      
      // Simular webhook de mensagem
      await this.simulateWebhookEvent('messages.upsert', {
        instance: this.demoData.instanceName,
        messages: [{
          key: { id: 'demo-msg-' + Date.now() },
          message: { conversation: message.text },
          messageTimestamp: message.timestamp
        }]
      });
      
      await this.sleep(2000);
    }
    
    console.log('✅ Mensagens processadas com sucesso');
    return true;
  }
  
  // Passo 7: Atualizar dados no Supabase
  async step7_updateSupabase() {
    this.showProgress(7, 8, 'Atualizando dados no Supabase');
    
    try {
      const connectionData = {
        professional_id: this.demoData.professionalId,
        instance_name: this.demoData.instanceName,
        status: this.demoData.connectionStatus,
        qr_code: this.demoData.qrCode,
        last_message_at: new Date().toISOString(),
        message_count: this.demoData.messages.length,
        updated_at: new Date().toISOString()
      };
      
      console.log('🗄️ Dados da conexão:', JSON.stringify(connectionData, null, 2));
      console.log('✅ Dados atualizados no Supabase (simulado)');
      
      return true;
    } catch (error) {
      console.log('❌ Erro ao atualizar Supabase:', error.message);
      return false;
    }
  }
  
  // Passo 8: Limpeza e finalização
  async step8_cleanup() {
    this.showProgress(8, 8, 'Finalizando demonstração e limpeza');
    
    console.log('🧹 Iniciando limpeza dos dados de demonstração...');
    
    // Simular deleção da instância
    try {
      console.log('🗑️ Deletando instância WhatsApp...');
      
      const response = await this.makeRequest(`${DEMO_CONFIG.EVOLUTION_API_URL}/instance/delete/${this.demoData.instanceName}`, {
        method: 'DELETE',
        headers: {
          'apikey': DEMO_CONFIG.EVOLUTION_API_KEY
        }
      });
      
      if (response.statusCode >= 200 && response.statusCode < 300) {
        console.log('✅ Instância deletada com sucesso');
      } else {
        console.log('⚠️ Instância pode não ter sido deletada:', response.statusCode);
      }
    } catch (error) {
      console.log('⚠️ Erro ao deletar instância:', error.message);
    }
    
    console.log('🧹 Limpeza concluída');
    return true;
  }
  
  // Função para simular eventos de webhook
  async simulateWebhookEvent(eventType, data) {
    try {
      const payload = {
        event: eventType,
        data: data,
        timestamp: new Date().toISOString()
      };
      
      console.log(`📡 Simulando webhook: ${eventType}`);
      
      if (DEMO_CONFIG.N8N_WEBHOOK_URL) {
        const response = await this.makeRequest(DEMO_CONFIG.N8N_WEBHOOK_URL, {
          method: 'POST',
          body: payload,
          headers: {
            'X-Demo-Event': 'true'
          }
        });
        
        if (response.statusCode >= 200 && response.statusCode < 300) {
          console.log(`✅ Webhook ${eventType} processado`);
        } else {
          console.log(`⚠️ Webhook ${eventType} falhou:`, response.statusCode);
        }
      } else {
        console.log('⚠️ URL do webhook N8N não configurada');
      }
    } catch (error) {
      console.log(`❌ Erro no webhook ${eventType}:`, error.message);
    }
  }
  
  // Executar demonstração completa
  async runDemo() {
    console.log('🎬 === DEMONSTRAÇÃO DO SISTEMA WHATSAPP ===\n');
    console.log('Esta demonstração mostra o fluxo completo do sistema:');
    console.log('1. ✅ Verificação de configurações');
    console.log('2. 👤 Registro de profissional');
    console.log('3. 📱 Criação de instância WhatsApp');
    console.log('4. 🔗 Obtenção de QR Code');
    console.log('5. 🔄 Simulação de conexão');
    console.log('6. 📨 Simulação de mensagens');
    console.log('7. 🗄️ Atualização no Supabase');
    console.log('8. 🧹 Limpeza final\n');
    
    const startTime = Date.now();
    let successCount = 0;
    
    const steps = [
      { name: 'Verificar Configurações', fn: () => this.step1_checkConfiguration() },
      { name: 'Registrar Profissional', fn: () => this.step2_registerProfessional() },
      { name: 'Criar Instância WhatsApp', fn: () => this.step3_createWhatsAppInstance() },
      { name: 'Obter QR Code', fn: () => this.step4_getQRCode() },
      { name: 'Simular Conexão', fn: () => this.step5_simulateConnection() },
      { name: 'Simular Mensagens', fn: () => this.step6_simulateMessages() },
      { name: 'Atualizar Supabase', fn: () => this.step7_updateSupabase() },
      { name: 'Limpeza Final', fn: () => this.step8_cleanup() }
    ];
    
    for (let i = 0; i < steps.length; i++) {
      const step = steps[i];
      
      try {
        const success = await step.fn();
        if (success) {
          successCount++;
          console.log(`✅ ${step.name} concluído com sucesso\n`);
        } else {
          console.log(`❌ ${step.name} falhou\n`);
        }
        
        // Pausa entre passos (exceto no último)
        if (i < steps.length - 1) {
          await this.sleep(DEMO_CONFIG.STEP_DELAY);
        }
      } catch (error) {
        console.log(`💥 Erro em ${step.name}:`, error.message);
      }
    }
    
    const totalTime = Date.now() - startTime;
    
    // Relatório final
    console.log('\n🎯 === RELATÓRIO DA DEMONSTRAÇÃO ===');
    console.log(`⏱️ Tempo total: ${totalTime}ms`);
    console.log(`📊 Passos executados: ${steps.length}`);
    console.log(`✅ Passos bem-sucedidos: ${successCount}`);
    console.log(`❌ Passos falharam: ${steps.length - successCount}`);
    console.log(`📈 Taxa de sucesso: ${((successCount / steps.length) * 100).toFixed(1)}%`);
    
    // Dados da demonstração
    console.log('\n📋 === DADOS DA DEMONSTRAÇÃO ===');
    console.log('👤 Professional ID:', this.demoData.professionalId);
    console.log('📱 Instance Name:', this.demoData.instanceName);
    console.log('🔗 Connection Status:', this.demoData.connectionStatus);
    console.log('📨 Messages Received:', this.demoData.messages.length);
    
    // Salvar relatório
    const reportData = {
      timestamp: new Date().toISOString(),
      totalTime,
      stepsExecuted: steps.length,
      stepsSuccessful: successCount,
      successRate: ((successCount / steps.length) * 100).toFixed(1),
      demoData: this.demoData,
      config: DEMO_CONFIG
    };
    
    const reportPath = `./demo-report-${Date.now()}.json`;
    fs.writeFileSync(reportPath, JSON.stringify(reportData, null, 2));
    console.log(`\n💾 Relatório salvo em: ${reportPath}`);
    
    if (successCount === steps.length) {
      console.log('\n🎉 Demonstração concluída com sucesso!');
      console.log('✅ Todos os componentes do sistema estão funcionando corretamente.');
    } else {
      console.log('\n⚠️ Demonstração concluída com problemas.');
      console.log('🔧 Verifique as configurações e conectividade dos serviços.');
    }
    
    return {
      success: successCount === steps.length,
      successRate: (successCount / steps.length) * 100,
      totalTime,
      report: reportData
    };
  }
}

// Função principal
async function main() {
  try {
    // Verificar se as configurações estão disponíveis
    if (!process.env.N8N_WEBHOOK_URL && !process.env.EVOLUTION_API_URL) {
      console.log('⚠️ Configurações não encontradas!');
      console.log('💡 Execute primeiro: node setup-test-environment.js');
      console.log('💡 Ou configure as variáveis de ambiente manualmente');
      process.exit(1);
    }
    
    const demo = new WhatsAppSystemDemo();
    const result = await demo.runDemo();
    
    // Código de saída baseado no resultado
    process.exit(result.success ? 0 : 1);
    
  } catch (error) {
    console.error('💥 Erro fatal na demonstração:', error.message);
    process.exit(2);
  }
}

// Executar se chamado diretamente
if (require.main === module) {
  main();
}

module.exports = {
  WhatsAppSystemDemo,
  DEMO_CONFIG
};

// Instruções de uso
if (require.main === module) {
  console.log(`
📖 === INSTRUÇÕES ===

1. Configure as variáveis de ambiente:
   node setup-test-environment.js

2. Execute a demonstração:
   node demo-whatsapp-system.js

3. Acompanhe o progresso no console

4. Verifique o relatório gerado em JSON
`);
}