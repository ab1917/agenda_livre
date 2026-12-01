// Serviço de envio de mensagens via WhatsApp usando Evolution API
import { toast } from '@/hooks/use-toast';
import { evolutionApi } from '@/utils/evolutionApi';
import { canSendWhatsAppMessage } from '@/middleware/serviceBlockingMiddleware';

// Interface para os dados do agendamento para WhatsApp
interface BookingWhatsAppData {
  professionalName: string;
  serviceName: string;
  date: string;
  time: string;
  clientName: string;
  clientPhone: string;
  confirmationCode: string;
}

/**
 * Envia uma mensagem de confirmação de agendamento via WhatsApp
 * Utiliza a Evolution API integrada com n8n
 * Verifica se o usuário tem permissão para enviar mensagens
 */
export const sendWhatsAppConfirmation = async (
  data: BookingWhatsAppData, 
  userId?: string
): Promise<boolean> => {
  try {
    // Verificar se o usuário pode enviar mensagens WhatsApp
    if (userId) {
      const canSend = await canSendWhatsAppMessage(userId);
      if (!canSend) {
        console.log('🚫 Envio de WhatsApp bloqueado para usuário:', userId);
        return false;
      }
    }
    
    console.log('📱 Enviando WhatsApp para:', data.clientPhone);
    
    // Formatar o número de telefone (remover caracteres não numéricos)
    const phoneNumber = data.clientPhone.replace(/\D/g, '');
    
    // Verificar se o número tem o formato correto
    if (phoneNumber.length < 10) {
      console.error('❌ Número de telefone inválido:', data.clientPhone);
      return false;
    }
    
    // Adicionar código do país se não estiver presente
    const formattedPhone = phoneNumber.startsWith('55') ? phoneNumber : `55${phoneNumber}`;
    
    // Construir a mensagem de confirmação
    const message = `*Você Agenda - Confirmação de Agendamento*

Olá ${data.clientName}! 

Seu agendamento foi confirmado com sucesso.

*Detalhes do Agendamento:*
📅 *Data:* ${data.date}
🕒 *Horário:* ${data.time}
👨‍⚕️ *Profissional:* ${data.professionalName}
💼 *Serviço:* ${data.serviceName}
🔢 *Código de Confirmação:* ${data.confirmationCode}

Caso precise reagendar ou cancelar, entre em contato conosco informando seu código de confirmação.

Agradecemos pela preferência!`;

    // Chamar a Evolution API para enviar a mensagem
    const response = await evolutionApi.sendWhatsAppMessage({
      phone: formattedPhone,
      message: message,
      isGroup: false
    });
    
    console.log('✅ Resposta da Evolution API:', response);
    
    if (response && response.success) {
      console.log('✅ WhatsApp enviado com sucesso!');
      return true;
    } else {
      throw new Error('Falha ao enviar mensagem: ' + (response?.error || 'Erro desconhecido'));
    }
  } catch (error) {
    console.error('❌ Erro ao enviar WhatsApp:', error);
    toast({
      title: 'Erro ao enviar WhatsApp',
      description: 'Não foi possível enviar a confirmação via WhatsApp.',
      variant: 'destructive'
    });
    return false;
  }
};
