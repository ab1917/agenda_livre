import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

export const usePasswordRecovery = () => {
  const [isPasswordReset, setIsPasswordReset] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const handleRecoveryFlow = async () => {
      const urlParams = new URLSearchParams(window.location.search);
      const hashParams = new URLSearchParams(window.location.hash.substring(1));
      
      // Verificar erros primeiro
      const error = hashParams.get('error');
      const errorCode = hashParams.get('error_code');
      
      if (error === 'access_denied' && errorCode === 'otp_expired') {
        setError('Link de recuperação expirado. Solicite um novo link.');
        return;
      }
      
      // Verificar tokens de recuperação
      const accessToken = urlParams.get('access_token') || hashParams.get('access_token');
      const refreshToken = urlParams.get('refresh_token') || hashParams.get('refresh_token');
      const tokenType = urlParams.get('type') || hashParams.get('type');
      const resetParam = urlParams.get('reset') || hashParams.get('reset');
      
      if (resetParam === 'true' || (accessToken && tokenType === 'recovery')) {
        setIsPasswordReset(true);
        
        if (accessToken && refreshToken) {
          setIsLoading(true);
          try {
            const { error } = await supabase.auth.setSession({
              access_token: accessToken,
              refresh_token: refreshToken
            });
            
            if (error) {
              setError('Link de recuperação inválido ou expirado.');
              setIsPasswordReset(false);
            }
          } catch (err) {
            setError('Erro ao processar link de recuperação.');
            setIsPasswordReset(false);
          } finally {
            setIsLoading(false);
          }
        }
      }
    };
    
    handleRecoveryFlow();
  }, []);
  
  const sendRecoveryEmail = async (email: string) => {
    setIsLoading(true);
    setError('');
    
    try {
      if (!email || !email.includes('@')) {
        throw new Error('Por favor, digite um email válido');
      }
      
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`
      });
      
      if (error) {
        if (error.message?.includes('rate_limit')) {
          throw new Error('Muitas tentativas. Aguarde alguns minutos.');
        }
        if (error.message?.includes('Error sending recovery email')) {
          throw new Error('Serviço de email temporariamente indisponível.');
        }
        throw error;
      }
      
      return { success: true };
    } catch (err: any) {
      setError(err.message || 'Erro ao enviar email de recuperação');
      return { success: false, error: err.message };
    } finally {
      setIsLoading(false);
    }
  };
  
  const updatePassword = async (newPassword: string, confirmPassword: string) => {
    setIsLoading(true);
    setError('');
    
    try {
      if (newPassword !== confirmPassword) {
        throw new Error('As senhas não coincidem');
      }
      
      if (newPassword.length < 8) {
        throw new Error('A senha deve ter pelo menos 8 caracteres');
      }
      
      // Validação adicional de força da senha
      const hasUpperCase = /[A-Z]/.test(newPassword);
      const hasLowerCase = /[a-z]/.test(newPassword);
      const hasNumbers = /\d/.test(newPassword);
      
      if (!hasUpperCase || !hasLowerCase || !hasNumbers) {
        throw new Error('A senha deve conter pelo menos uma letra maiúscula, uma minúscula e um número');
      }
      
      const { error } = await supabase.auth.updateUser({
        password: newPassword
      });
      
      if (error) throw error;
      
      return { success: true };
    } catch (err: any) {
      setError(err.message || 'Erro ao atualizar senha');
      return { success: false, error: err.message };
    } finally {
      setIsLoading(false);
    }
  };
  
  return {
    isPasswordReset,
    error,
    isLoading,
    sendRecoveryEmail,
    updatePassword,
    setError
  };
};