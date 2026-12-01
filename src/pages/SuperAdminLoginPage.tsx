import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useSuperAdmin } from '@/contexts/SuperAdminContext';
import { SUPER_ADMIN_CONFIG } from '@/config/superAdmin';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, Mail, Key, AlertCircle, ShieldCheck } from 'lucide-react';

const SuperAdminLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, loginWithKey, isAuthenticated, loading, error } = useSuperAdmin();
  
  // Estados para formulários
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [accessKey, setAccessKey] = useState('');
  const [activeTab, setActiveTab] = useState<string>('email');
  
  // Estado para reenvio de email
  const [resendingEmail, setResendingEmail] = useState(false);
  const [emailResent, setEmailResent] = useState(false);
  
  // Redirecionar se já estiver autenticado
  useEffect(() => {
    if (isAuthenticated) {
      const from = location.state?.from || SUPER_ADMIN_CONFIG.routes.dashboard;
      navigate(from, { replace: true });
    }
  }, [isAuthenticated, navigate, location.state]);
  
  // Handler para login com email/senha
  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    await login(email, password);
  };
  
  // Handler para login com chave de acesso
  const handleKeyLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    await loginWithKey(accessKey);
  };
  
  // Handler para reenvio de email de confirmação
  const handleResendConfirmation = async () => {
    setResendingEmail(true);
    setEmailResent(false);
    
    try {
      const { error } = await fetch('/api/resend-confirmation', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email }),
      }).then(res => res.json());
      
      if (error) throw new Error(error);
      
      setEmailResent(true);
    } catch (err: any) {
      console.error('Erro ao reenviar email:', err);
      setEmailResent(false);
    } finally {
      setResendingEmail(false);
    }
  };
  
  // Verificar se o erro é de email não confirmado
  const isEmailNotConfirmedError = error?.includes('Email not confirmed') || error?.includes('email não foi confirmado');
  
  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold">Acesso Administrativo</CardTitle>
          <CardDescription>
            Faça login como Super Admin para acessar o painel administrativo
          </CardDescription>
        </CardHeader>
        
        <CardContent>
          <Tabs defaultValue="email" value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid grid-cols-2 mb-6">
              <TabsTrigger value="email" className="flex items-center gap-2">
                <Mail className="h-4 w-4" />
                <span>Email</span>
              </TabsTrigger>
              <TabsTrigger value="key" className="flex items-center gap-2">
                <Key className="h-4 w-4" />
                <span>Chave de Acesso</span>
              </TabsTrigger>
            </TabsList>
            
            {/* Exibir erros gerais */}
            {error && !isEmailNotConfirmedError && (
              <Alert variant="destructive" className="mb-4">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            
            {/* Tab de login com email */}
            <TabsContent value="email">
              <form onSubmit={handleEmailLogin} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="admin@exemplo.com"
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
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>
                
                {/* Erro de email não confirmado */}
                {isEmailNotConfirmedError && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription className="flex flex-col gap-2">
                      <span>Email não confirmado. Por favor, verifique sua caixa de entrada.</span>
                      <div className="text-sm mt-1">
                        <strong>Super Admin:</strong> Se você é o Super Admin configurado no sistema, 
                        o login será processado mesmo sem confirmação de email.
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleResendConfirmation}
                        disabled={resendingEmail || emailResent}
                      >
                        {resendingEmail ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Reenviando...
                          </>
                        ) : emailResent ? (
                          <>
                            <ShieldCheck className="h-4 w-4 mr-2" />
                            Email reenviado!
                          </>
                        ) : (
                          'Reenviar email de confirmação'
                        )}
                      </Button>
                    </AlertDescription>
                  </Alert>
                )}
                
                <Button 
                  type="submit" 
                  className="w-full" 
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Entrando...
                    </>
                  ) : (
                    'Entrar'
                  )}
                </Button>
              </form>
            </TabsContent>
            
            {/* Tab de login com chave */}
            <TabsContent value="key">
              <form onSubmit={handleKeyLogin} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="accessKey">Chave de Acesso</Label>
                  <Input
                    id="accessKey"
                    type="password"
                    placeholder="Chave de acesso do administrador"
                    value={accessKey}
                    onChange={(e) => setAccessKey(e.target.value)}
                    required
                  />
                </div>
                
                <Alert className="bg-amber-50 text-amber-800 border-amber-200">
                  <AlertCircle className="h-4 w-4 text-amber-600" />
                  <AlertDescription>
                    Este método de acesso é alternativo e deve ser usado apenas quando o método principal não estiver disponível.
                  </AlertDescription>
                </Alert>
                
                <Button 
                  type="submit" 
                  className="w-full" 
                  disabled={loading}
                  variant="outline"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Verificando...
                    </>
                  ) : (
                    'Acessar com Chave'
                  )}
                </Button>
              </form>
            </TabsContent>
          </Tabs>
        </CardContent>
        
        <CardFooter className="flex justify-center text-sm text-gray-500">
          Sistema de acesso administrativo seguro
        </CardFooter>
      </Card>
    </div>
  );
};

export default SuperAdminLoginPage;
