import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { CheckCircle2, XCircle, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabasePublic } from '@/integrations/supabase/publicClient';

export default function BookingSuccessPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [updating, setUpdating] = useState(true);

  const status = searchParams.get('status') || searchParams.get('collection_status');
  const externalReference = searchParams.get('external_reference'); // UUID do payment
  const paymentId = searchParams.get('payment_id') || searchParams.get('collection_id');
  const paymentType = searchParams.get('payment_type');

  const isApproved = status === 'approved';
  const isPending = status === 'pending' || status === 'in_process';

  useEffect(() => {
    if (!externalReference) {
      setUpdating(false);
      return;
    }

    async function updatePayment() {
      try {
        // Atualizar payment no banco
        const newStatus = isApproved ? 'approved' : isPending ? 'pending' : 'rejected';
        const updateData: any = { status: newStatus };
        if (paymentId) updateData.provider_payment_id = paymentId;
        if (isApproved) updateData.paid_at = new Date().toISOString();

        await supabasePublic
          .from('payments')
          .update(updateData)
          .eq('id', externalReference);

        // Se aprovado, confirmar agendamento via payment_id
        if (isApproved) {
          const { data: appt } = await supabasePublic
            .from('appointments')
            .select('id')
            .eq('payment_id', externalReference)
            .single();

          if (appt) {
            await supabasePublic
              .from('appointments')
              .update({ status: 'confirmed', payment_status: 'paid' })
              .eq('id', appt.id);

            // Notificar a janela pai que o pagamento foi confirmado
            if (window.opener) {
              window.opener.postMessage({ type: 'PAYMENT_CONFIRMED', appointmentId: appt.id }, '*');
            }
          }
        }
      } catch (err) {
        console.error('Erro ao atualizar pagamento:', err);
      } finally {
        setUpdating(false);
      }
    }

    updatePayment();
  }, [externalReference, isApproved]);

  if (updating) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md w-full text-center">
        {isApproved ? (
          <>
            <CheckCircle2 className="h-16 w-16 text-green-500 mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-green-700 mb-2">Pagamento confirmado!</h1>
            <p className="text-gray-600 mb-2">Seu agendamento foi confirmado com sucesso.</p>
            {paymentType && (
              <p className="text-sm text-gray-400 mb-6">Método: {paymentType.replace('_', ' ')}</p>
            )}
          </>
        ) : isPending ? (
          <>
            <Clock className="h-16 w-16 text-yellow-500 mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-yellow-700 mb-2">Pagamento em análise</h1>
            <p className="text-gray-600 mb-6">Seu pagamento está sendo processado. Você receberá uma confirmação em breve.</p>
          </>
        ) : (
          <>
            <XCircle className="h-16 w-16 text-red-500 mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-red-700 mb-2">Pagamento não aprovado</h1>
            <p className="text-gray-600 mb-6">Houve um problema com seu pagamento. Tente novamente.</p>
          </>
        )}
        <Button onClick={() => {
          if (window.opener) {
            // Notificar a janela pai antes de fechar
            window.opener.postMessage({ type: 'PAYMENT_CONFIRMED' }, '*');
            setTimeout(() => window.close(), 300);
          } else {
            navigate('/');
          }
        }}>
          Voltar
        </Button>
      </div>
    </div>
  );
}
