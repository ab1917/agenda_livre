import { Request, Response } from 'express';
import Stripe from 'stripe';
import { STRIPE_CONFIG } from '@/config/stripe';
import { supabase } from '@/config/supabase';

// Inicializar Stripe com a chave secreta
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2023-10-16',
});

interface CreatePaymentIntentRequest {
  planId: string;
  amount: number;
  currency: string;
  payment_method_types: string[];
}

export const createPaymentIntent = async (req: Request, res: Response) => {
  try {
    const { planId, amount, currency = 'brl', payment_method_types = ['card', 'pix'], userId }: CreatePaymentIntentRequest & { userId?: string } = req.body;
    
    // Verificar se o usuário pode processar pagamentos
    if (userId) {
      const { data: canProcess, error } = await supabase.rpc('can_process_payment', {
        p_user_id: userId
      });
      
      if (error) {
        console.error('Erro ao verificar permissão de pagamento:', error);
        return res.status(500).json({ error: 'Erro ao verificar permissões' });
      }
      
      if (!canProcess) {
        return res.status(403).json({ 
          error: 'Limite de pagamentos atingido',
          message: 'Você atingiu o limite de pagamentos do seu plano. Faça upgrade para processar mais pagamentos.',
          code: 'PAYMENT_LIMIT_REACHED'
        });
      }
    }

    // Validar se o plano existe
    const plan = STRIPE_CONFIG.plans[planId as keyof typeof STRIPE_CONFIG.plans];
    if (!plan) {
      return res.status(400).json({ error: 'Plano inválido' });
    }

    // Validar se o valor está correto
    const expectedAmount = Math.round(plan.price * 100); // Converter para centavos
    if (amount !== expectedAmount) {
      return res.status(400).json({ error: 'Valor incorreto para o plano selecionado' });
    }

    // Criar Payment Intent
    const paymentIntent = await stripe.paymentIntents.create({
      amount,
      currency,
      payment_method_types,
      metadata: {
        planId,
        planName: plan.name,
      },
      // Configurações específicas para PIX
      payment_method_options: {
        pix: {
          expires_after_seconds: 300, // PIX expira em 5 minutos
        },
      },
      // Configurar URLs de retorno
      return_url: STRIPE_CONFIG.redirectUrls.success,
    });

    res.json({
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
    });
  } catch (error) {
    console.error('Erro ao criar Payment Intent:', error);
    res.status(500).json({ 
      error: 'Erro interno do servidor',
      message: error instanceof Error ? error.message : 'Erro desconhecido'
    });
  }
};

// Endpoint para capturar erros de debug
export const logError = async (req: Request, res: Response) => {
  try {
    const { error, filename, line, column, stack, timestamp } = req.body;
    
    console.error('🚨 ERRO CAPTURADO NO CLIENTE:');
    console.error('📅 Timestamp:', timestamp);
    console.error('❌ Mensagem:', error);
    console.error('📍 Arquivo:', filename);
    console.error('📏 Linha:', line);
    console.error('📐 Coluna:', column);
    console.error('📋 Stack:', stack);
    
    // Salvar em arquivo de log se necessário
    // fs.appendFileSync('/tmp/client-errors.log', `${JSON.stringify(req.body)}\n`);
    
    res.status(200).json({ success: true });
  } catch (err) {
    console.error('Erro ao processar log de erro:', err);
    res.status(500).json({ error: 'Erro ao processar log' });
  }
};

// Webhook para processar eventos do Stripe
export const handleStripeWebhook = async (req: Request, res: Response) => {
  const sig = req.headers['stripe-signature'] as string;
  const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET!;

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, endpointSecret);
  } catch (err) {
    console.error('Webhook signature verification failed:', err);
    return res.status(400).send(`Webhook Error: ${err}`);
  }

  // Processar diferentes tipos de eventos
  switch (event.type) {
    case 'checkout.session.completed':
      const session = event.data.object as Stripe.Checkout.Session;
      console.log('Checkout concluído:', session.id);
      await processCheckoutSession(session);
      break;

    case 'customer.subscription.created':
    case 'customer.subscription.updated':
      const subscription = event.data.object as Stripe.Subscription;
      console.log('Assinatura atualizada:', subscription.id);
      await updateSubscription(subscription);
      break;

    case 'customer.subscription.deleted':
      const deletedSubscription = event.data.object as Stripe.Subscription;
      console.log('Assinatura cancelada:', deletedSubscription.id);
      await cancelSubscription(deletedSubscription);
      break;

    case 'invoice.payment_succeeded':
      const invoice = event.data.object as Stripe.Invoice;
      console.log('Pagamento de fatura bem-sucedido:', invoice.id);
      await processSuccessfulPayment(invoice);
      break;

    case 'invoice.payment_failed':
      const failedInvoice = event.data.object as Stripe.Invoice;
      console.log('Falha no pagamento da fatura:', failedInvoice.id);
      await processFailedPayment(failedInvoice);
      break;

    case 'payment_intent.succeeded':
      const paymentIntent = event.data.object as Stripe.PaymentIntent;
      console.log('Pagamento bem-sucedido:', paymentIntent.id);
      break;

    case 'payment_intent.payment_failed':
      const failedPayment = event.data.object as Stripe.PaymentIntent;
      console.log('Pagamento falhou:', failedPayment.id);
      break;

    case 'payment_method.attached':
      const paymentMethod = event.data.object as Stripe.PaymentMethod;
      console.log('Método de pagamento anexado:', paymentMethod.id);
      break;

    default:
      console.log(`Evento não tratado: ${event.type}`);
  }

  res.json({ received: true });
};

