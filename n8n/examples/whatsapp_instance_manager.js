/**
 * WhatsApp Instance Manager - Evolution API v2.3.0
 * 
 * Este arquivo demonstra como:
 * 1. Criar instâncias WhatsApp usando o workflow N8N
 * 2. Processar webhooks recebidos da Evolution API
 * 3. Gerenciar o ciclo de vida das instâncias
 */

const axios = require('axios');
const express = require('express');
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

// Configurações
const N8N_WEBHOOK_URL = process.env.N8N_WEBHOOK_URL || 'https://agendalivre.com/api/n8n/create-whatsapp-instance';
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY;

// Cliente Supabase
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Express app para receber webhooks
const app = express();
app.use(express.json());

/**
 * 1. CRIAR INSTÂNCIA WHATSAPP
 * 
 * Função para criar uma nova instância WhatsApp usando o workflow N8N
 */
async function createWhatsAppInstance(professionalId, instanceName = null) {
  try {
    console.log('🚀 Criando instância WhatsApp...');
    console.log('👤 Professional ID:', professionalId);
    
    // Gerar nome da instância se não fornecido
    const finalInstanceName = instanceName || `prof_${professionalId.replace(/-/g, '_')}`;
    console.log('🏷️ Instance Name:', finalInstanceName);
    
    // Chamar o webhook do N8N
    const response = await axios.post(N8N_WEBHOOK_URL, {
      professional_id: professionalId,
      instance_name: finalInstanceName
    }, {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.N8N_API_KEY}` // Se necessário
      },
      timeout: 30000 // 30 segundos
    });
    
    console.log('✅ Instância criada com sucesso!');
    console.log('📋 Resposta:', response.data);
    
    return {
      success: true,
      data: response.data
    };
    
  } catch (error) {
    console.error('❌ Erro ao criar instância:', error.message);
    
    if (error.response) {
      console.error('📄 Resposta do servidor:', error.response.data);
      return {
        success: false,
        error: error.response.data
      };
    }
    
    return {
      success: false,
      error: { message: error.message }
    };
  }
}

/**
 * 2. PROCESSAR WEBHOOKS DA EVOLUTION API
 * 
 * Endpoint para receber webhooks da Evolution API
 */
app.post('/api/evolution-api/connection-status/:instanceName', async (req, res) => {
  try {
    const { instanceName } = req.params;
    const payload = req.body;
    
    console.log('📨 Webhook recebido:');
    console.log('🏷️ Instance:', instanceName);
    console.log('📋 Payload:', JSON.stringify(payload, null, 2));
    
    // Validar payload
    if (!payload.event || !payload.data) {
      console.warn('⚠️ Payload inválido - faltando event ou data');
      return res.status(400).json({ error: 'Payload inválido' });
    }
    
    // Processar diferentes tipos de eventos
    await processWebhookEvent(instanceName, payload);
    
    res.status(200).json({ 
      success: true, 
      message: 'Webhook processado com sucesso' 
    });
    
  } catch (error) {
    console.error('❌ Erro ao processar webhook:', error.message);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

/**
 * Processar eventos do webhook
 */
async function processWebhookEvent(instanceName, payload) {
  const { event, data } = payload;
  
  console.log(`🔄 Processando evento: ${event}`);
  
  switch (event) {
    case 'qrcode':
      await handleQRCodeEvent(instanceName, data);
      break;
      
    case 'CONNECTION_UPDATE':
    case 'state_change':
      await handleConnectionUpdate(instanceName, data);
      break;
      
    case 'message':
      await handleIncomingMessage(instanceName, data);
      break;
      
    case 'message_ack':
      await handleMessageAck(instanceName, data);
      break;
      
    case 'disconnected':
      await handleDisconnection(instanceName, data);
      break;
      
    default:
      console.log(`ℹ️ Evento não tratado: ${event}`);
      await logAutomationEvent(instanceName, event, 'info', `Evento não tratado: ${event}`);
  }
}

/**
 * Tratar evento de QR Code
 */
async function handleQRCodeEvent(instanceName, data) {
  try {
    console.log('📱 Processando QR Code...');
    
    // Atualizar status e QR code no banco
    const { error } = await supabase
      .from('whatsapp_connection')
      .update({
        status: 'qr_ready',
        qr_code: data.qrcode || data.qr,
        updated_at: new Date().toISOString()
      })
      .eq('instance_name', instanceName);
    
    if (error) {
      throw new Error(`Erro ao atualizar QR Code: ${error.message}`);
    }
    
    console.log('✅ QR Code atualizado no banco');
    await logAutomationEvent(instanceName, 'qrcode', 'success', 'QR Code gerado e salvo');
    
  } catch (error) {
    console.error('❌ Erro ao processar QR Code:', error.message);
    await logAutomationEvent(instanceName, 'qrcode', 'error', error.message);
  }
}

/**
 * Tratar atualização de conexão
 */
async function handleConnectionUpdate(instanceName, data) {
  try {
    console.log('🔗 Processando atualização de conexão...');
    
    let status = 'unknown';
    let phoneNumber = null;
    
    // Mapear status da Evolution API para nosso sistema
    if (data.state === 'open' || data.status === 'connected') {
      status = 'connected';
      phoneNumber = data.phoneNumber || data.phone;
    } else if (data.state === 'close' || data.status === 'disconnected') {
      status = 'disconnected';
    } else if (data.state === 'connecting') {
      status = 'connecting';
    }
    
    // Atualizar no banco
    const updateData = {
      status: status,
      updated_at: new Date().toISOString()
    };
    
    if (phoneNumber) {
      updateData.phone_number = phoneNumber;
    }
    
    const { error } = await supabase
      .from('whatsapp_connection')
      .update(updateData)
      .eq('instance_name', instanceName);
    
    if (error) {
      throw new Error(`Erro ao atualizar conexão: ${error.message}`);
    }
    
    console.log(`✅ Status atualizado para: ${status}`);
    await logAutomationEvent(instanceName, 'connection_update', 'success', `Status: ${status}`);
    
  } catch (error) {
    console.error('❌ Erro ao processar atualização de conexão:', error.message);
    await logAutomationEvent(instanceName, 'connection_update', 'error', error.message);
  }
}

/**
 * Tratar mensagem recebida
 */
async function handleIncomingMessage(instanceName, data) {
  try {
    console.log('💬 Processando mensagem recebida...');
    
    // Salvar interação no banco
    const { error } = await supabase
      .from('whatsapp_interactions')
      .insert({
        message_id: data.key?.id || data.id,
        message_type: data.messageType || 'text',
        message_content: data.message?.conversation || data.text || JSON.stringify(data),
        response_action: null,
        processed: false,
        created_at: new Date().toISOString()
      });
    
    if (error) {
      throw new Error(`Erro ao salvar mensagem: ${error.message}`);
    }
    
    console.log('✅ Mensagem salva no banco');
    await logAutomationEvent(instanceName, 'message_received', 'success', 'Mensagem processada');
    
    // Aqui você pode adicionar lógica para resposta automática
    // await processAutoResponse(instanceName, data);
    
  } catch (error) {
    console.error('❌ Erro ao processar mensagem:', error.message);
    await logAutomationEvent(instanceName, 'message_received', 'error', error.message);
  }
}

/**
 * Tratar confirmação de mensagem
 */
async function handleMessageAck(instanceName, data) {
  try {
    console.log('✓ Processando confirmação de mensagem...');
    
    // Atualizar status da mensagem se necessário
    await logAutomationEvent(instanceName, 'message_ack', 'info', `Status: ${data.ack || data.status}`);
    
  } catch (error) {
    console.error('❌ Erro ao processar confirmação:', error.message);
  }
}

/**
 * Tratar desconexão
 */
async function handleDisconnection(instanceName, data) {
  try {
    console.log('🔌 Processando desconexão...');
    
    // Atualizar status no banco
    const { error } = await supabase
      .from('whatsapp_connection')
      .update({
        status: 'disconnected',
        updated_at: new Date().toISOString()
      })
      .eq('instance_name', instanceName);
    
    if (error) {
      throw new Error(`Erro ao atualizar desconexão: ${error.message}`);
    }
    
    console.log('✅ Desconexão registrada');
    await logAutomationEvent(instanceName, 'disconnected', 'warning', 'Instância desconectada');
    
  } catch (error) {
    console.error('❌ Erro ao processar desconexão:', error.message);
  }
}

/**
 * Registrar evento de automação
 */
async function logAutomationEvent(instanceName, actionType, status, message) {
  try {
    await supabase
      .from('automation_logs')
      .insert({
        action_type: actionType,
        status: status,
        message_content: message,
        created_at: new Date().toISOString()
      });
  } catch (error) {
    console.error('❌ Erro ao registrar log:', error.message);
  }
}

/**
 * 3. FUNÇÕES UTILITÁRIAS
 */

/**
 * Listar todas as instâncias
 */
async function listInstances() {
  try {
    const { data, error } = await supabase
      .from('whatsapp_connection')
      .select(`
        *,
        professionals (
          name,
          email
        )
      `);
    
    if (error) throw error;
    
    return data;
  } catch (error) {
    console.error('❌ Erro ao listar instâncias:', error.message);
    return [];
  }
}

/**
 * Deletar instância
 */
async function deleteInstance(instanceName) {
  try {
    // Deletar do banco
    const { error } = await supabase
      .from('whatsapp_connection')
      .delete()
      .eq('instance_name', instanceName);
    
    if (error) throw error;
    
    console.log(`✅ Instância ${instanceName} deletada do banco`);
    return true;
  } catch (error) {
    console.error('❌ Erro ao deletar instância:', error.message);
    return false;
  }
}

/**
 * 4. EXEMPLOS DE USO
 */

// Exemplo: Criar instância para um profissional
async function exemploCrearInstancia() {
  const professionalId = 'cfa132bd-c693-44ab-9ea0-f9bcb715cdcd';
  const resultado = await createWhatsAppInstance(professionalId);
  
  if (resultado.success) {
    console.log('🎉 Instância criada:', resultado.data);
  } else {
    console.log('❌ Falha na criação:', resultado.error);
  }
}

// Exemplo: Listar instâncias
async function exemploListarInstancias() {
  const instancias = await listInstances();
  console.log('📋 Instâncias encontradas:', instancias.length);
  instancias.forEach(inst => {
    console.log(`- ${inst.instance_name}: ${inst.status}`);
  });
}

// Iniciar servidor
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Servidor rodando na porta ${PORT}`);
  console.log(`📡 Webhook endpoint: http://localhost:${PORT}/api/evolution-api/connection-status/:instanceName`);
});

// Exportar funções para uso em outros módulos
module.exports = {
  createWhatsAppInstance,
  listInstances,
  deleteInstance,
  processWebhookEvent
};

// Executar exemplos se este arquivo for executado diretamente
if (require.main === module) {
  console.log('🔧 Executando exemplos...');
  // exemploCrearInstancia();
  // exemploListarInstancias();
}