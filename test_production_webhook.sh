#!/bin/bash

# Teste do webhook em produção após correção da configuração
WEBHOOK_URL="https://oujlbmfqsgwsxddgualz.supabase.co/functions/v1/stripe-webhook-fixed"
WEBHOOK_SECRET="whsec_zKqlVjl87jhX0JmqRCxiSn3Sf4tuUroV"

echo "🧪 Testando webhook em produção após correção..."
echo "📍 URL: $WEBHOOK_URL"
echo ""

# Payload do evento real que falhou
PAYLOAD='{"id":"evt_1Ri1rwE6J8OSZPHgYeIYqp2p","object":"event","api_version":"2025-05-28.basil","created":1751844072,"data":{"object":{"id":"cs_test_a1gl0Gr3uApoHtsFdS3L6BXV9FCGaxr0i21Ji4a7wRieF3K6ImpJCSbFvG","object":"checkout.session","adaptive_pricing":{"enabled":false},"after_expiration":null,"allow_promotion_codes":null,"amount_subtotal":2490,"amount_total":2490,"automatic_tax":{"enabled":false,"liability":null,"provider":null,"status":null},"billing_address_collection":null,"cancel_url":"https://agendalivre.ab7digital.com.br/app/subscription/cancel","client_reference_id":"652ae3c8-7343-460b-9b3f-a5f6932942c7","client_secret":null,"collected_information":{"shipping_details":null},"consent":null,"consent_collection":null,"created":1751844029,"currency":"brl","currency_conversion":null,"custom_fields":[],"custom_text":{"after_submit":null,"shipping_address":null,"submit":null,"terms_of_service_acceptance":null},"customer":"cus_SdISifvynvzbpp","customer_creation":null,"customer_details":{"address":{"city":null,"country":"BR","line1":null,"line2":null,"postal_code":null,"state":null},"email":"verseofthesoul@gmail.com","name":"Joao Pe de Feijao","phone":null,"tax_exempt":"none","tax_ids":[]},"customer_email":"verseofthesoul@gmail.com","discounts":[],"expires_at":1751930429,"invoice":"in_1Ri1rtE6J8OSZPHggYPVE60Q","invoice_creation":null,"livemode":false,"locale":null,"metadata":{},"mode":"subscription","origin_context":null,"payment_intent":null,"payment_link":null,"payment_method_collection":null,"payment_method_configuration_details":null,"payment_method_options":{},"payment_method_types":["card"],"payment_status":"paid","permissions":null,"phone_number_collection":{"enabled":false},"recovered_from":null,"saved_payment_method_options":{"allow_redisplay_filters":["always"],"payment_method_remove":"disabled","payment_method_save":null},"setup_intent":null,"shipping_address_collection":null,"shipping_cost":null,"shipping_options":[],"status":"complete","submit_type":null,"subscription":"sub_1Ri1rtE6J8OSZPHg32m7M3iD","success_url":"https://agendalivre.ab7digital.com.br/app/subscription/success?session_id={CHECKOUT_SESSION_ID}","total_details":{"amount_discount":0,"amount_shipping":0,"amount_tax":0},"ui_mode":"hosted","url":null,"wallet_options":null}},"livemode":false,"pending_webhooks":1,"request":{"id":null,"idempotency_key":null},"type":"checkout.session.completed"}'

# Gerar timestamp
TIMESTAMP=$(date +%s)

# Gerar assinatura
SIGNATURE_PAYLOAD="${TIMESTAMP}.${PAYLOAD}"
SIGNATURE=$(echo -n "$SIGNATURE_PAYLOAD" | openssl dgst -sha256 -hmac "$WEBHOOK_SECRET" -binary | xxd -p -c 256)
STRIPE_SIGNATURE="t=${TIMESTAMP},v1=${SIGNATURE}"

echo "🔐 Assinatura gerada: $STRIPE_SIGNATURE"
echo ""

# Enviar requisição
echo "📤 Enviando evento checkout.session.completed..."
RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" \
  -X POST \
  -H "Content-Type: application/json" \
  -H "Stripe-Signature: $STRIPE_SIGNATURE" \
  --data-raw "$PAYLOAD" \
  "$WEBHOOK_URL")

# Extrair código HTTP
HTTP_CODE=$(echo "$RESPONSE" | grep "HTTP_CODE:" | cut -d: -f2)
RESPONSE_BODY=$(echo "$RESPONSE" | sed '/HTTP_CODE:/d')

echo "📊 Código HTTP: $HTTP_CODE"
echo "📄 Resposta: $RESPONSE_BODY"
echo ""

if [ "$HTTP_CODE" = "200" ]; then
    echo "✅ Webhook processado com sucesso!"
    echo "🎉 A correção da configuração funcionou!"
    echo ""
    echo "📋 Próximos passos:"
    echo "1. Verificar logs da Edge Function no Supabase"
    echo "2. Verificar tabela webhook_events"
    echo "3. Confirmar atualização do usuário"
    echo "4. Configurar webhook no Stripe Dashboard"
else
    echo "❌ Webhook ainda falhando"
    echo "🔍 Investigar logs da Edge Function"
    echo "💡 Verificar se a função foi re-deployada"
fi

echo ""
echo "🔗 Links úteis:"
echo "• Logs: https://supabase.com/dashboard/project/oujlbmfqsgwsxddgualz/functions"
echo "• Webhook Events: Verificar tabela webhook_events no banco"
echo "• Stripe Dashboard: https://dashboard.stripe.com/webhooks"