// Função para processar checkout session concluída
const processCheckoutSession = async (session: Stripe.Checkout.Session) => {
  try {
    if (session.mode === 'subscription' && session.subscription) {
      const subscription = await stripe.subscriptions.retrieve(session.subscription as string);
      await updateSubscription(subscription);
    }
  } catch (error) {
    console.error('Erro ao processar checkout session:', error);
  }
};

// Função para atualizar assinatura
const updateSubscription = async (subscription: Stripe.Subscription) => {
  try {
    const customerId = subscription.customer as string;
    const customer = await stripe.customers.retrieve(customerId);
    
    if (customer.deleted) {
      console.error('Cliente foi deletado');
      return;
    }

    const email = (customer as Stripe.Customer).email;
    if (!email) {
      console.error('Email do cliente não encontrado');
      return;
    }

    // Determinar o plano baseado no price_id
    const priceId = subscription.items.data[0]?.price.id;
    let planCode = 'FREE';
    
    // Mapear price_id para plan_code (você deve ajustar conforme seus price_ids)
    switch (priceId) {
      case process.env.STRIPE_START_PRICE_ID:
        planCode = 'START';
        break;
      case process.env.STRIPE_PRO_PRICE_ID:
        planCode = 'PRO';
        break;
      case process.env.STRIPE_SUPER_PLUS_PRICE_ID:
        planCode = 'SUPER_PLUS';
        break;
    }

    // Aqui você implementaria a lógica para atualizar no banco de dados
    // Por exemplo, usando Supabase ou sua API de banco de dados
    console.log(`Atualizando assinatura para ${email} com plano ${planCode}`);
    
  } catch (error) {
    console.error('Erro ao atualizar assinatura:', error);
  }
};

// Função para cancelar assinatura
const cancelSubscription = async (subscription: Stripe.Subscription) => {
  try {
    const customerId = subscription.customer as string;
    const customer = await stripe.customers.retrieve(customerId);
    
    if (customer.deleted) {
      console.error('Cliente foi deletado');
      return;
    }

    const email = (customer as Stripe.Customer).email;
    if (!email) {
      console.error('Email do cliente não encontrado');
      return;
    }

    // Aqui você implementaria a lógica para cancelar no banco de dados
    console.log(`Cancelando assinatura para ${email}`);
    
  } catch (error) {
    console.error('Erro ao cancelar assinatura:', error);
  }
};

// Função para processar pagamento bem-sucedido
const processSuccessfulPayment = async (invoice: Stripe.Invoice) => {
  try {
    if (invoice.subscription) {
      const subscription = await stripe.subscriptions.retrieve(invoice.subscription as string);
      await updateSubscription(subscription);
    }
  } catch (error) {
    console.error('Erro ao processar pagamento bem-sucedido:', error);
  }
};

// Função para processar falha no pagamento
const processFailedPayment = async (invoice: Stripe.Invoice) => {
  try {
    const customerId = invoice.customer as string;
    const customer = await stripe.customers.retrieve(customerId);
    
    if (customer.deleted) {
      console.error('Cliente foi deletado');
      return;
    }

    const email = (customer as Stripe.Customer).email;
    if (!email) {
      console.error('Email do cliente não encontrado');
      return;
    }

    // Aqui você implementaria a lógica para lidar com falha no pagamento
    console.log(`Falha no pagamento para ${email}`);
    
  } catch (error) {
    console.error('Erro ao processar falha no pagamento:', error);
  }
};

// Função para verificar status do pagamento
export const getPaymentStatus = async (req: Request, res: Response) => {
  try {
    const { paymentIntentId } = req.params;

    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);

    res.json({
      status: paymentIntent.status,
      amount: paymentIntent.amount,
      currency: paymentIntent.currency,
      metadata: paymentIntent.metadata,
    });
  } catch (error) {
    console.error('Erro ao verificar status do pagamento:', error);
    res.status(500).json({ 
      error: 'Erro ao verificar status do pagamento',
      message: error instanceof Error ? error.message : 'Erro desconhecido'
    });
  }
};

// Função para cancelar Payment Intent
export const cancelPaymentIntent = async (req: Request, res: Response) => {
  try {
    const { paymentIntentId } = req.params;

    const paymentIntent = await stripe.paymentIntents.cancel(paymentIntentId);

    res.json({
      status: paymentIntent.status,
      message: 'Payment Intent cancelado com sucesso'
    });
  } catch (error) {
    console.error('Erro ao cancelar Payment Intent:', error);
    res.status(500).json({ 
      error: 'Erro ao cancelar pagamento',
      message: error instanceof Error ? error.message : 'Erro desconhecido'
    });
  }
};