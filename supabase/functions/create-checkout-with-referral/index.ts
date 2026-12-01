import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const STRIPE_SECRET_KEY = Deno.env.get("STRIPE_SECRET_KEY") ?? "";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

// Cupom Stripe de 25% — deve ser criado no painel Stripe com id "REFERRAL25"
const REFERRAL_COUPON_ID = "REFERRAL25";

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { priceId, userId, userEmail, referralCode, isYearly } = await req.json();

    if (!priceId || !userId) {
      throw new Error("priceId e userId são obrigatórios");
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    // Validar código de referral se fornecido
    let discounts: { coupon: string }[] = [];
    let referralCodeId: string | null = null;

    if (referralCode) {
      const { data: codeData } = await supabase
        .from("referral_codes")
        .select("id, user_id")
        .eq("code", referralCode.toUpperCase())
        .single();

      if (codeData && codeData.user_id !== userId) {
        // Código válido e não é o próprio usuário
        referralCodeId = codeData.id;
        discounts = [{ coupon: REFERRAL_COUPON_ID }];
      }
    }

    // Montar parâmetros do checkout
    const params = new URLSearchParams();
    params.append("mode", "subscription");
    params.append("line_items[0][price]", priceId);
    params.append("line_items[0][quantity]", "1");
    params.append("success_url", `https://voceagenda.app/app/subscription/success?session_id={CHECKOUT_SESSION_ID}`);
    params.append("cancel_url", `https://voceagenda.app/app/subscription/cancel`);
    params.append("customer_email", userEmail);
    params.append("client_reference_id", userId);
    params.append("metadata[referral_code]", referralCode ?? "");
    params.append("metadata[referral_code_id]", referralCodeId ?? "");

    // Habilitar campo de cupom no checkout (só quando não há desconto de referral já aplicado)
    if (discounts.length > 0) {
      params.append("discounts[0][coupon]", discounts[0].coupon);
    } else {
      params.append("allow_promotion_codes", "true");
    }

    // Criar sessão no Stripe
    const stripeRes = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${STRIPE_SECRET_KEY}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
    });

    const session = await stripeRes.json();

    if (!stripeRes.ok) {
      console.error("Stripe error:", session);
      throw new Error(session.error?.message ?? "Erro ao criar sessão de checkout");
    }

    // Registrar indicação se código válido
    if (referralCodeId) {
      await supabase.from("referrals").insert({
        referral_code_id: referralCodeId,
        referred_user_id: userId,
        referred_email: userEmail,
        discount_applied: true,
      });

      // Incrementar contador de usos
      await supabase.rpc("increment_referral_uses", { p_code_id: referralCodeId });
    }

    return new Response(JSON.stringify({ url: session.url }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (err: any) {
    console.error("create-checkout-with-referral error:", err);
    return new Response(JSON.stringify({ error: err.message }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 400,
    });
  }
});
