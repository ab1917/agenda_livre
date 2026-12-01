import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { Shield, AlertTriangle, Loader2, Key, Info, CheckCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/supabaseManager';

const ResetPassword: React.FC = () => {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [hashParams, setHashParams] = useState<Record<string, string>>({});
  const navigate = useNavigate();
  const location = useLocation();

  // Extrair parâmetros da URL
  useEffect(() => {
    try {
      // Verificar se há um hash na URL
      if (location.hash) {
        // Remover o # inicial
        const hash = location.hash.substring(1);
        // Separar os parâmetros
        const params: Record<string, string> = {};
        hash.split('&').forEach(pair => {
          const [key, value] = pair.split('=');
          if (key && value) {
            params[key] = decodeURIComponent(value);
          }
        });
        
        setHashParams(params);
        
        // Log para diagnóstico
        console.log('Parâmetros de hash encontrados:', params);
      } else {
        console.log('Nenhum hash encontrado na URL');
      }
    } catch (err) {
      console.error('Erro ao processar parâmetros da URL:', err);
    }
  }, [location]);

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      // Validar senha
      if (password.length < 6) {
        throw new Error('A senha deve ter pelo menos 6 caracteres');
      }

      // Verificar se as senhas coincidem
      if (password !== confirmPassword) {
        throw new Error('As senhas não coincidem');
      }

      // Verificar se temos um token de acesso
      if (!hashParams.access_token) {
        throw new Error('Token de redefinição de senha não encontrado na URL');
      }

      // Atualizar a senha usando o token de acesso
      const { error } = await supabase.auth.updateUser({
        password: password
      });

      if (error) {
        throw new Error(error.message);
      }

      // Sucesso
      setSuccess(true);
      
      // Limpar campos
      setPassword('');
      setConfirmPassword('');
      
      // Redirecionar após alguns segundos
      setTimeout(() => {
        if (location.pathname.includes('/admin')) {
          navigate('/admin/login');
        } else {
          navigate('/login');
        }
      }, 5000);
      
    } catch (err: any) {
      console.error('Erro ao redefinir senha:', err);
      setError(err.message || 'Ocorreu um erro ao redefinir sua senha. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-100">
      <div className="w-full max-w-md p-4">
        <Card className="border-2 border-gray-200">
          <CardHeader className="space-y-1">
            <div className="flex items-center justify-center mb-2">
              <Key className="h-10 w-10 text-primary" />
            </div>
            <CardTitle className="text-2xl text-center">Redefinir Senha</CardTitle>
            <CardDescription className="text-center">
              Digite sua nova senha abaixo
            </CardDescription>
          </CardHeader>
          
          {!hashParams.access_token && (
            <Alert className="mx-4 mb-4 bg-amber-50 border-amber-200">
              <Info className="h-4 w-4 text-amber-600" />
              <AlertDescription className="text-amber-700">
                Link de redefinição de senha inválido ou expirado. Solicite um novo link.
              </AlertDescription>
            </Alert>
          )}
          
          <CardContent>
            {error && (
              <Alert className="mb-4 bg-red-50 border-red-200">
                <AlertTriangle className="h-4 w-4 text-red-600" />
                <AlertDescription className="text-red-700">{error}</AlertDescription>
              </Alert>
            )}
            
            {success && (
              <Alert className="mb-4 bg-green-50 border-green-200">
                <CheckCircle className="h-4 w-4 text-green-600" />
                <AlertDescription className="text-green-700">
                  Senha redefinida com sucesso! Você será redirecionado em alguns segundos...
                </AlertDescription>
              </Alert>
            )}
            
            {hashParams.access_token && !success && (
              <form onSubmit={handleResetPassword}>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="password">Nova Senha</Label>
                    <Input 
                      id="password" 
                      type="password" 
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Digite sua nova senha"
                      required
                      disabled={loading}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="confirmPassword">Confirmar Senha</Label>
                    <Input 
                      id="confirmPassword" 
                      type="password" 
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Digite novamente sua nova senha"
                      required
                      disabled={loading}
                    />
                  </div>
                </div>
                <Button 
                  type="submit" 
                  className="w-full mt-6" 
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Processando...
                    </>
                  ) : (
                    'Redefinir Senha'
                  )}
                </Button>
              </form>
            )}
          </CardContent>
          <CardFooter className="flex flex-col items-center border-t pt-4">
            <p className="text-xs text-gray-500 text-center mb-4">
              Lembrou sua senha? {' '}
              <a 
                href={location.pathname.includes('/admin') ? '/admin/login' : '/login'} 
                className="text-primary hover:underline"
              >
                Voltar para o login
              </a>
            </p>
            
            {!hashParams.access_token && (
              <>
                <Separator className="my-4" />
                <div className="w-full">
                  <Button 
                    variant="outline" 
                    className="w-full flex items-center justify-center" 
                    onClick={() => navigate(location.pathname.includes('/admin') ? '/admin/login' : '/login')}
                  >
                    <Shield className="mr-2 h-4 w-4" />
                    Voltar para o Login
                  </Button>
                </div>
              </>
            )}
          </CardFooter>
        </Card>
      </div>
    </div>
  );
};

export default ResetPassword;
