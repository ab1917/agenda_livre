import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const PB_CLIENT_ID = Deno.env.get("PAGBANK_CLIENT_ID") || "";
const APP_URL = Deno.env.get("APP_URL") || "https://voceagenda.app";
const IS_SANDBOX = Deno.env.get("PAGBANK_SANDBOX") === "true";

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

// PagBank endpoints — sandbox ou produção
const PB_AUTH_URL = IS_SANDBOX
  ? "https://connect.sandbox.pagbank.com.br/oauth2/authorize"
  : "https://connect.pagbank.com.br/oauth2/authorize";
const PB_TOKEN_URL = IS_SANDBOX
  ? "https://sandbox.api.pagseguro.com/oauth2/token"
  : "https://api.pagseguro.com/oauth2/token";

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
        return json({ error: 'professional_id obrigatório' }, 400);
      }

      if (!PB_CLIENT_ID) {
        return json({ error: 'PAGBANK_CLIENT_ID não configurado' }, 500);
      }

      const redirectUri = `${APP_URL}/app/pagbank/callback`;
      const state = btoa(JSON.stringify({ professional_id, ts: Date.now() }));

      const authUrl = new URL(PB_AUTH_URL);
      authUrl.searchParams.set('response_type', 'code');
      authUrl.searchParams.set('client_id', PB_CLIENT_ID);
      authUrl.searchParams.set('redirect_uri', redirectUri);
      authUrl.searchParams.set('state', state);
      // PagBank usa '+' como separador de scopes — adicionar manualmente para evitar encoding
      const finalUrl = authUrl.toString() + '&scope=payments.create+payments.read+payments.refund';

      return json({ auth_url: finalUrl });
    }

    // ── Trocar code por access_token ─────────────────────────────────────────
    if (action === 'callback') {
      const { code, state } = await req.json();

      if (!code || !state) {
        return json({ error: 'code e state obrigatórios' }, 400);
      }

      let professional_id: string;
      try {
        const decoded = JSON.parse(atob(state));
        professional_id = decoded.professional_id;
      } catch {
        return json({ error: 'state inválido' }, 400);
      }

      const redirectUri = `${APP_URL}/app/pagbank/callback`;

      // PagBank Connect: client_id vai no body (não Basic Auth)
      const tokenRes = await fetch(PB_TOKEN_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Accept': 'application/json',
        },
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          code,
          redirect_uri: redirectUri,
          client_id: PB_CLIENT_ID,
        }).toString(),
      });

      if (!tokenRes.ok) {
        const err = await tokenRes.text();
        console.error('Erro ao trocar code por token PagBank:', err);
        return json({ error: 'Falha ao obter token PagBank', details: err }, 400);
      }

      const tokenData = await tokenRes.json();
      const {
        access_token,
        refresh_token,
        expires_in,
        account_id,
      } = tokenData;

      const expiresAt = new Date(Date.now() + (expires_in || 86400) * 1000).toISOString();

      const { error: upsertError } = await supabase
        .from('payment_settings')
        .upsert({
          professional_id,
          provider: 'pagbank',
          access_token,
          mp_refresh_token: refresh_token || null,
          mp_token_expires_at: expiresAt,
          mp_user_id: account_id ? String(account_id) : null,
          mp_connected: true,
          is_active: true,
          accepts_pix: true,
          accepts_credit_card: true,
          accepts_cash: true,
          accepts_boleto: false,
          webhook_url: `${SUPABASE_URL}/functions/v1/pagbank-webhook?professional_id=${professional_id}`,
          updated_at: new Date().toISOString(),
        }, { onConflict: 'professional_id,provider' });

      if (upsertError) {
        console.error('Erro ao salvar token PagBank:', upsertError);
        return json({ error: 'Erro ao salvar configurações', details: upsertError }, 500);
      }

      return json({ success: true, expires_at: expiresAt });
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
        .eq('provider', 'pagbank');

      if (error) {
        return json({ error: 'Erro ao desconectar' }, 500);
      }

      return json({ success: true });
    }

    return json({ error: 'Ação inválida' }, 400);

  } catch (err: any) {
    console.error('Erro na função pagbank-oauth:', err);
    return json({ error: err.message }, 500);
  }
});

function json(data: any, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}
