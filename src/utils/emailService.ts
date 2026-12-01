// Serviço de envio de emails usando SendGrid
import { toast } from '@/hooks/use-toast';

// Interface para os dados do agendamento
interface BookingEmailData {
  serviceName: string;
  professionalName: string;
  date: string;
  time: string;
  clientName: string;
  clientEmail: string;
  confirmationCode: string;
}

// Interface para os dados do SMS
interface BookingSMSData {
  professionalName: string;
  date: string;
  time: string;
  clientName: string;
  clientPhone: string;
  confirmationCode: string;
}

/**
 * Envia um email de confirmação de agendamento
 * No ambiente de produção, isso usaria a API do SendGrid
 */
export const sendConfirmationEmail = async (data: BookingEmailData): Promise<boolean> => {
  try {
    console.log('📧 Enviando email de confirmação para:', data.clientEmail);
    
    // Em produção, você usaria o código abaixo com sua chave de API do SendGrid
    /*
    const response = await fetch('https://api.sendgrid.com/v3/mail/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${import.meta.env.VITE_SENDGRID_API_KEY}`
      },
      body: JSON.stringify({
        personalizations: [
          {
            to: [{ email: data.clientEmail }],
            subject: `Confirmação de Agendamento - ${data.professionalName}`
          }
        ],
        from: { email: 'agendamentos@agendalivre.com.br', name: 'Você Agenda' },
        content: [
          {
            type: 'text/html',
            value: `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
                <h2 style="color: #4CAF50;">Agendamento Confirmado!</h2>
                <p>Olá <strong>${data.clientName}</strong>,</p>
                <p>Seu agendamento foi confirmado com sucesso.</p>
                <div style="background-color: #f9f9f9; padding: 15px; border-radius: 5px; margin: 20px 0;">
                  <p><strong>Serviço:</strong> ${data.serviceName}</p>
                  <p><strong>Profissional:</strong> ${data.professionalName}</p>
                  <p><strong>Data:</strong> ${data.date}</p>
                  <p><strong>Horário:</strong> ${data.time}</p>
                  <p><strong>Código de Confirmação:</strong> ${data.confirmationCode}</p>
                </div>
                <p>Caso precise reagendar ou cancelar, entre em contato conosco informando seu código de confirmação.</p>
                <p>Atenciosamente,<br>Equipe Você Agenda</p>
              </div>
            `
          }
        ]
      })
    });
    
    if (!response.ok) {
      throw new Error(`Erro ao enviar email: ${response.status}`);
    }
    
    return true;
    */
    
    // Simulação de envio bem-sucedido para ambiente de desenvolvimento
    console.log('📧 Email de confirmação simulado:', {
      to: data.clientEmail,
      subject: `Confirmação de Agendamento - ${data.professionalName}`,
      content: `Agendamento confirmado para ${data.serviceName} com ${data.professionalName} em ${data.date} às ${data.time}. Código: ${data.confirmationCode}`
    });
    
    return true;
  } catch (error) {
    console.error('❌ Erro ao enviar email de confirmação:', error);
    toast({
      title: 'Erro ao enviar email',
      description: 'Não foi possível enviar o email de confirmação.',
      variant: 'destructive'
    });
    return false;
  }
};

/**
 * Envia um SMS de confirmação de agendamento
 * No ambiente de produção, isso usaria a API do Twilio ou similar
 */
export const sendConfirmationSMS = async (data: BookingSMSData): Promise<boolean> => {
  try {
    console.log('📱 Enviando SMS de confirmação para:', data.clientPhone);
    
    // Em produção, você usaria o código abaixo com suas credenciais do Twilio
    /*
    const accountSid = import.meta.env.VITE_TWILIO_ACCOUNT_SID;
    const authToken = import.meta.env.VITE_TWILIO_AUTH_TOKEN;
    const twilioNumber = import.meta.env.VITE_TWILIO_PHONE_NUMBER;
    
    const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': 'Basic ' + btoa(`${accountSid}:${authToken}`)
      },
      body: new URLSearchParams({
        To: data.clientPhone,
        From: twilioNumber,
        Body: `Você Agenda: Olá ${data.clientName}! Seu agendamento com ${data.professionalName} está confirmado para ${data.date} às ${data.time}. Código: ${data.confirmationCode}`
      }).toString()
    });
    
    if (!response.ok) {
      throw new Error(`Erro ao enviar SMS: ${response.status}`);
    }
    
    return true;
    */
    
    // Simulação de envio bem-sucedido para ambiente de desenvolvimento
    console.log('📱 SMS de confirmação simulado:', {
      to: data.clientPhone,
      content: `Você Agenda: Olá ${data.clientName}! Seu agendamento com ${data.professionalName} está confirmado para ${data.date} às ${data.time}. Código: ${data.confirmationCode}`
    });
    
    return true;
  } catch (error) {
    console.error('❌ Erro ao enviar SMS de confirmação:', error);
    toast({
      title: 'Erro ao enviar SMS',
      description: 'Não foi possível enviar o SMS de confirmação.',
      variant: 'destructive'
    });
    return false;
  }
};
