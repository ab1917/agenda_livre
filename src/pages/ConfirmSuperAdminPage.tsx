import React, { useState } from "react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle, CheckCircle, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/singletonClient";
import { SUPER_ADMIN_CONFIG } from "@/config/superAdmin";

const ConfirmSuperAdminPage = () => {
  const [email, setEmail] = useState(SUPER_ADMIN_CONFIG.credentials.email || "");
  const [secretKey, setSecretKey] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{success?: boolean; message?: string} | null>(null);

  const handleConfirmEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setResult(null);

    try {
      const { data, error } = await supabase.rpc(
        'confirm_super_admin_email',
        { admin_email: email, secret_key: secretKey }
      );

      if (error) {
        throw error;
      }

      setResult(data);
      
      // Se confirmado com sucesso, redirecionar para login após 2 segundos
      if (data.success) {
        setTimeout(() => {
          window.location.href = SUPER_ADMIN_CONFIG.routes.login;
        }, 2000);
      }
    } catch (error: any) {
      setResult({
        success: false,
        message: `Erro: ${error.message || 'Ocorreu um erro ao confirmar o email'}`
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Confirmar Email do Super Admin</CardTitle>
          <CardDescription>
            Use esta ferramenta para confirmar o email do Super Admin sem precisar acessar o email.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleConfirmEmail} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email do Super Admin</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="secretKey">Chave Secreta</Label>
              <Input
                id="secretKey"
                type="password"
                value={secretKey}
                onChange={(e) => setSecretKey(e.target.value)}
                required
                placeholder="••••••••"
              />
              <p className="text-sm text-gray-500">
                A chave secreta configurada na função RPC (Admin@123)
              </p>
            </div>
            
            {result && (
              <Alert variant={result.success ? "default" : "destructive"}>
                {result.success ? (
                  <CheckCircle className="h-4 w-4" />
                ) : (
                  <AlertCircle className="h-4 w-4" />
                )}
                <AlertDescription>{result.message}</AlertDescription>
              </Alert>
            )}
            
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Confirmando...
                </>
              ) : (
                "Confirmar Email"
              )}
            </Button>
          </form>
        </CardContent>
        <CardFooter className="flex justify-between">
          <p className="text-sm text-gray-500">
            Esta ferramenta deve ser usada apenas pelo administrador do sistema.
          </p>
        </CardFooter>
      </Card>
    </div>
  );
};

export default ConfirmSuperAdminPage;
