import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, AlertCircle, ShieldCheck } from 'lucide-react';
import { SUPER_ADMIN_CONFIG } from '@/config/superAdmin';

/**
 * Página de acesso de emergência para super administradores
 * Esta página não depende de nenhum contexto ou middleware de autenticação
 * e permite acesso direto ao sistema em caso de falha nos métodos normais
 */
const EmergencyAccessPage: React.FC = () => {
  const navigate = useNavigate();
  const [accessKey, setAccessKey] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleEmergencyAccess = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    
    try {
      // Verificação simples da chave de acesso
      // Em produção, isso deve ser mais seguro (ex: hash + salt)
      if (accessKey !== SUPER_ADMIN_CONFIG.credentials.password) {
        throw new Error('Chave de acesso inválida');
      }
      
      // Criar sessão com validade configurável
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + SUPER_ADMIN_CONFIG.token.expiryHours);
      
      const sessionData = {
        key: accessKey,
        accessLevel: 'full', // Nível máximo para acesso de emergência
        expiresAt: expiresAt.toISOString(),
        createdAt: new Date().toISOString(),
        isEmergencyAccess: true
      };
      
      // Salvar sessão no localStorage
      localStorage.setItem('admin_session', JSON.stringify(sessionData));
      
      // Redirecionar para o dashboard
      navigate('/admin/dashboard');
    } catch (err: any) {
      console.error('Erro no acesso de emergência:', err);
      setError(err.message || 'Erro ao verificar acesso');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold">Acesso de Emergência</CardTitle>
          <CardDescription>
            Este é um método de acesso alternativo para situações de emergência
          </CardDescription>
        </CardHeader>
        
        <CardContent>
          {error && (
            <Alert variant="destructive" className="mb-4">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          
          <form onSubmit={handleEmergencyAccess} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="emergencyKey">Chave de Acesso de Emergência</Label>
              <Input
                id="emergencyKey"
                type="password"
                placeholder="Digite a chave de acesso de emergência"
                value={accessKey}
                onChange={(e) => setAccessKey(e.target.value)}
                required
              />
            </div>
            
            <Alert className="bg-amber-50 text-amber-800 border-amber-200">
              <AlertCircle className="h-4 w-4 text-amber-600" />
              <AlertDescription>
                Este método de acesso ignora todos os sistemas de autenticação normais e deve ser usado apenas em situações de emergência.
              </AlertDescription>
            </Alert>
            
            <Button 
              type="submit" 
              className="w-full" 
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Verificando...
                </>
              ) : (
                'Acessar Sistema'
              )}
            </Button>
          </form>
        </CardContent>
        
        <CardFooter className="flex justify-center text-sm text-gray-500">
          Acesso de emergência para administradores do sistema
        </CardFooter>
      </Card>
    </div>
  );
};

export default EmergencyAccessPage;
