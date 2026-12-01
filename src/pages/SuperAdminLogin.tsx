import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { Shield, AlertTriangle, Loader2, Mail, CheckCircle, Key, Lock } from 'lucide-react';
import { useSuperAdmin } from '@/contexts/SuperAdminContext';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { supabase } from '@/integrations/supabase/supabaseManager';

const SuperAdminLogin: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [accessKey, setAccessKey] = useState('');
  const [activeTab, setActiveTab] = useState<string>('supabase');
  const [isEmailNotConfirmed, setIsEmailNotConfirmed] = useState(false);
  const [resendingEmail, setResendingEmail] = useState(false);
  const [emailResent, setEmailResent] = useState(false);
  const navigate = useNavigate();
  
  // Usar o contexto unificado do super admin
  const { login, loginWithKey, loading, error } = useSuperAdmin();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsEmailNotConfirmed(false);
    
    try {
      // Usar o método de login do contexto unificado
      await login(email, password);
      
      // Se o login for bem-sucedido, redirecionar para o dashboard
      navigate('/admin/dashboard');
    } catch (err: any) {
      // Verificar se o erro é de email não confirmado
      if (err.message && (err.message.includes('Email not confirmed') || 
          err.message.includes('email não confirmado') ||
          (err.name === 'AuthApiError' && err.status === 400))) {
        
        // Verificar se o usuário existe fazendo uma tentativa de recuperação de senha
        const { error: checkError } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/admin/reset-password`
        });
        
        if (!checkError) {
          setIsEmailNotConfirmed(true);
        }
      }
    }
  };
  
  const handleKeyLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      // Usar o método de login com chave do contexto unificado
      await loginWithKey(accessKey);
      
      // Se o login for bem-sucedido, redirecionar para o dashboard
      navigate('/admin/dashboard');
    } catch (err) {
      // O erro já será tratado pelo contexto
    }
  };
  
  const handleResendConfirmation = async () => {
    setResendingEmail(true);
    setEmailResent(false);
    // Não precisamos mais do setError pois está sendo gerenciado pelo contexto
    
    try {
      // Reenviar email de confirmação
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email,
        options: {
          emailRedirectTo: `${window.location.origin}/admin/login`
        }
      });
      
      if (error) throw new Error(error.message);
      
      setEmailResent(true);
    } catch (err: any) {
      console.error('Erro ao reenviar email:', err);
      // Tratamos o erro localmente já que não temos mais acesso ao setError
      setEmailResent(false);
    } finally {
      setResendingEmail(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-100">
      <div className="w-full max-w-md p-4">
        <Card className="border-2 border-gray-200">
          <CardHeader className="space-y-1">
            <div className="flex items-center justify-center mb-2">
              <Shield className="h-10 w-10 text-primary" />
            </div>
            <CardTitle className="text-2xl text-center">Admin Login</CardTitle>
            <CardDescription className="text-center">
              Área restrita para administradores do sistema
            </CardDescription>
          </CardHeader>
          <CardContent>
            {error && (
              <Alert className="mb-4 bg-red-50 border-red-200">
                <AlertTriangle className="h-4 w-4 text-red-600" />
                <AlertDescription className="text-red-700">{error}</AlertDescription>
              </Alert>
            )}
            
            {emailResent && (
              <Alert className="mb-4 bg-green-50 border-green-200">
                <CheckCircle className="h-4 w-4 text-green-600" />
                <AlertDescription className="text-green-700">
                  Email de confirmação reenviado com sucesso! Verifique sua caixa de entrada.
                </AlertDescription>
              </Alert>
            )}
            
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="grid w-full grid-cols-2 mb-4">
                <TabsTrigger value="supabase" className="flex items-center gap-2">
                  <Mail className="h-4 w-4" />
                  Login com Email
                </TabsTrigger>
                <TabsTrigger value="key" className="flex items-center gap-2">
                  <Key className="h-4 w-4" />
                  Chave de Acesso
                </TabsTrigger>
              </TabsList>
              
              <TabsContent value="supabase">
                <form onSubmit={handleLogin}>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="email">Email</Label>
                      <Input 
                        id="email" 
                        type="email" 
                        placeholder="admin@agendalivre.com" 
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="password">Senha</Label>
                      <Input 
                        id="password" 
                        type="password" 
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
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
                        Autenticando...
                      </>
                    ) : (
                      'Entrar'
                    )}
                  </Button>
                  
                  {isEmailNotConfirmed && (
                    <Button 
                      type="button" 
                      variant="outline"
                      className="w-full mt-3" 
                      onClick={handleResendConfirmation}
                      disabled={resendingEmail || emailResent}
                    >
                      {resendingEmail ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Reenviando...
                        </>
                      ) : (
                        <>
                          <Mail className="mr-2 h-4 w-4" />
                          Reenviar email de confirmação
                        </>
                      )}
                    </Button>
                  )}
                </form>
              </TabsContent>
              
              <TabsContent value="key">
                <form onSubmit={handleKeyLogin}>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="accessKey">Chave de Acesso</Label>
                      <Input 
                        id="accessKey" 
                        type="password" 
                        placeholder="Digite a chave de acesso" 
                        value={accessKey}
                        onChange={(e) => setAccessKey(e.target.value)}
                        required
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
                        Verificando...
                      </>
                    ) : (
                      <>
                        <Lock className="mr-2 h-4 w-4" />
                        Acessar com Chave
                      </>
                    )}
                  </Button>
                </form>
              </TabsContent>
            </Tabs>
          </CardContent>
          <CardFooter className="flex flex-col items-center border-t pt-4">
            <p className="text-xs text-gray-500 text-center mb-4">
              Esta é uma área restrita. Se você não é um administrador do sistema, 
              por favor retorne para a <Link to="/" className="text-primary hover:underline">página inicial</Link>.
            </p>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
};

export default SuperAdminLogin;
