
interface WhatsAppMessage {
  phone: string;
  message: string;
  instanceId?: string;
  isGroup?: boolean;
}

interface BookingData {
  clientName: string;
  clientPhone: string;
  service: string;
  date: string;
  time: string;
  paymentLink?: string;
}

export const evolutionApi = {
  sendConfirmationMessage: async (booking: BookingData, instanceId?: string): Promise<string | null> => {
    try {
      console.log('🔄 Enviando mensagem de confirmação...', { booking, instanceId });
      
      const message = formatConfirmationMessage(booking);
      
      const response = await fetch('https://dxurcwpunwrzispdckdh.supabase.co/functions/v1/send-whatsapp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          instanceId: instanceId || 'default',
          number: booking.clientPhone,
          message,
          bookingId: null
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || 'Falha ao enviar mensagem');
      }
      
      const result = await response.json();
      console.log('✅ Mensagem enviada com sucesso:', result);
      return result.messageId || null;
    } catch (error) {
      console.error('❌ Erro ao enviar confirmação:', error);
      return null;
    }
  },

  sendReminderMessage: async (booking: BookingData, instanceId?: string): Promise<string | null> => {
    try {
      const message = formatReminderMessage(booking);
      
      const response = await fetch('https://dxurcwpunwrzispdckdh.supabase.co/functions/v1/send-whatsapp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          instanceId: instanceId || 'default',
          number: booking.clientPhone,
          message
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || 'Falha ao enviar lembrete');
      }
      
      const data = await response.json();
      return data.messageId || null;
    } catch (error) {
      console.error('❌ Erro ao enviar lembrete:', error);
      return null;
    }
  },

  testConnection: async (instanceId: string): Promise<boolean> => {
    try {
      console.log('🔍 Testando conexão Evolution API...', instanceId);
      
      // Importar EvolutionApiProxy dinamicamente para evitar dependência circular
      const { EvolutionApiProxy } = await import('./evolutionApiProxy');
      
      // Verificar se a instância existe na Evolution API
      const instanceExists = await EvolutionApiProxy.instanceExists(instanceId);
      
      if (!instanceExists) {
        console.log('❌ Instância não encontrada na Evolution API');
        return false;
      }
      
      // Verificar o status da conexão
      const connectionStatus = await EvolutionApiProxy.checkConnectionStatus(instanceId);
      console.log('📊 Status da conexão:', connectionStatus);
      
      // Considerar conectado se o status for 'open' ou 'connecting'
      const isConnected = connectionStatus && (
        connectionStatus.state === 'open' || 
        connectionStatus.status === 'open' ||
        connectionStatus.connectionStatus === 'open'
      );
      
      console.log(`${isConnected ? '✅' : '❌'} Conexão ${isConnected ? 'estabelecida' : 'não estabelecida'}`);
      return isConnected;
    } catch (error) {
      console.error('❌ Erro ao testar conexão:', error);
      return false;
    }
  },
  
  // Nova função para enviar mensagens via WhatsApp usando Evolution API diretamente
  sendWhatsAppMessage: async (message: WhatsAppMessage): Promise<{success: boolean, messageId?: string, error?: string}> => {
    try {
      console.log('📱 Enviando mensagem WhatsApp...', { phone: message.phone });
      
      // Formatar o número de telefone (remover caracteres não numéricos)
      const phoneNumber = message.phone.replace(/\D/g, '');
      
      // Verificar se o número tem o formato correto
      if (phoneNumber.length < 10) {
        throw new Error('Número de telefone inválido: ' + message.phone);
      }
      
      // Adicionar código do país se não estiver presente
      const formattedPhone = phoneNumber.startsWith('55') ? phoneNumber : `55${phoneNumber}`;
      
      // Importar EvolutionApiProxy dinamicamente
      const { EvolutionApiProxy } = await import('./evolutionApiProxy');
      
      // Verificar se a instância existe
      const instanceId = message.instanceId || 'default';
      const instanceExists = await EvolutionApiProxy.instanceExists(instanceId);
      
      if (!instanceExists) {
        throw new Error(`Instância ${instanceId} não encontrada na Evolution API`);
      }
      
      // Enviar mensagem usando a Evolution API diretamente
      const messageData = {
        number: formattedPhone,
        text: message.message
      };
      
      const result = await EvolutionApiProxy.request(
        `/message/sendText/${instanceId}`,
        'POST',
        messageData
      );
      
      console.log('✅ Mensagem WhatsApp enviada com sucesso:', result);
      
      // Extrair messageId do resultado com verificação de tipo
      let messageId = null;
      if (result && typeof result === 'object') {
        const resultObj = result as any;
        messageId = resultObj.messageId || resultObj.id || resultObj.key?.id || null;
      }
      
      return { 
        success: true, 
        messageId 
      };
    } catch (error) {
      console.error('❌ Erro ao enviar mensagem WhatsApp:', error);
      return { 
        success: false, 
        error: error.message || 'Erro desconhecido ao enviar WhatsApp' 
      };
    }
  }
};

const formatConfirmationMessage = (booking: BookingData): string => {
  let message = `🎉 *Agendamento Confirmado!*\n\n`;
  message += `📅 *Data:* ${booking.date}\n`;
  message += `⏰ *Horário:* ${booking.time}\n`;
  message += `💼 *Serviço:* ${booking.service}\n`;
  message += `👤 *Cliente:* ${booking.clientName}\n\n`;
  
  if (booking.paymentLink) {
    message += `💳 *Pagamento Pendente*\n`;
    message += `Para confirmar definitivamente, realize o pagamento:\n${booking.paymentLink}\n\n`;
  }
  
  message += `✅ Seu agendamento foi registrado com sucesso!\n`;
  message += `📱 Em caso de dúvidas, responda esta mensagem.`;
  
  return message;
};

const formatReminderMessage = (booking: BookingData): string => {
  let message = `⏰ *Lembrete de Agendamento*\n\n`;
  message += `Olá ${booking.clientName}!\n\n`;
  message += `📅 Você tem um agendamento hoje:\n`;
  message += `⏰ *Horário:* ${booking.time}\n`;
  message += `💼 *Serviço:* ${booking.service}\n\n`;
  message += `✅ Confirme sua presença respondendo "OK"\n`;
  message += `❌ Para cancelar, responda "CANCELAR"`;
  
  return message;
};
