import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeaders } from '../_shared/cors.ts'
import { N8N_CONFIG, N8N_HEADERS } from '../_shared/config.ts'

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const { instanceId, number, message, isGroup = false } = await req.json()
    
    console.log('📱 Recebida solicitação de envio WhatsApp:', { instanceId, number })
    
    // Validar dados obrigatórios
    if (!number || !message) {
      throw new Error('Número e mensagem são obrigatórios')
    }
    
    // Formatar número de telefone
    const phoneNumber = number.replace(/\D/g, '')
    if (phoneNumber.length < 10) {
      throw new Error('Número de telefone inválido')
    }
    
    const formattedPhone = phoneNumber.startsWith('55') ? phoneNumber : `55${phoneNumber}`
    
    // Buscar dados do agendamento se fornecido
    let appointmentData = null
    let professionalId = null
    
    // Se temos dados específicos do agendamento, buscar no Supabase
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || ''
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || ''
    
    if (supabaseUrl && supabaseKey) {
      const supabase = createClient(supabaseUrl, supabaseKey)
      
      // Tentar encontrar um agendamento com este telefone
      const { data: appointments } = await supabase
        .from('appointments')
        .select('*')
        .eq('client_phone', formattedPhone)
        .order('created_at', { ascending: false })
        .limit(1)
      
      if (appointments && appointments.length > 0) {
        appointmentData = appointments[0]
        professionalId = appointmentData.professional_id
      }
    }
    
    // Preparar dados para o webhook do n8n no formato esperado
    const webhookData = {
      appointment_id: appointmentData?.id || null,
      professional_id: professionalId || null,
      client_phone: formattedPhone,
      message_content: message,
      instance_id: instanceId || 'default',
      is_group: isGroup
    }
    
    // URL do webhook do n8n para confirmação
    const n8nWebhookUrl = Deno.env.get('N8N_WEBHOOK_URL') || N8N_CONFIG.WEBHOOK_URL
    const n8nApiKey = Deno.env.get('N8N_API_KEY') || N8N_CONFIG.API_KEY
    
    console.log('🔗 Chamando webhook do n8n:', n8nWebhookUrl)
    console.log('📋 Dados enviados:', webhookData)
    
    // Preparar headers de autenticação
    const authHeaders = {
      'Content-Type': 'application/json',
      'apikey': n8nApiKey
    }
    
    console.log('🔑 Headers de autenticação:', authHeaders)
    
    // Chamar o webhook do n8n com autenticação correta
    const n8nResponse = await fetch(n8nWebhookUrl, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify(webhookData)
    })
    
    if (!n8nResponse.ok) {
      const errorText = await n8nResponse.text()
      console.error('❌ Erro na resposta do n8n:', errorText)
      throw new Error(`Erro na integração n8n: ${errorText || n8nResponse.statusText}`)
    }
    
    const n8nResult = await n8nResponse.json()
    console.log('✅ Resposta do n8n:', n8nResult)
    
    return new Response(
      JSON.stringify({ 
        success: true, 
        messageId: n8nResult.messageId || null,
        message: 'Mensagem enviada com sucesso'
      }),
      { 
        headers: { 
          ...corsHeaders, 
          'Content-Type': 'application/json' 
        } 
      }
    )
    
  } catch (error) {
    console.error('❌ Erro ao processar requisição:', error)
    
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error.message || 'Erro interno do servidor'
      }),
      { 
        status: 500,
        headers: { 
          ...corsHeaders, 
          'Content-Type': 'application/json' 
        } 
      }
    )
  }
})