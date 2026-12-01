require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { createClient } = require('@supabase/supabase-js');
const { ReminderScheduler } = require('./src/services/reminder/ReminderScheduler.cjs');

const app = express();
const PORT = process.env.PORT || 3000;

// Configuração de Segurança (Blindagem)
// Trust Proxy: Necessário para estar atrás de proxies como Nginx/Cloudflare
app.set('trust proxy', 1);

// Rate Limiting: Limita requisições repetidas para evitar brute-force/DDoS
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 300, // Limite de 300 requisições por IP por janela
  standardHeaders: true,
  legacyHeaders: false,
  message: 'Muitas requisições deste IP, tente novamente mais tarde.'
});

// Aplicar Rate Limiting globalmente
app.use(limiter);

// Helmet: Adiciona headers de segurança HTTP
app.use(helmet({
  contentSecurityPolicy: false, // Desabilitado para não conflitar com a config do Vite/Frontend
  crossOriginEmbedderPolicy: false
}));

// Iniciar Scheduler de Lembretes
const scheduler = new ReminderScheduler();
scheduler.start().catch(err => console.error('Falha ao iniciar Scheduler:', err));

// Configuração do Supabase
const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Middleware de logging
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  if (req.body && Object.keys(req.body).length > 0) {
    console.log('Body:', JSON.stringify(req.body, null, 2));
  }
  next();
});

// Endpoint para receber webhooks da Evolution API
app.post('/api/evolution-api/connection-status/:instanceName', async (req, res) => {
  try {
    const { instanceName } = req.params;
    const webhookData = req.body;
    
    console.log(`📡 Webhook recebido para instância: ${instanceName}`);
    console.log('Dados do webhook:', JSON.stringify(webhookData, null, 2));
    
    // Processar diferentes tipos de eventos
    const { event, data } = webhookData;
    
    switch (event) {
      case 'qrcode.updated':
        await handleQRCodeUpdate(instanceName, data);
        break;
      case 'connection.update':
        await handleConnectionUpdate(instanceName, data);
        break;
      case 'messages.upsert':
        await handleMessageUpsert(instanceName, data);
        break;
      default:
        console.log(`Evento não tratado: ${event}`);
    }
    
    // Log do evento no banco de dados
    await logWebhookEvent(instanceName, event, webhookData);
    
    res.status(200).json({ 
      success: true, 
      message: 'Webhook processado com sucesso',
      instanceName,
      event
    });
    
  } catch (error) {
    console.error('❌ Erro ao processar webhook:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// Função para tratar atualização de QR Code
async function handleQRCodeUpdate(instanceName, data) {
  try {
    console.log(`🔄 Atualizando QR Code para instância: ${instanceName}`);
    
    // Atualizar QR Code na tabela whatsapp_connection
    const { error } = await supabase
      .from('whatsapp_connection')
      .update({ 
        qr_code: data.qrcode || data.qr,
        status: 'qr_code',
        updated_at: new Date().toISOString()
      })
      .eq('instance_name', instanceName);
    
    if (error) {
      console.error('Erro ao atualizar QR Code:', error);
    } else {
      console.log('✅ QR Code atualizado com sucesso');
    }
  } catch (error) {
    console.error('Erro em handleQRCodeUpdate:', error);
  }
}

// Função para tratar atualização de conexão
async function handleConnectionUpdate(instanceName, data) {
  try {
    console.log(`🔗 Atualizando status de conexão para instância: ${instanceName}`);
    
    const rawStatus = data.state || data.status;
    const phoneNumber = data.phoneNumber || data.phone;
    
    // Mapear status da Evolution API para o formato do banco
    let status = rawStatus;
    if (rawStatus === 'open') {
      status = 'connected';
    } else if (rawStatus === 'close') {
      status = 'disconnected';
    }
    
    console.log(`📱 Mapeando status: ${rawStatus} → ${status}`);
    
    // Atualizar status na tabela whatsapp_connection
    const updateData = {
      status: status,
      phone_connected: status === 'connected',
      updated_at: new Date().toISOString()
    };
    
    if (phoneNumber) {
      updateData.phone_number = phoneNumber;
      updateData.last_connected_at = new Date().toISOString();
    }
    
    // Se conectado, limpar QR code
    if (status === 'connected') {
      updateData.qr_code = null;
    }
    
    const { error } = await supabase
      .from('whatsapp_connection')
      .update(updateData)
      .eq('instance_name', instanceName);
    
    if (error) {
      console.error('Erro ao atualizar status de conexão:', error);
    } else {
      console.log(`✅ Status de conexão atualizado: ${status}`);
    }
  } catch (error) {
    console.error('Erro em handleConnectionUpdate:', error);
  }
}

// Função para tratar mensagens recebidas
async function handleMessageUpsert(instanceName, data) {
  try {
    console.log(`💬 Nova mensagem para instância: ${instanceName}`);
    
    // Aqui você pode implementar lógica para processar mensagens recebidas
    // Por exemplo, responder automaticamente a confirmações de agendamento
    
    const messages = data.messages || [data];
    
    for (const message of messages) {
      if (message.key && !message.key.fromMe) {
        console.log('Mensagem recebida:', message.message?.conversation || message.message?.extendedTextMessage?.text);
        
        // Implementar lógica de resposta automática aqui se necessário
      }
    }
  } catch (error) {
    console.error('Erro em handleMessageUpsert:', error);
  }
}

// Função para registrar eventos no banco
async function logWebhookEvent(instanceName, event, data) {
  try {
    const { error } = await supabase
      .from('automation_logs')
      .insert({
        instance_name: instanceName,
        event_type: `webhook_${event}`,
        event_data: data,
        status: 'success',
        created_at: new Date().toISOString()
      });
    
    if (error) {
      console.error('Erro ao registrar log:', error);
    }
  } catch (error) {
    console.error('Erro em logWebhookEvent:', error);
  }
}

// Endpoint de health check
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    service: 'Agenda Livre API Server'
  });
});

// Endpoint para testar conexão com Supabase
app.get('/api/test-db', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('whatsapp_connection')
      .select('count')
      .limit(1);
    
    if (error) {
      throw error;
    }
    
    res.json({ 
      status: 'ok', 
      message: 'Conexão com Supabase funcionando',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({ 
      status: 'error', 
      message: 'Erro na conexão com Supabase',
      error: error.message
    });
  }
});

// Servir arquivos estáticos do frontend (pasta dist)
const path = require('path');
app.use(express.static(path.join(__dirname, 'dist')));

// Fallback para SPA (Single Page Application) - Redirecionar todas as outras rotas para index.html
app.use((req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

// Iniciar servidor
const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Servidor API rodando na porta ${PORT}`);
  console.log(`📡 Webhook endpoint: http://localhost:${PORT}/api/evolution-api/connection-status/:instanceName`);
  console.log(`🏥 Health check: http://localhost:${PORT}/api/health`);
  console.log(`🔍 Test DB: http://localhost:${PORT}/api/test-db`);
});

server.on('error', (error) => {
  console.error('❌ Erro ao iniciar servidor:', error);
  process.exit(1);
});

// Tratamento de erros não capturados
process.on('uncaughtException', (error) => {
  console.error('Erro não capturado:', error);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Promise rejeitada não tratada:', reason);
});