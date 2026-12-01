import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
    )

    const body = await req.json()
    console.log('Webhook recebido:', JSON.stringify(body, null, 2))

    // Processar evento do WhatsApp
    if (body.event === 'CONNECTION_UPDATE') {
      const { data } = await supabaseClient
        .from('whatsapp_connection')
        .update({
          status: body.data?.state || 'unknown',
          updated_at: new Date().toISOString()
        })
        .eq('instance_name', body.instance)

      console.log('Conexão atualizada:', data)
    }

    if (body.event === 'MESSAGES_UPSERT') {
      console.log('Nova mensagem recebida:', body.data)
      // Aqui você pode processar mensagens recebidas
    }

    return new Response(
      JSON.stringify({ success: true, processed: body.event }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      },
    )
  } catch (error) {
    console.error('Erro no webhook:', error)
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      },
    )
  }
})