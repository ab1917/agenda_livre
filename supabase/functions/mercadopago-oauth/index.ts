import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const MP_CLIENT_ID = Deno.env.get("MP_CLIENT_ID") || "";
const MP_CLIENT_SECRET = Deno.env.get("MP_CLIENT_SECRET") || "";
const APP_URL = Deno.env.get("APP_URL") || "https://agendalivre.ab7digital.com.br";

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const action = url.searchParams.get('action');

    // ── Gerar URL de autorização OAuth ──────────────────────────────────────
    if (action === 'authorize') {
      const { professional_id } = await req.json();

      if (!professional_id) {
        return new Response(JSON.stringify({ error: 'professional_id obrigatório' }), {
          status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }

      const redirectUri = `${APP_URL}/app/mercadopago/callback`;
      const state = btoa(JSON.stringify({ professional_id, ts: Date.now() }));

      const authUrl = new URL('https://auth.mercadopago.com/authorization');
      authUrl.searchParams.set('client_id', MP_CLIENT_ID);
      authUrl.searchParams.set('response_type', 'code');
      authUrl.searchParams.set('platform_id', 'mp');
      authUrl.searchParams.set('redirect_uri', redirectUri);
      authUrl.searchParams.set('state', state);

      return new Response(JSON.stringify({ auth_url: authUrl.toString() }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // ── Trocar code por access_token ─────────────────────────────────────────
    if (action === 'callback') {
      const { code, state } = await req.json();

      if (!code || !state) {
        return new Response(JSON.stringify({ error: 'code e state obrigatórios' }), {
          status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }

      // Decodificar state para obter professional_id
      let professional_id: string;
      try {
        const decoded = JSON.parse(atob(state));
        professional_id = decoded.professional_id;
      } catch {
        return new Response(JSON.stringify({ error: 'state inválido' }), {
          status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }

      // Trocar code por tokens
      const tokenRes = await fetch('https://api.mercadopago.com/oauth/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client_id: MP_CLIENT_ID,
          client_secret: MP_CLIENT_SECRET,
          grant_type: 'authorization_code',
          code,
          redirect_uri: `${APP_URL}/app/mercadopago/callback`,
        }),
      });

      if (!tokenRes.ok) {
        const err = await tokenRes.json();
        console.error('Erro ao trocar code por token:', err);
        return new Response(JSON.stringify({ error: 'Falha ao obter token', details: err }), {
          status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }

      const tokenData = await tokenRes.json();
      const {
        access_token,
        refresh_token,
        expires_in,
        scope,
        user_id: mp_user_id,
        public_key,
      } = tokenData;

      const expiresAt = new Date(Date.now() + (expires_in || 15552000) * 1000).toISOString();

      // Buscar dados do usuário MP para obter public_key se não veio no token
      let mpPublicKey = public_key || '';
      if (!mpPublicKey) {
        try {
          const userRes = await fetch('https://api.mercadopago.com/users/me', {
            headers: { 'Authorization': `Bearer ${access_token}` }
          });
          if (userRes.ok) {
            const userData = await userRes.json();
            mpPublicKey = userData.credentials?.public_key || '';
          }
        } catch { /* ignora */ }
      }

      // Salvar/atualizar no banco
      const { error: upsertError } = await supabase
        .from('payment_settings')
        .upsert({
          professional_id,
          provider: 'mercadopago',
          access_token,
          public_key: mpPublicKey,
          mp_user_id: String(mp_user_id),
          mp_connected: true,
          mp_refresh_token: refresh_token || null,
          mp_token_expires_at: expiresAt,
          mp_scope: scope || null,
          is_active: true,
          accepts_pix: true,
          accepts_credit_card: true,
          accepts_boleto: false,
          max_installments: 12,
          webhook_url: `${SUPABASE_URL}/functions/v1/mercadopago-webhook?professional_id=${professional_id}`,
          updated_at: new Date().toISOString(),
        }, { onConflict: 'professional_id,provider' });

      if (upsertError) {
        console.error('Erro ao salvar token:', upsertError);
        return new Response(JSON.stringify({ error: 'Erro ao salvar configurações', details: upsertError }), {
          status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }

      return new Response(JSON.stringify({
        success: true,
        mp_user_id: String(mp_user_id),
        expires_at: expiresAt,
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // ── Desconectar conta ────────────────────────────────────────────────────
    if (action === 'disconnect') {
      const { professional_id } = await req.json();

      const { error } = await supabase
        .from('payment_settings')
        .update({
          mp_connected: false,
          mp_user_id: null,
          access_token: '',
          mp_refresh_token: null,
          mp_token_expires_at: null,
          is_active: false,
          updated_at: new Date().toISOString(),
        })
        .eq('professional_id', professional_id)
        .eq('provider', 'mercadopago');

      if (error) {
        return new Response(JSON.stringify({ error: 'Erro ao desconectar' }), {
          status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    return new Response(JSON.stringify({ error: 'Ação inválida' }), {
      status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (err) {
    console.error('Erro na função OAuth:', err);
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});
