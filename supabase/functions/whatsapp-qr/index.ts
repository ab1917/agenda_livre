import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeaders } from '../_shared/cors.ts'

const EVOLUTION_API_URL = 'https://evo.ab7digital.com.br'
const EVOLUTION_API_KEY = Deno.env.get('EVOLUTION_API_KEY') || 'ODRlMTk3Y2YtY2VmMS00NzczLWFkYTAtODljM2ZmMDIxZTRj'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const { instanceName, action } = await req.json()

    if (!instanceName) {
      return new Response(JSON.stringify({ error: 'instanceName required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    // action: 'status' | 'qr' | 'create' | 'delete'
    const act = action || 'qr'

    if (act === 'status') {
      // Check connection status
      const res = await fetch(`${EVOLUTION_API_URL}/instance/connectionState/${instanceName}`, {
        headers: { 'apikey': EVOLUTION_API_KEY }
      })
      const data = await res.json()
      const connected = data?.instance?.state === 'open' || data?.state === 'open'
      const phoneNumber = data?.instance?.owner || data?.owner

      // Update DB
      await supabase.from('whatsapp_connection').update({
        status: connected ? 'connected' : 'disconnected',
        phone_number: phoneNumber || null,
        updated_at: new Date().toISOString()
      }).eq('instance_name', instanceName)

      return new Response(JSON.stringify({ connected, phoneNumber, raw: data }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    if (act === 'qr') {
      // Get QR code from Evolution API
      const res = await fetch(`${EVOLUTION_API_URL}/instance/connect/${instanceName}`, {
        headers: { 'apikey': EVOLUTION_API_KEY }
      })

      if (!res.ok) {
        const err = await res.text()
        return new Response(JSON.stringify({ error: `Evolution API error: ${res.status} ${err}` }), {
          status: res.status,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        })
      }

      const data = await res.json()
      const qrCode = data?.base64 || data?.qrcode?.base64 || (typeof data?.qrcode === 'string' ? data.qrcode : null)

      if (qrCode) {
        // Save QR code to DB
        await supabase.from('whatsapp_connection').update({
          qr_code: qrCode,
          status: 'qr_ready',
          updated_at: new Date().toISOString()
        }).eq('instance_name', instanceName)
      }

      return new Response(JSON.stringify({ qrCode, connected: false }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    if (act === 'create') {
      // Create instance in Evolution API
      const res = await fetch(`${EVOLUTION_API_URL}/instance/create`, {
        method: 'POST',
        headers: { 'apikey': EVOLUTION_API_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          instanceName,
          token: instanceName,
          integration: 'WHATSAPP-BAILEYS',
          qrcode: true
        })
      })
      const data = await res.json()
      console.log('Create instance response:', JSON.stringify(data))

      // Wait a moment then get QR
      await new Promise(r => setTimeout(r, 2000))

      const qrRes = await fetch(`${EVOLUTION_API_URL}/instance/connect/${instanceName}`, {
        headers: { 'apikey': EVOLUTION_API_KEY }
      })
      const qrData = await qrRes.json()
      const qrCode = qrData?.base64 || qrData?.qrcode?.base64 || (typeof qrData?.qrcode === 'string' ? qrData.qrcode : null)

      return new Response(JSON.stringify({ created: true, qrCode, instanceName }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    if (act === 'delete') {
      // Logout then delete
      await fetch(`${EVOLUTION_API_URL}/instance/logout/${instanceName}`, {
        method: 'DELETE',
        headers: { 'apikey': EVOLUTION_API_KEY }
      }).catch(() => {})

      const res = await fetch(`${EVOLUTION_API_URL}/instance/delete/${instanceName}`, {
        method: 'DELETE',
        headers: { 'apikey': EVOLUTION_API_KEY }
      })
      const data = await res.json().catch(() => ({}))

      return new Response(JSON.stringify({ deleted: true, raw: data }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    return new Response(JSON.stringify({ error: 'Unknown action' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })

  } catch (error) {
    console.error('whatsapp-qr error:', error)
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }
})
