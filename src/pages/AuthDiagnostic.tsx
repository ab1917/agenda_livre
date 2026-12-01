import React, { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { ArrowLeft, CheckCircle, XCircle, AlertTriangle, RefreshCw, Zap, Key } from 'lucide-react';
import { Link } from 'react-router-dom';
import { resetSupabaseClient } from '@/utils/resetSupabaseClient';
import { testAuthDirectly } from '@/utils/testAuth';
import { checkApiKey } from '@/utils/checkApiKey';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '@/config/supabase';

const AuthDiagnostic = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [diagnosticResults, setDiagnosticResults] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const runDiagnostic = async () => {
    setIsLoading(true);
    setError(null);
    setSuccess(null);
    setDiagnosticResults(null);

    try {
      // Verificar configuração do Supabase
      const supabaseConfig = {
        url: import.meta.env.VITE_SUPABASE_URL || 'Não configurado',
        anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY ? 'Configurado' : 'Não configurado',
        persistSession: supabase.auth._persistSession || 'Não disponível'
      };

      // Tentar fazer login para testar a autenticação
      const { data, error: loginError } = await supabase.auth.signInWithPassword({
        email,
        password
      });

      // Verificar se há tokens no localStorage
      const localStorageTokens = {};
      if (typeof window !== 'undefined') {
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (key && (key.includes('supabase') || key.includes('sb-'))) {
            localStorageTokens[key] = 'Presente';
          }
        }
      }

      // Compilar resultados do diagnóstico
      const results = {
        timestamp: new Date().toISOString(),
        supabaseConfig,
        authResponse: {
          success: !loginError,
          error: loginError ? {
            message: loginError.message,
            status: loginError.status
          } : null,
          user: data?.user ? {
            id: data.user.id,
            email: data.user.email,
            emailConfirmed: data.user.email_confirmed_at ? 'Sim' : 'Não',
            lastSignIn: data.user.last_sign_in_at
          } : null
        },
        localStorageTokens,
        browserInfo: {
          userAgent: navigator.userAgent,
          language: navigator.language,
          cookiesEnabled: navigator.cookieEnabled
        }
      };

      setDiagnosticResults(results);

      if (loginError) {
        setError(`Erro de autenticação: ${loginError.message}`);
      } else {
        setSuccess('Autenticação bem-sucedida! O diagnóstico completo está abaixo.');
      }
    } catch (err: any) {
      setError(`Erro ao executar diagnóstico: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const clearCache = () => {
    resetSupabaseClient();
    setSuccess('Cache limpo com sucesso! Recarregue a página para aplicar as alterações.');
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-3xl mx-auto">
        <div className="mb-6">
          <Link to="/login" className="flex items-center text-gray-600 hover:text-gray-900 transition-colors">
            <ArrowLeft className="mr-2 h-5 w-5" />
            <span>Voltar para login</span>
          </Link>
        </div>

        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="text-xl">Diagnóstico de Autenticação</CardTitle>
            <CardDescription>
              Esta ferramenta ajuda a identificar problemas de autenticação no sistema.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                  Email
                </label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seu@email.com"
                />
              </div>
              <div>
                <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
                  Senha
                </label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Sua senha"
                />
              </div>
            </div>
          </CardContent>
          <CardFooter className="flex flex-wrap gap-2 justify-between">
            <div className="flex gap-2">
              <Button variant="outline" onClick={clearCache}>
                <RefreshCw className="mr-2 h-4 w-4" />
                Limpar Cache
              </Button>
              <Button 
                variant="outline" 
                onClick={async () => {
                  setIsLoading(true);
                  setError(null);
                  setSuccess(null);
                  
                  try {
                    const result = await checkApiKey();
                    
                    if (result.success) {
                      setSuccess("Chave de API válida! A conexão com o Supabase está funcionando.");
                    } else {
                      setError(`Erro na verificação da chave de API: ${result.message || result.error}`);
                    }
                    
                    setDiagnosticResults({
                      ...diagnosticResults,
                      apiKeyCheck: {
                        timestamp: new Date().toISOString(),
                        success: result.success,
                        status: result.status,
                        message: result.success ? "Chave de API válida" : (result.message || "Erro desconhecido"),
                        configUsed: {
                          url: SUPABASE_URL,
                          anonKey: SUPABASE_ANON_KEY.substring(0, 20) + '...'
                        }
                      }
                    });
                  } catch (err: any) {
                    setError(`Erro ao verificar chave de API: ${err.message}`);
                  } finally {
                    setIsLoading(false);
                  }
                }}
                disabled={isLoading}
              >
                <Key className="mr-2 h-4 w-4" />
                Verificar API Key
              </Button>
            </div>
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                onClick={async () => {
                  if (!email || !password) {
                    setError("Por favor, preencha email e senha para testar a autenticação direta.");
                    return;
                  }
                  
                  setIsLoading(true);
                  setError(null);
                  setSuccess(null);
                  
                  try {
                    const result = await testAuthDirectly(email, password);
                    
                    if (result.success) {
                      setSuccess("Autenticação direta bem-sucedida! O problema pode estar na configuração do cliente.");
                    } else {
                      setError(`Erro na autenticação direta: ${result.message || result.error}`);
                    }
                    
                    setDiagnosticResults({
                      ...diagnosticResults,
                      directAuthTest: {
                        timestamp: new Date().toISOString(),
                        success: result.success,
                        error: result.success ? null : result.error,
                        message: result.success ? "Autenticação direta bem-sucedida" : result.message,
                        configUsed: {
                          url: SUPABASE_URL,
                          anonKey: SUPABASE_ANON_KEY.substring(0, 20) + '...'
                        }
                      }
                    });
                  } catch (err: any) {
                    setError(`Erro ao testar autenticação direta: ${err.message}`);
                  } finally {
                    setIsLoading(false);
                  }
                }}
                disabled={isLoading}
              >
                <Zap className="mr-2 h-4 w-4" />
                Testar API Direta
              </Button>
              <Button onClick={runDiagnostic} disabled={isLoading}>
                {isLoading ? (
                  <>
                    <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-b-transparent"></div>
                    Executando...
                  </>
                ) : (
                  'Executar Diagnóstico'
                )}
              </Button>
            </div>
          </CardFooter>
        </Card>

        {error && (
          <Alert variant="destructive" className="mb-6">
            <XCircle className="h-4 w-4" />
            <AlertTitle>Erro</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {success && (
          <Alert variant="default" className="mb-6 bg-green-50 border-green-200">
            <CheckCircle className="h-4 w-4 text-green-600" />
            <AlertTitle className="text-green-800">Sucesso</AlertTitle>
            <AlertDescription className="text-green-700">{success}</AlertDescription>
          </Alert>
        )}

        {diagnosticResults && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Resultados do Diagnóstico</CardTitle>
              <CardDescription>
                Timestamp: {new Date(diagnosticResults.timestamp).toLocaleString()}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div>
                  <h3 className="text-md font-medium mb-2">Configuração do Supabase</h3>
                  <div className="bg-gray-50 p-3 rounded-md">
                    <div className="grid grid-cols-2 gap-2">
                      <div className="text-sm text-gray-600">URL:</div>
                      <div className="text-sm font-mono">{diagnosticResults.supabaseConfig.url}</div>
                      <div className="text-sm text-gray-600">Chave Anônima:</div>
                      <div className="text-sm font-mono">{diagnosticResults.supabaseConfig.anonKey}</div>
                      <div className="text-sm text-gray-600">Persistência de Sessão:</div>
                      <div className="text-sm font-mono">{diagnosticResults.supabaseConfig.persistSession}</div>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="text-md font-medium mb-2">Resposta de Autenticação</h3>
                  <div className="bg-gray-50 p-3 rounded-md">
                    <div className="flex items-center mb-3">
                      <div className="mr-2">Status:</div>
                      {diagnosticResults.authResponse.success ? (
                        <div className="flex items-center text-green-600">
                          <CheckCircle className="h-4 w-4 mr-1" />
                          <span>Sucesso</span>
                        </div>
                      ) : (
                        <div className="flex items-center text-red-600">
                          <XCircle className="h-4 w-4 mr-1" />
                          <span>Falha</span>
                        </div>
                      )}
                    </div>

                    {diagnosticResults.authResponse.error && (
                      <div className="mb-3">
                        <div className="text-sm text-gray-600 mb-1">Erro:</div>
                        <div className="text-sm bg-red-50 p-2 rounded border border-red-100">
                          <div><span className="font-medium">Mensagem:</span> {diagnosticResults.authResponse.error.message}</div>
                          <div><span className="font-medium">Status:</span> {diagnosticResults.authResponse.error.status}</div>
                        </div>
                      </div>
                    )}

                    {diagnosticResults.authResponse.user && (
                      <div>
                        <div className="text-sm text-gray-600 mb-1">Usuário:</div>
                        <div className="text-sm bg-green-50 p-2 rounded border border-green-100">
                          <div><span className="font-medium">ID:</span> {diagnosticResults.authResponse.user.id}</div>
                          <div><span className="font-medium">Email:</span> {diagnosticResults.authResponse.user.email}</div>
                          <div><span className="font-medium">Email Confirmado:</span> {diagnosticResults.authResponse.user.emailConfirmed}</div>
                          <div><span className="font-medium">Último Login:</span> {diagnosticResults.authResponse.user.lastSignIn}</div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <h3 className="text-md font-medium mb-2">Tokens no LocalStorage</h3>
                  <div className="bg-gray-50 p-3 rounded-md">
                    {Object.keys(diagnosticResults.localStorageTokens).length > 0 ? (
                      <ul className="list-disc list-inside text-sm">
                        {Object.keys(diagnosticResults.localStorageTokens).map((key) => (
                          <li key={key}>{key}: {diagnosticResults.localStorageTokens[key]}</li>
                        ))}
                      </ul>
                    ) : (
                      <div className="text-sm text-amber-600 flex items-center">
                        <AlertTriangle className="h-4 w-4 mr-1" />
                        <span>Nenhum token encontrado no localStorage</span>
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <h3 className="text-md font-medium mb-2">Informações do Navegador</h3>
                  <div className="bg-gray-50 p-3 rounded-md">
                    <div className="grid grid-cols-1 gap-2 text-sm">
                      <div><span className="font-medium">User Agent:</span> {diagnosticResults.browserInfo.userAgent}</div>
                      <div><span className="font-medium">Idioma:</span> {diagnosticResults.browserInfo.language}</div>
                      <div><span className="font-medium">Cookies Habilitados:</span> {diagnosticResults.browserInfo.cookiesEnabled ? 'Sim' : 'Não'}</div>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default AuthDiagnostic;