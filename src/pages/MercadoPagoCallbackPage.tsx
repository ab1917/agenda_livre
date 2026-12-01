import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2, CheckCircle2, XCircle } from 'lucide-react';
import { supabasePublic } from '@/integrations/supabase/publicClient';
import { useAuth } from '@/contexts/AuthContext';

export default function MercadoPagoCallbackPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('Conectando sua conta Mercado Pago...');

  useEffect(() => {
    const code = searchParams.get('code');
    const state = searchParams.get('state');
    const error = searchParams.get('error');

    if (error) {
      setStatus('error');
      setMessage('Autorização negada pelo Mercado Pago.');
      setTimeout(() => navigate('/app/payment-settings'), 3000);
      return;
    }

    if (!code || !state) {
      setStatus('error');
      setMessage('Parâmetros inválidos no retorno do Mercado Pago.');
      setTimeout(() => navigate('/app/payment-settings'), 3000);
      return;
    }

    async function handleCallback() {
      try {
        const { data, error: fnError } = await supabasePublic.functions.invoke('mercadopago-oauth', {
          body: { code, state },
          headers: { 'x-action': 'callback' },
        });

        // A função usa query param ?action=callback, então chamamos via fetch direto
        const res = await fetch(
          `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/mercadopago-oauth?action=callback`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'apikey': import.meta.env.VITE_SUPABASE_ANON_KEY,
              'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
            },
            body: JSON.stringify({ code, state }),
          }
        );

        const result = await res.json();

        if (!res.ok || result.error) {
          throw new Error(result.error || 'Erro ao conectar conta');
        }

        setStatus('success');
        setMessage('Conta Mercado Pago conectada com sucesso!');
        setTimeout(() => navigate('/app/payment-settings'), 2500);
      } catch (err: any) {
        console.error('Erro no callback MP:', err);
        setStatus('error');
        setMessage(err.message || 'Erro ao conectar conta Mercado Pago.');
        setTimeout(() => navigate('/app/payment-settings'), 3000);
      }
    }

    handleCallback();
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="bg-white rounded-xl shadow-md p-8 max-w-sm w-full text-center">
        {status === 'loading' && (
          <>
            <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto mb-4" />
            <p className="text-gray-700">{message}</p>
          </>
        )}
        {status === 'success' && (
          <>
            <CheckCircle2 className="h-12 w-12 text-green-500 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-green-700 mb-2">Conectado!</h2>
            <p className="text-gray-600">{message}</p>
          </>
        )}
        {status === 'error' && (
          <>
            <XCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-red-700 mb-2">Erro</h2>
            <p className="text-gray-600">{message}</p>
          </>
        )}
      </div>
    </div>
  );
}
