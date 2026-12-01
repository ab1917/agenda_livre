import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface PaymentSettings {
  id: string;
  professional_id: string;
  provider: 'mercadopago' | 'pagseguro';
  access_token: string;
  public_key?: string;
  max_installments: number;
  accepts_credit_card: boolean;
  is_active: boolean;
}

serve(async (req) => {
  // Handle CORS
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // Create Supabase client
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const { professionalId } = await req.json()

    if (!professionalId) {
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: 'Professional ID é obrigatório' 
        }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Buscar configurações ativas do profissional
    const { data: settings, error } = await supabaseClient
      .from('payment_settings')
      .select('*')
      .eq('professional_id', professionalId)
      .eq('is_active', true)
      .single()

    if (error) {
      console.error('Erro ao buscar configurações:', error)
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: 'Configurações de pagamento não encontradas' 
        }),
        { 
          status: 404, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    if (!settings) {
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: 'Nenhuma configuração de pagamento ativa encontrada' 
        }),
        { 
          status: 404, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Retornar apenas dados necessários para o frontend (sem access_token)
    const publicSettings = {
      provider: settings.provider,
      public_key: settings.public_key,
      max_installments: settings.max_installments,
      accepts_credit_card: settings.accepts_credit_card
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        settings: publicSettings 
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )

  } catch (error) {
    console.error('Erro na função payments-get-settings:', error)
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: 'Erro interno do servidor' 
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})