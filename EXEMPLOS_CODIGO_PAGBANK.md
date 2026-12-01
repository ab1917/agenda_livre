# 💻 Exemplos de Código: PagBank

## 📋 Índice
1. [Componente de Checkout](#componente-de-checkout)
2. [Split de Pagamento](#split-de-pagamento)
3. [Parcelamento](#parcelamento)
4. [Reembolsos](#reembolsos)
5. [Dashboard de Transações](#dashboard-de-transações)

---

## 🛒 Componente de Checkout

### CheckoutPagBank.tsx

```typescript
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { QrCode, CreditCard, Loader2 } from 'lucide-react';
import { PagBankService } from '@/services/payment/providers/PagBankService';

interface CheckoutPagBankProps {
  professionalId: string;
  appointmentId: string;
  amount: number;
  description: string;
  clientData: {
    name: string;
    email: string;
    phone: string;
  };
  onSuccess: (paymentId: string) => void;
  onError: (error: string) => void;
}

export function CheckoutPagBank({
  professionalId,
  appointmentId,
  amount,
  description,
  clientData,
  onSuccess,
  onError
}: CheckoutPagBankProps) {
  const [paymentMethod, setPaymentMethod] = useState<'pix' | 'credit_card'>('pix');
  const [isProcessing, setIsProcessing] = useState(false);
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [qrCodeText, setQrCodeText] = useState<string | null>(null);
  const [paymentLink, setPaymentLink] = useState<string | null>(null);

  const handlePayment = async () => {
    setIsProcessing(true);
    try {
      const pagbankService = new PagBankService();
      
      const response = await pagbankService.createPayment({
        professionalId,
        appointmentId,
        amount,
        description,
        paymentMethod,
        clientData
      });

      if (response.success) {
        if (paymentMethod === 'pix') {
          setQrCode(response.qrCode);
          setQrCodeText(response.qrCodeText);
        } else {
          setPaymentLink(response.paymentLink);
          // Redirecionar para link de pagamento
          if (response.paymentLink) {
            window.location.href = response.paymentLink;
          }
        }
        onSuccess(response.paymentId);
      }
    } catch (error: any) {
      onError(error.message || 'Erro ao processar pagamento');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <Card className="p-6 space-y-6">
      <div className="text-center">
        <h3 className="text-2xl font-bold">R$ {amount.toFixed(2)}</h3>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>

      {/* Seletor de método */}
      <div className="grid grid-cols-2 gap-4">
        <Button
          variant={paymentMethod === 'pix' ? 'default' : 'outline'}
          onClick={() => setPaymentMethod('pix')}
          className="h-20"
        >
          <QrCode className="mr-2 h-5 w-5" />
          PIX
        </Button>
        <Button
          variant={paymentMethod === 'credit_card' ? 'default' : 'outline'}
          onClick={() => setPaymentMethod('credit_card')}
          className="h-20"
        >
          <CreditCard className="mr-2 h-5 w-5" />
          Cartão
        </Button>
      </div>

      {/* QR Code PIX */}
      {qrCode && qrCodeText && (
        <div className="space-y-4">
          <div className="flex justify-center">
            <img src={qrCode} alt="QR Code PIX" className="w-64 h-64" />
          </div>
          <div className="space-y-2">
            <p className="text-sm font-medium">Ou copie o código:</p>
            <div className="flex gap-2">
              <input
                type="text"
                value={qrCodeText}
                readOnly
                className="flex-1 px-3 py-2 text-sm border rounded"
              />
              <Button
                size="sm"
                onClick={() => {
                  navigator.clipboard.writeText(qrCodeText);
                }}
              >
                Copiar
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Botão de pagamento */}
      {!qrCode && !paymentLink && (
        <Button
          onClick={handlePayment}
          disabled={isProcessing}
          className="w-full"
          size="lg"
        >
          {isProcessing ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Processando...
            </>
          ) : (
            `Pagar com ${paymentMethod === 'pix' ? 'PIX' : 'Cartão'}`
          )}
        </Button>
      )}
    </Card>
  );
}
```

---

## 💰 Split de Pagamento

### Implementar Comissão da Plataforma

```typescript
// supabase/functions/pagbank-payment/index.ts

// Adicionar split no payload
const platformFeePercent = 5; // 5% de comissão
const platformFee = Math.round(amountCents * (platformFeePercent / 100));
const professionalAmount = amountCents - platformFee;

const pbPayload = {
  reference_id: internalPaymentId,
  // ... outros campos
  charges: [{
    // ... configuração do charge
    amount: { value: amountCents, currency: 'BRL' },
    // Split de pagamento
    splits: [
      {
        // Profissional recebe 95%
        method: 'FIXED',
        receiver: {
          account: { id: settings.mp_user_id } // ID da conta do profissional
        },
        amount: { value: professionalAmount }
      },
      {
        // Plataforma recebe 5%
        method: 'FIXED',
        receiver: {
          account: { id: PLATFORM_ACCOUNT_ID } // ID da conta da plataforma
        },
        amount: { value: platformFee }
      }
    ]
  }]
};
```



---

## 💳 Parcelamento

### Adicionar Suporte a Parcelas

```typescript
// src/components/payment/InstallmentSelector.tsx

interface InstallmentSelectorProps {
  amount: number;
  maxInstallments: number;
  interestRate: number;
  interestFreeInstallments: number;
  onSelect: (installments: number, totalAmount: number) => void;
}

export function InstallmentSelector({
  amount,
  maxInstallments,
  interestRate,
  interestFreeInstallments,
  onSelect
}: InstallmentSelectorProps) {
  const calculateInstallment = (installments: number) => {
    if (installments <= interestFreeInstallments) {
      return {
        installmentValue: amount / installments,
        totalAmount: amount,
        hasInterest: false
      };
    }
    
    // Juros compostos
    const monthlyRate = interestRate / 100;
    const totalWithInterest = amount * Math.pow(1 + monthlyRate, installments);
    
    return {
      installmentValue: totalWithInterest / installments,
      totalAmount: totalWithInterest,
      hasInterest: true
    };
  };

  return (
    <div className="space-y-2">
      <label className="text-sm font-medium">Parcelas</label>
      <select
        className="w-full border rounded px-3 py-2"
        onChange={(e) => {
          const installments = parseInt(e.target.value);
          const calc = calculateInstallment(installments);
          onSelect(installments, calc.totalAmount);
        }}
      >
        {Array.from({ length: maxInstallments }, (_, i) => i + 1).map(n => {
          const calc = calculateInstallment(n);
          return (
            <option key={n} value={n}>
              {n}x de R$ {calc.installmentValue.toFixed(2)}
              {calc.hasInterest && ` (Total: R$ ${calc.totalAmount.toFixed(2)})`}
              {!calc.hasInterest && n > 1 && ' sem juros'}
            </option>
          );
        })}
      </select>
    </div>
  );
}
```

### Atualizar Edge Function para Parcelamento

```typescript
// supabase/functions/pagbank-payment/index.ts

const {
  installments = 1,
  // ... outros campos
} = await req.json();

// Validar número de parcelas
const { data: settings } = await supabase
  .from('payment_settings')
  .select('interest_free_installments, interest_rate')
  .eq('professional_id', professionalId)
  .single();

const maxInstallments = 12;
if (installments < 1 || installments > maxInstallments) {
  return json({ error: 'Número de parcelas inválido' }, 400);
}

// Calcular valor com juros se necessário
let finalAmount = amountCents;
if (installments > (settings.interest_free_installments || 1)) {
  const monthlyRate = (settings.interest_rate || 0) / 100;
  finalAmount = Math.round(amountCents * Math.pow(1 + monthlyRate, installments));
}

const pbPayload = {
  // ... outros campos
  charges: [{
    amount: { value: finalAmount, currency: 'BRL' },
    payment_method: {
      type: 'CREDIT_CARD',
      installments: installments,
      capture: true
    }
  }]
};
```

---

## 🔄 Reembolsos

### Processar Estorno

```typescript
// supabase/functions/pagbank-refund/index.ts

import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

const PB_API_URL = Deno.env.get("PAGBANK_SANDBOX") === "true"
  ? "https://sandbox.api.pagseguro.com"
  : "https://api.pagseguro.com";

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { paymentId, amount, reason } = await req.json();

    // 1. Buscar pagamento
    const { data: payment, error: paymentError } = await supabase
      .from('payments')
      .select('*, payment_settings!inner(access_token)')
      .eq('id', paymentId)
      .single();

    if (paymentError || !payment) {
      return json({ error: 'Pagamento não encontrado' }, 404);
    }

    if (payment.status !== 'approved') {
      return json({ error: 'Apenas pagamentos aprovados podem ser reembolsados' }, 400);
    }

    // 2. Chamar API PagBank para reembolso
    const refundAmount = amount || payment.amount;
    const refundPayload = {
      amount: { value: Math.round(refundAmount * 100) }
    };

    const response = await fetch(
      `${PB_API_URL}/charges/${payment.provider_payment_id}/refund`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${payment.payment_settings.access_token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(refundPayload)
      }
    );

    if (!response.ok) {
      const error = await response.json();
      return json({ error: 'Erro ao processar reembolso', details: error }, 400);
    }

    // 3. Atualizar status
    await supabase
      .from('payments')
      .update({
        status: 'refunded',
        refunded_at: new Date().toISOString(),
        refund_reason: reason || null
      })
      .eq('id', paymentId);

    // 4. Atualizar agendamento
    await supabase
      .from('appointments')
      .update({
        status: 'cancelled',
        payment_status: 'refunded'
      })
      .eq('payment_id', paymentId);

    return json({ success: true, refundedAmount: refundAmount });

  } catch (err: any) {
    console.error('Erro na função pagbank-refund:', err);
    return json({ error: err.message }, 500);
  }
});

function json(data: any, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}
```

### Componente de Reembolso

```typescript
// src/components/payment/RefundButton.tsx

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/hooks/use-toast';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '@/config/supabase';

interface RefundButtonProps {
  paymentId: string;
  maxAmount: number;
  onRefunded?: () => void;
}

export function RefundButton({ paymentId, maxAmount, onRefunded }: RefundButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [amount, setAmount] = useState(maxAmount);
  const [reason, setReason] = useState('');

  const handleRefund = async () => {
    if (amount <= 0 || amount > maxAmount) {
      toast({ title: 'Erro', description: 'Valor inválido', variant: 'destructive' });
      return;
    }

    setIsProcessing(true);
    try {
      const response = await fetch(`${SUPABASE_URL}/functions/v1/pagbank-refund`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': SUPABASE_ANON_KEY,
          'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
        },
        body: JSON.stringify({ paymentId, amount, reason })
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Erro ao processar reembolso');
      }

      toast({ title: 'Sucesso', description: 'Reembolso processado com sucesso' });
      setIsOpen(false);
      if (onRefunded) onRefunded();
    } catch (error: any) {
      toast({ title: 'Erro', description: error.message, variant: 'destructive' });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <>
      <Button variant="destructive" onClick={() => setIsOpen(true)}>
        Reembolsar
      </Button>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Processar Reembolso</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Valor</label>
              <Input
                type="number"
                step="0.01"
                max={maxAmount}
                value={amount}
                onChange={(e) => setAmount(parseFloat(e.target.value))}
              />
              <p className="text-xs text-muted-foreground mt-1">
                Máximo: R$ {maxAmount.toFixed(2)}
              </p>
            </div>
            <div>
              <label className="text-sm font-medium">Motivo (opcional)</label>
              <Textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Descreva o motivo do reembolso..."
              />
            </div>
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setIsOpen(false)}>
                Cancelar
              </Button>
              <Button
                variant="destructive"
                onClick={handleRefund}
                disabled={isProcessing}
              >
                {isProcessing ? 'Processando...' : 'Confirmar Reembolso'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
```

---

## 📊 Dashboard de Transações

### Página de Transações

```typescript
// src/pages/TransactionsPage.tsx

import { useEffect, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { RefundButton } from '@/components/payment/RefundButton';

interface Transaction {
  id: string;
  amount: number;
  status: string;
  payment_method: string;
  client_name: string;
  created_at: string;
  paid_at: string | null;
}

export function TransactionsPage() {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadTransactions();
  }, [user]);

  const loadTransactions = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from('payments')
      .select('*')
      .eq('professional_id', user.id)
      .eq('provider', 'pagbank')
      .order('created_at', { ascending: false });

    if (!error && data) {
      setTransactions(data);
    }
    setIsLoading(false);
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, any> = {
      approved: 'default',
      pending: 'secondary',
      rejected: 'destructive',
      refunded: 'outline'
    };
    return <Badge variant={variants[status] || 'secondary'}>{status}</Badge>;
  };

  if (isLoading) {
    return <div>Carregando...</div>;
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <h1 className="text-3xl font-bold">Transações PagBank</h1>

      <div className="grid gap-4">
        {transactions.map(tx => (
          <Card key={tx.id} className="p-4">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold">R$ {tx.amount.toFixed(2)}</span>
                  {getStatusBadge(tx.status)}
                </div>
                <p className="text-sm text-muted-foreground">
                  {tx.client_name} • {tx.payment_method}
                </p>
                <p className="text-xs text-muted-foreground">
                  {new Date(tx.created_at).toLocaleString('pt-BR')}
                </p>
              </div>
              <div>
                {tx.status === 'approved' && (
                  <RefundButton
                    paymentId={tx.id}
                    maxAmount={tx.amount}
                    onRefunded={loadTransactions}
                  />
                )}
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
```

---

**Última atualização**: 02/03/2026  
**Versão**: 1.0.0
