import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2, CheckCircle2, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function PagBankCallbackPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const code = searchParams.get('code');
    const state = searchParams.get('state');
    const error = searchParams.get('error');

    if (error) {
      setErrorMsg('Autorização negada pelo PagBank.');
      setStatus('error');
      return;
    }

    if (!code || !state) {
      setErrorMsg('Parâmetros inválidos na URL de retorno.');
      setStatus('error');
      return;
    }

    async function handleCallback() {
      try {
        const res = await fetch(
          `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/pagbank-oauth?action=callback`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
            },
            body: JSON.stringify({ code, state }),
          }
        );

        const result = await res.json();

        if (!res.ok || result.error) {
          throw new Error(result.error || 'Erro ao processar autorização');
        }

        setStatus('success');
        setTimeout(() => navigate('/app/payment-settings'), 2500);
      } catch (err: any) {
        setErrorMsg(err.message || 'Erro ao conectar conta PagBank');
        setStatus('error');
      }
    }

    handleCallback();
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="bg-white rounded-xl shadow-md p-8 max-w-sm w-full text-center space-y-4">
        {status === 'loading' && (
          <>
            <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto" />
            <p className="text-gray-600">Conectando sua conta PagBank...</p>
          </>
        )}
        {status === 'success' && (
          <>
            <CheckCircle2 className="h-12 w-12 text-green-500 mx-auto" />
            <h2 className="text-lg font-semibold">PagBank conectado!</h2>
            <p className="text-gray-500 text-sm">Redirecionando para as configurações...</p>
          </>
        )}
        {status === 'error' && (
          <>
            <XCircle className="h-12 w-12 text-red-500 mx-auto" />
            <h2 className="text-lg font-semibold">Erro na conexão</h2>
            <p className="text-gray-500 text-sm">{errorMsg}</p>
            <Button onClick={() => navigate('/app/payment-settings')} variant="outline">
              Voltar às configurações
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
