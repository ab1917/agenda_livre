// Supabase Edge Function: WhatsApp Auto Sync
// Webhook endpoint para sincronização automática Evolution API -> Supabase
// Processa eventos em tempo real da Evolution API

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

interface EvolutionEvent {
  event: string
  instance: string
  data: {
    state?: string
    qr?: string
    [key: string]: any
  }
  date_time: string
  sender: string
  server_url: string
}

interface ConnectionUpdate {
  instance: string
  state: 'open' | 'connecting' | 'close'
  statusReason?: number
}

interface QRCodeUpdate {
  instance: string
  qr: string
  pairingCode?: string
}

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-evolution-key',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS'
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // Initialize Supabase client with service role key
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    })

    // Log da requisição
    console.log(`📥 Webhook recebido: ${req.method} ${req.url}`)
    console.log(`🕐 Timestamp: ${new Date().toISOString()}`)
    
    // Parse request body
    let eventData: EvolutionEvent
    try {
      eventData = await req.json()
      console.log(`📋 Evento: ${eventData.event}`, eventData)
    } catch (error) {
      console.error('❌ Erro ao fazer parse do JSON:', error)
      return new Response(
        JSON.stringify({ error: 'Invalid JSON payload' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Verificar se é um evento que nos interessa
    const relevantEvents = [
      'connection.update',
      'qrcode.updated', 
      'status.instance',
      'messages.upsert'
    ]

    if (!relevantEvents.includes(eventData.event)) {
      console.log(`ℹ️ Evento ignorado: ${eventData.event}`)
      return new Response(
        JSON.stringify({ message: 'Event ignored', event: eventData.event }),
        { 
          status: 200, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Processar evento baseado no tipo
    let updateResult
    
    switch (eventData.event) {
      case 'connection.update':
        updateResult = await handleConnectionUpdate(supabase, eventData)
        break
        
      case 'qrcode.updated':
        updateResult = await handleQRCodeUpdate(supabase, eventData)
        break
        
      case 'status.instance':
        updateResult = await handleInstanceStatus(supabase, eventData)
        break
        
      case 'messages.upsert':
        updateResult = await handleMessageUpdate(supabase, eventData)
        break
        
      default:
        console.log(`⚠️ Evento não implementado: ${eventData.event}`)
        updateResult = { success: false, message: 'Event not implemented' }
    }

    // Log do resultado
    if (updateResult.success) {
      console.log(`✅ Evento processado com sucesso: ${eventData.event}`)
    } else {
      console.error(`❌ Erro ao processar evento: ${eventData.event}`, updateResult.error)
    }

    // Resposta
    return new Response(
      JSON.stringify({
        success: updateResult.success,
        event: eventData.event,
        instance: eventData.instance,
        message: updateResult.message,
        timestamp: new Date().toISOString()
      }),
      { 
        status: updateResult.success ? 200 : 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('💥 Erro fatal no webhook:', error)
    return new Response(
      JSON.stringify({ 
        error: 'Internal server error', 
        message: error.message,
        timestamp: new Date().toISOString()
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})

// Processar atualização de conexão
async function handleConnectionUpdate(supabase: any, eventData: EvolutionEvent) {
  try {
    const connectionData = eventData.data as ConnectionUpdate
    
    console.log(`🔄 Processando connection.update:`, {
      instance: connectionData.instance,
      state: connectionData.state
    })

    // Mapear estado da Evolution para Supabase
    const statusMap: Record<string, string> = {
      'open': 'connected',
      'connecting': 'connecting',
      'close': 'disconnected'
    }

    const supabaseStatus = statusMap[connectionData.state] || 'disconnected'
    const phoneConnected = connectionData.state === 'open'

    // Atualizar registro no Supabase
    const updateData = {
      status: supabaseStatus,
      phone_connected: phoneConnected,
      last_connected_at: phoneConnected ? new Date().toISOString() : undefined,
      updated_at: new Date().toISOString(),
      last_event: eventData.event,
      last_event_data: JSON.stringify(connectionData)
    }

    // Remover campos undefined
    Object.keys(updateData).forEach(key => {
      if (updateData[key as keyof typeof updateData] === undefined) {
        delete updateData[key as keyof typeof updateData]
      }
    })

    const { data, error } = await supabase
      .from('whatsapp_connection')
      .update(updateData)
      .eq('instance_id', connectionData.instance)
      .select()

    if (error) {
      console.error('❌ Erro ao atualizar conexão:', error)
      return { success: false, error: error.message }
    }

    if (!data || data.length === 0) {
      console.log('⚠️ Nenhum registro encontrado para atualizar, tentando criar...')
      
      // Tentar criar novo registro
      const { data: createData, error: createError } = await supabase
        .from('whatsapp_connection')
        .insert({
          instance_id: connectionData.instance,
          ...updateData
        })
        .select()

      if (createError) {
        console.error('❌ Erro ao criar registro:', createError)
        return { success: false, error: createError.message }
      }

      console.log('✅ Novo registro criado:', createData)
      return { success: true, message: 'New connection record created' }
    }

    console.log('✅ Conexão atualizada:', data[0])
    return { success: true, message: 'Connection updated successfully' }

  } catch (error) {
    console.error('💥 Erro em handleConnectionUpdate:', error)
    return { success: false, error: error.message }
  }
}

// Processar atualização de QR Code
async function handleQRCodeUpdate(supabase: any, eventData: EvolutionEvent) {
  try {
    const qrData = eventData.data as QRCodeUpdate
    
    console.log(`📱 Processando qrcode.updated para instância: ${qrData.instance}`)

    const updateData = {
      qr_code: qrData.qr,
      status: 'qr_ready',
      phone_connected: false,
      updated_at: new Date().toISOString(),
      last_event: eventData.event,
      last_event_data: JSON.stringify(qrData)
    }

    const { data, error } = await supabase
      .from('whatsapp_connection')
      .update(updateData)
      .eq('instance_id', qrData.instance)
      .select()

    if (error) {
      console.error('❌ Erro ao atualizar QR Code:', error)
      return { success: false, error: error.message }
    }

    console.log('✅ QR Code atualizado')
    return { success: true, message: 'QR Code updated successfully' }

  } catch (error) {
    console.error('💥 Erro em handleQRCodeUpdate:', error)
    return { success: false, error: error.message }
  }
}

// Processar status da instância
async function handleInstanceStatus(supabase: any, eventData: EvolutionEvent) {
  try {
    console.log(`📊 Processando status.instance:`, eventData.data)

    const updateData = {
      updated_at: new Date().toISOString(),
      last_event: eventData.event,
      last_event_data: JSON.stringify(eventData.data)
    }

    const { data, error } = await supabase
      .from('whatsapp_connection')
      .update(updateData)
      .eq('instance_id', eventData.instance)
      .select()

    if (error) {
      console.error('❌ Erro ao atualizar status da instância:', error)
      return { success: false, error: error.message }
    }

    console.log('✅ Status da instância atualizado')
    return { success: true, message: 'Instance status updated successfully' }

  } catch (error) {
    console.error('💥 Erro em handleInstanceStatus:', error)
    return { success: false, error: error.message }
  }
}

// Processar mensagens (para estatísticas)
async function handleMessageUpdate(supabase: any, eventData: EvolutionEvent) {
  try {
    console.log(`💬 Processando messages.upsert para instância: ${eventData.instance}`)

    // Atualizar timestamp da última atividade
    const updateData = {
      last_activity_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }

    const { data, error } = await supabase
      .from('whatsapp_connection')
      .update(updateData)
      .eq('instance_id', eventData.instance)
      .select()

    if (error) {
      console.error('❌ Erro ao atualizar atividade de mensagem:', error)
      return { success: false, error: error.message }
    }

    console.log('✅ Atividade de mensagem atualizada')
    return { success: true, message: 'Message activity updated successfully' }

  } catch (error) {
    console.error('💥 Erro em handleMessageUpdate:', error)
    return { success: false, error: error.message }
  }
}

/* Deno.serve(handler) */