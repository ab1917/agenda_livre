import express from 'express';
import { 
  createPaymentIntent, 
  handleStripeWebhook, 
  getPaymentStatus, 
  cancelPaymentIntent 
} from '@/api/stripe/create-payment-intent';

const router = express.Router();

// Middleware para parsing JSON (exceto para webhook)
router.use('/webhook', express.raw({ type: 'application/json' }));
router.use(express.json());

// Rota para criar Payment Intent
router.post('/create-payment-intent', createPaymentIntent);

// Rota para webhook do Stripe
router.post('/webhook', handleStripeWebhook);

// Rota para verificar status do pagamento
router.get('/payment-status/:paymentIntentId', getPaymentStatus);

// Rota para cancelar Payment Intent
router.post('/cancel-payment/:paymentIntentId', cancelPaymentIntent);

export default router;