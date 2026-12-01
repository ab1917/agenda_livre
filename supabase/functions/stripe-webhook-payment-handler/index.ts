import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    // Parse the webhook payload
    const body = await req.text()
    const signature = req.headers.get('stripe-signature')
    
    if (!signature) {
      console.error('Missing stripe-signature header')
      return new Response('Missing signature', { status: 400 })
    }

    // Parse the Stripe event
    let event
    try {
      event = JSON.parse(body)
    } catch (err) {
      console.error('Invalid JSON:', err)
      return new Response('Invalid JSON', { status: 400 })
    }

    console.log('Received Stripe webhook event:', event.type)

    // Handle different event types
    switch (event.type) {
      case 'payment_intent.succeeded':
        await handlePaymentSucceeded(supabaseClient, event)
        break
      
      case 'invoice.payment_succeeded':
        await handleInvoicePaymentSucceeded(supabaseClient, event)
        break
      
      case 'customer.subscription.updated':
        await handleSubscriptionUpdated(supabaseClient, event)
        break
      
      case 'customer.subscription.deleted':
        await handleSubscriptionDeleted(supabaseClient, event)
        break
      
      default:
        console.log(`Unhandled event type: ${event.type}`)
    }

    return new Response(JSON.stringify({ received: true }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    })

  } catch (error) {
    console.error('Error processing webhook:', error)
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    })
  }
})

/**
 * Handle successful payment intent
 */
async function handlePaymentSucceeded(supabaseClient: any, event: any) {
  const paymentIntent = event.data.object
  
  console.log('Processing payment_intent.succeeded:', paymentIntent.id)
  
  try {
    // Extract customer information
    const customerId = paymentIntent.customer
    const subscriptionId = paymentIntent.subscription
    
    // Find user by Stripe customer ID
    const { data: userData, error: userError } = await supabaseClient
      .from('subscriptions')
      .select('user_id, plan_name')
      .eq('stripe_customer_id', customerId)
      .single()
    
    if (userError || !userData) {
      console.error('User not found for customer:', customerId)
      return
    }
    
    // Register the payment
    const { data: paymentId, error: paymentError } = await supabaseClient.rpc('register_stripe_payment', {
      p_user_id: userData.user_id,
      p_stripe_payment_intent_id: paymentIntent.id,
      p_stripe_subscription_id: subscriptionId,
      p_stripe_customer_id: customerId,
      p_amount_cents: paymentIntent.amount,
      p_status: 'succeeded',
      p_plan_name: userData.plan_name || 'Plano Premium',
      p_payment_date: new Date(paymentIntent.created * 1000).toISOString(),
      p_billing_period: 'monthly',
      p_stripe_metadata: paymentIntent.metadata || {}
    })
    
    if (paymentError) {
      console.error('Error registering payment:', paymentError)
    } else {
      console.log('Payment registered successfully:', paymentId)
    }
    
  } catch (error) {
    console.error('Error handling payment succeeded:', error)
  }
}

/**
 * Handle successful invoice payment (recurring subscriptions)
 */
async function handleInvoicePaymentSucceeded(supabaseClient: any, event: any) {
  const invoice = event.data.object
  
  console.log('Processing invoice.payment_succeeded:', invoice.id)
  
  try {
    const customerId = invoice.customer
    const subscriptionId = invoice.subscription
    const paymentIntentId = invoice.payment_intent
    
    // Find user by Stripe customer ID
    const { data: userData, error: userError } = await supabaseClient
      .from('subscriptions')
      .select('user_id, plan_name')
      .eq('stripe_customer_id', customerId)
      .single()
    
    if (userError || !userData) {
      console.error('User not found for customer:', customerId)
      return
    }
    
    // Determine billing period from subscription
    let billingPeriod = 'monthly'
    if (invoice.lines?.data?.[0]?.price?.recurring?.interval === 'year') {
      billingPeriod = 'yearly'
    }
    
    // Register the payment
    const { data: paymentId, error: paymentError } = await supabaseClient.rpc('register_stripe_payment', {
      p_user_id: userData.user_id,
      p_stripe_payment_intent_id: paymentIntentId || `invoice_${invoice.id}`,
      p_stripe_subscription_id: subscriptionId,
      p_stripe_customer_id: customerId,
      p_amount_cents: invoice.amount_paid,
      p_status: 'succeeded',
      p_plan_name: userData.plan_name || 'Plano Premium',
      p_payment_date: new Date(invoice.status_transitions.paid_at * 1000).toISOString(),
      p_billing_period: billingPeriod,
      p_stripe_metadata: {
        invoice_id: invoice.id,
        subscription_id: subscriptionId,
        period_start: invoice.period_start,
        period_end: invoice.period_end
      }
    })
    
    if (paymentError) {
      console.error('Error registering invoice payment:', paymentError)
    } else {
      console.log('Invoice payment registered successfully:', paymentId)
    }
    
  } catch (error) {
    console.error('Error handling invoice payment succeeded:', error)
  }
}

/**
 * Handle subscription updates
 */
async function handleSubscriptionUpdated(supabaseClient: any, event: any) {
  const subscription = event.data.object
  
  console.log('Processing subscription updated:', subscription.id)
  
  try {
    // Update subscription status in database
    const { error } = await supabaseClient
      .from('subscriptions')
      .update({
        status: subscription.status,
        current_period_start: new Date(subscription.current_period_start * 1000).toISOString(),
        current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
        updated_at: new Date().toISOString()
      })
      .eq('stripe_subscription_id', subscription.id)
    
    if (error) {
      console.error('Error updating subscription:', error)
    } else {
      console.log('Subscription updated successfully')
    }
    
  } catch (error) {
    console.error('Error handling subscription updated:', error)
  }
}

/**
 * Handle subscription deletion
 */
async function handleSubscriptionDeleted(supabaseClient: any, event: any) {
  const subscription = event.data.object
  
  console.log('Processing subscription deleted:', subscription.id)
  
  try {
    // Update subscription status to canceled
    const { error } = await supabaseClient
      .from('subscriptions')
      .update({
        status: 'canceled',
        canceled_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .eq('stripe_subscription_id', subscription.id)
    
    if (error) {
      console.error('Error updating canceled subscription:', error)
    } else {
      console.log('Subscription canceled successfully')
    }
    
  } catch (error) {
    console.error('Error handling subscription deleted:', error)
  }
}