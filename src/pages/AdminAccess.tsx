import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { Key, AlertTriangle, Loader2, Info, Shield } from 'lucide-react';
import { supabase } from '@/integrations/supabase/supabaseManager';

// Chave de acesso temporária (em produção, isso deveria estar em uma variável de ambiente)
const ADMIN_ACCESS_KEY = 'admin123';

const AdminAccess: React.FC = () => {
  const [accessKey, setAccessKey] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  // Verificar se já existe uma sessão de admin
  useEffect(() => {
    const checkAdminSession = async () => {
      const adminSession = localStorage.getItem('admin_session');
      if (adminSession) {
        try {
          const session = JSON.parse(adminSession);
          if (session.expires && new Date(session.expires) > new Date()) {
            navigate('/admin/dashboard-alt');
          } else {
            localStorage.removeItem('admin_session');
          }
        } catch (err) {
          localStorage.removeItem('admin_session');
        }
      }
    };
    
    checkAdminSession();
  }, [navigate]);

  const handleAccess = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      // Verificar a chave de acesso
      if (accessKey !== ADMIN_ACCESS_KEY) {
        throw new Error('Chave de acesso inválida. Verifique e tente novamente.');
      }

      // Criar uma sessão temporária de admin
      const expiryTime = new Date();
      expiryTime.setHours(expiryTime.getHours() + 4); // Sessão válida por 4 horas
      
      const adminSession = {
        accessKey: accessKey,
        created: new Date().toISOString(),
        expires: expiryTime.toISOString(),
        role: 'super_admin'
      };
      
      localStorage.setItem('admin_session', JSON.stringify(adminSession));
      
      // Redirecionar para o painel de admin alternativo
      navigate('/admin/dashboard-alt');
    } catch (err: any) {
      console.error('Erro de acesso:', err);
      setError(err.message || 'Ocorreu um erro durante a verificação. Tente novamente.');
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
            <CardTitle className="text-2xl text-center">Acesso Alternativo</CardTitle>
            <CardDescription className="text-center">
              Acesso para administradores do sistema via chave local
            </CardDescription>
          </CardHeader>
          
          <Alert className="mx-4 mb-2 bg-blue-50 border-blue-200">
            <Info className="h-4 w-4 text-blue-600" />
            <AlertDescription className="text-blue-700 text-sm">
              Este método de acesso alternativo foi implementado para contornar problemas com a autenticação do Supabase.
            </AlertDescription>
          </Alert>
          <CardContent>
            {error && (
              <Alert className="mb-4 bg-red-50 border-red-200">
                <AlertTriangle className="h-4 w-4 text-red-600" />
                <AlertDescription className="text-red-700">{error}</AlertDescription>
              </Alert>
            )}
            <form onSubmit={handleAccess}>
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
                  'Acessar Painel'
                )}
              </Button>
            </form>
          </CardContent>
          <CardFooter className="flex flex-col items-center border-t pt-4">
            <p className="text-xs text-gray-500 text-center mb-4">
              Esta é uma área restrita. Se você não é um administrador do sistema, 
              por favor retorne para a <a href="/" className="text-primary hover:underline">página inicial</a>.
            </p>
            
            <Separator className="my-4" />
            
            <div className="w-full">
              <p className="text-sm text-center mb-3">
                Prefere tentar o login normal?
              </p>
              <Button 
                variant="outline" 
                className="w-full flex items-center justify-center" 
                asChild
              >
                <Link to="/admin/login">
                  <Shield className="mr-2 h-4 w-4" />
                  Login Padrão
                </Link>
              </Button>
            </div>
            
            <div className="w-full mt-4">
              <p className="text-sm text-center mb-3">
                Problemas de autenticação?
              </p>
              <Button 
                variant="outline" 
                className="w-full flex items-center justify-center" 
                asChild
              >
                <Link to="/admin/diagnostic">
                  <Info className="mr-2 h-4 w-4" />
                  Diagnóstico de Autenticação
                </Link>
              </Button>
            </div>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
};

export default AdminAccess;
