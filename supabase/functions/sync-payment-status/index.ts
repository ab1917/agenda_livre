// Supabase Edge Function para sincronizar status de pagamento
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.38.4';

// Tipos
type PaymentStatus = 'pending' | 'paid' | 'failed' | 'cancelled' | 'refunded';

// Função para enviar notificação por email
async function sendEmailNotification(
  supabase: any,
  appointmentId: string,
  status: PaymentStatus
): Promise<boolean> {
  try {
    // Buscar dados do agendamento
    const { data: appointment, error: appointmentError } = await supabase
      .from('appointments')
      .select(`
        id,
        client_name,
        client_email,
        appointment_date,
        appointment_time,
        professional_id,
        service_id,
        professionals (
          name,
          email
        ),
        services (
          name,
          price
        )
      `)
      .eq('id', appointmentId)
      .single();
      
    if (appointmentError) {
      console.error('Erro ao buscar agendamento:', appointmentError);
      return false;
    }
    
    // Preparar dados para o email
    const emailData = {
      clientName: appointment.client_name,
      professionalName: appointment.professionals.name,
      serviceName: appointment.services.name,
      date: new Date(appointment.appointment_date).toLocaleDateString('pt-BR'),
      time: appointment.appointment_time,
      status: status === 'paid' ? 'confirmado' : status === 'failed' ? 'falhou' : 'cancelado'
    };
    
    // Enviar email para o cliente
    const { error: clientEmailError } = await supabase.functions.invoke('send-email', {
      body: {
        to: appointment.client_email,
        subject: `Pagamento ${emailData.status} - ${emailData.serviceName}`,
        template: 'payment-status',
        data: emailData
      }
    });
    
    if (clientEmailError) {
      console.error('Erro ao enviar email para cliente:', clientEmailError);
    }
    
    // Enviar email para o profissional
    const { error: professionalEmailError } = await supabase.functions.invoke('send-email', {
      body: {
        to: appointment.professionals.email,
        subject: `Pagamento ${emailData.status} - Agendamento de ${appointment.client_name}`,
        template: 'payment-status-professional',
        data: {
          ...emailData,
          price: appointment.services.price
        }
      }
    });
    
    if (professionalEmailError) {
      console.error('Erro ao enviar email para profissional:', professionalEmailError);
    }
    
    return !clientEmailError && !professionalEmailError;
  } catch (error) {
    console.error('Erro ao enviar notificação por email:', error);
    return false;
  }
}

// Função para enviar notificação por WhatsApp
async function sendWhatsAppNotification(
  supabase: any,
  appointmentId: string,
  status: PaymentStatus
): Promise<boolean> {
  try {
    // Buscar dados do agendamento
    const { data: appointment, error: appointmentError } = await supabase
      .from('appointments')
      .select(`
        id,
        client_name,
        client_phone,
        appointment_date,
        appointment_time,
        professional_id,
        service_id,
        professionals (
          name,
          evolution_instance_id
        ),
        services (
          name,
          price
        )
      `)
      .eq('id', appointmentId)
      .single();
      
    if (appointmentError) {
      console.error('Erro ao buscar agendamento:', appointmentError);
      return false;
    }
    
    // Verificar se o profissional tem WhatsApp configurado
    if (!appointment.professionals.evolution_instance_id) {
      console.log('Profissional não tem WhatsApp configurado');
      return false;
    }
    
    // Preparar dados para o WhatsApp
    const whatsappData = {
      instanceName: appointment.professionals.evolution_instance_id,
      professionalName: appointment.professionals.name,
      clientName: appointment.client_name,
      clientPhone: appointment.client_phone,
      serviceName: appointment.services.name,
      date: new Date(appointment.appointment_date).toLocaleDateString('pt-BR'),
      time: appointment.appointment_time,
      status: status === 'paid' ? 'confirmado' : status === 'failed' ? 'falhou' : 'cancelado',
      price: appointment.services.price
    };
    
    // Enviar WhatsApp
    const { error: whatsappError } = await supabase.functions.invoke('send-whatsapp', {
      body: {
        ...whatsappData,
        template: 'payment-status'
      }
    });
    
    if (whatsappError) {
      console.error('Erro ao enviar WhatsApp:', whatsappError);
      return false;
    }
    
    return true;
  } catch (error) {
    console.error('Erro ao enviar notificação por WhatsApp:', error);
    return false;
  }
}

// Função principal
serve(async (req: Request) => {
  try {
    // Inicializar cliente Supabase
    const supabaseUrl = Deno.env.get('SUPABASE_URL') as string;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') as string;
    const supabase = createClient(supabaseUrl, supabaseKey);
    
    // Verificar método
    if (req.method !== 'POST') {
      return new Response(
        JSON.stringify({ success: false, message: 'Método não permitido' }),
        { status: 405, headers: { 'Content-Type': 'application/json' } }
      );
    }
    
    // Ler corpo da requisição
    const { paymentId } = await req.json();
    
    if (!paymentId) {
      return new Response(
        JSON.stringify({ success: false, message: 'ID do pagamento não especificado' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }
    
    // Buscar pagamento
    const { data: payment, error: paymentError } = await supabase
      .from('payments')
      .select('id, appointment_id, status')
      .eq('id', paymentId)
      .single();
      
    if (paymentError) {
      return new Response(
        JSON.stringify({ success: false, message: `Pagamento não encontrado: ${paymentError.message}` }),
        { status: 404, headers: { 'Content-Type': 'application/json' } }
      );
    }
    
    // Verificar se há agendamento associado
    if (!payment.appointment_id) {
      return new Response(
        JSON.stringify({ success: false, message: 'Pagamento não está associado a um agendamento' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }
    
    // Atualizar status do agendamento
    let appointmentStatus = 'pending';
    let paymentStatus = 'pending';
    
    switch (payment.status) {
      case 'paid':
        appointmentStatus = 'confirmed';
        paymentStatus = 'paid';
        break;
      case 'failed':
      case 'cancelled':
        appointmentStatus = 'pending';
        paymentStatus = payment.status;
        break;
      default:
        appointmentStatus = 'pending';
        paymentStatus = 'pending';
    }
    
    const { error: updateError } = await supabase
      .from('appointments')
      .update({
        status: appointmentStatus,
        payment_status: paymentStatus,
        updated_at: new Date().toISOString()
      })
      .eq('id', payment.appointment_id);
      
    if (updateError) {
      return new Response(
        JSON.stringify({ success: false, message: `Erro ao atualizar agendamento: ${updateError.message}` }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }
    
    // Enviar notificações
    const emailSent = await sendEmailNotification(supabase, payment.appointment_id, payment.status);
    const whatsappSent = await sendWhatsAppNotification(supabase, payment.appointment_id, payment.status);
    
    return new Response(
      JSON.stringify({
        success: true,
        message: `Status do agendamento atualizado para ${appointmentStatus}`,
        notifications: {
          email: emailSent,
          whatsapp: whatsappSent
        }
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Erro ao sincronizar status de pagamento:', error);
    
    return new Response(
      JSON.stringify({ success: false, message: `Erro interno: ${error.message}` }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
});