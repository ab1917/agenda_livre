import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeaders } from '../_shared/cors.ts'
import { N8N_CONFIG, N8N_HEADERS } from '../_shared/config.ts'

Deno.serve(async (req) => {
  // Handle CORS
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { appointment_id, action, client_phone, new_date, new_time } = await req.json()

    console.log('🔧 Recebida solicitação de gerenciamento:', {
      appointment_id,
      action,
      client_phone,
      new_date,
      new_time
    })

    // Validação dos dados obrigatórios
    if (!appointment_id) {
      throw new Error('appointment_id é obrigatório')
    }

    if (!action) {
      throw new Error('action é obrigatório (cancel, reschedule)')
    }

    if (!client_phone) {
      throw new Error('client_phone é obrigatório')
    }

    // Validar ação
    const validActions = ['cancel', 'reschedule']
    if (!validActions.includes(action)) {
      throw new Error('action deve ser: cancel ou reschedule')
    }

    // Validar dados específicos para reagendamento
    if (action === 'reschedule') {
      if (!new_date) {
        throw new Error('new_date é obrigatório para reagendamento')
      }
      
      if (!new_time) {
        throw new Error('new_time é obrigatório para reagendamento')
      }
      
      // Validar formato da nova data
      const dateRegex = /^\d{4}-\d{2}-\d{2}$/
      if (!dateRegex.test(new_date)) {
        throw new Error('new_date deve estar no formato YYYY-MM-DD')
      }
      
      // Validar formato do novo horário
      const timeRegex = /^\d{2}:\d{2}$/
      if (!timeRegex.test(new_time)) {
        throw new Error('new_time deve estar no formato HH:MM')
      }
    }

    // Normalizar número de telefone
    let phone = client_phone.toString().replace(/\D/g, '')

    // Adicionar código do país se não estiver presente
    if (phone.length === 11 && phone.startsWith('11')) {
      phone = '55' + phone
    } else if (phone.length === 10) {
      phone = '5511' + phone
    } else if (phone.length === 11 && !phone.startsWith('55')) {
      phone = '55' + phone
    }

    console.log('📱 Telefone normalizado:', phone)

    // Inicializar cliente Supabase
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseKey = Deno.env.get('SUPABASE_ANON_KEY')!
    const supabase = createClient(supabaseUrl, supabaseKey)

    // Buscar dados do agendamento
    const { data: appointment, error: appointmentError } = await supabase
      .from('appointments')
      .select('*')
      .eq('id', appointment_id)
      .single()

    if (appointmentError || !appointment) {
      throw new Error('Agendamento não encontrado')
    }

    console.log('📅 Agendamento encontrado:', appointment.id)

    // Preparar payload para o webhook do n8n
    const webhookPayload: any = {
      appointment_id: appointment_id,
      action: action,
      client_phone: phone
    }

    // Adicionar dados específicos para reagendamento
    if (action === 'reschedule') {
      webhookPayload.new_date = new_date
      webhookPayload.new_time = new_time
    }

    // Configuração do n8n
    const n8nWebhookUrl = Deno.env.get('N8N_MANAGEMENT_URL') || N8N_CONFIG.MANAGEMENT_URL
    const n8nApiKey = Deno.env.get('N8N_API_KEY') || N8N_CONFIG.API_KEY
    
    // Preparar headers de autenticação
    const headers = {
      'Content-Type': 'application/json',
      'apikey': n8nApiKey
    }

    console.log('🔗 Chamando webhook de gerenciamento do n8n:', n8nWebhookUrl)
    console.log('📦 Payload:', webhookPayload)

    // Chamar webhook do n8n
    const n8nResponse = await fetch(n8nWebhookUrl, {
      method: 'POST',
      headers: headers,
      body: JSON.stringify(webhookPayload)
    })

    if (!n8nResponse.ok) {
      const errorText = await n8nResponse.text()
      console.error('❌ Erro na chamada do webhook n8n:', {
        status: n8nResponse.status,
        statusText: n8nResponse.statusText,
        error: errorText
      })
      throw new Error(`Erro no webhook do n8n: ${n8nResponse.status} - ${errorText}`)
    }

    const n8nResult = await n8nResponse.json()
    console.log('✅ Resposta do webhook n8n:', n8nResult)

    return new Response(
      JSON.stringify({
        success: true,
        message: action === 'cancel' 
          ? 'Solicitação de cancelamento processada com sucesso'
          : 'Solicitação de reagendamento processada com sucesso',
        appointment_id: appointment_id,
        action: action,
        phone: phone,
        n8n_response: n8nResult
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200
      }
    )

  } catch (error) {
    console.error('❌ Erro na função de gerenciamento WhatsApp:', error)
    
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message,
        details: 'Erro ao processar solicitação de gerenciamento'
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400
      }
    )
  }
})