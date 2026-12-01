import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { ApiKeyConfig } from '@/utils/apiKeyConfig';
import * as Icons from 'lucide-react';

/**
 * Props para o componente EvolutionApiKeyConfig
 */
interface EvolutionApiKeyConfigProps {
  onApiKeyConfigured?: () => void;
}

/**
 * Componente para configuração da chave da API da Evolution
 */
export function EvolutionApiKeyConfig({ onApiKeyConfigured }: EvolutionApiKeyConfigProps) {
  const [apiKey, setApiKey] = useState<string>('');
  const [envKeyStatus, setEnvKeyStatus] = useState<'valid' | 'invalid' | 'missing'>('missing');

  useEffect(() => {
    // Verificar se existe uma chave válida no .env
    const envKey = import.meta.env.VITE_EVOLUTION_API_KEY;
    
    if (envKey && envKey !== 'evolution123') {
      setEnvKeyStatus('valid');
      // Mostrar apenas os primeiros e últimos 5 caracteres da chave por segurança
      const maskedKey = `${envKey.substring(0, 5)}...${envKey.substring(envKey.length - 5)}`;
      setApiKey(maskedKey);
    } else if (envKey === 'evolution123') {
      setEnvKeyStatus('invalid');
      setApiKey('evolution123 (chave inválida)');
    } else {
      setEnvKeyStatus('missing');
      setApiKey('');
    }
  }, []);

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Icons.Key className="h-5 w-5" />
          Configuração da Evolution API
        </CardTitle>
        <CardDescription>
          Status da chave de integração da Evolution API para conexão com o WhatsApp
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="apiKey">Status da chave da API</Label>
            <div className="flex items-center border rounded-md p-2">
              {envKeyStatus === 'valid' ? (
                <div className="flex items-center text-green-600">
                  <Icons.CheckCircle className="h-4 w-4 mr-2" />
                  <span>Chave válida configurada: {apiKey}</span>
                </div>
              ) : envKeyStatus === 'invalid' ? (
                <div className="flex items-center text-red-600">
                  <Icons.AlertTriangle className="h-4 w-4 mr-2" />
                  <span>Chave inválida detectada: {apiKey}</span>
                </div>
              ) : (
                <div className="flex items-center text-amber-600">
                  <Icons.AlertCircle className="h-4 w-4 mr-2" />
                  <span>Nenhuma chave configurada</span>
                </div>
              )}
            </div>
          </div>

          <Alert className="mb-4 bg-yellow-50 text-yellow-800 border-yellow-200">
            <Icons.Info className="h-4 w-4" />
            <AlertTitle>Configuração da chave da API</AlertTitle>
            <AlertDescription>
              <p className="mt-2 text-sm font-medium">
                A chave da API deve ser configurada exclusivamente no arquivo <code>.env</code>.
              </p>
              <p className="mt-2 text-sm">
                Edite o arquivo <code>.env</code> na raiz do projeto e defina a variável <code>VITE_EVOLUTION_API_KEY</code> com uma chave válida.
              </p>
              <p className="mt-2 text-sm">
                Após editar o arquivo <code>.env</code>, reconstrua e reinicie a aplicação para aplicar as alterações.
              </p>
            </AlertDescription>
          </Alert>
          
          {envKeyStatus === 'invalid' && (
            <Alert className="mb-4 bg-red-50 text-red-800 border-red-200">
              <Icons.AlertTriangle className="h-4 w-4" />
              <AlertTitle>Erro 401 Unauthorized / Invalid integration</AlertTitle>
              <AlertDescription>
                <p className="mt-2 text-sm">
                  A chave padrão <code>evolution123</code> é inválida e será ignorada pelo sistema.
                </p>
                <p className="mt-2 text-sm">
                  <strong>Como obter uma chave válida:</strong>
                </p>
                <ol className="list-decimal pl-5 mt-1 text-sm space-y-1">
                  <li>Acesse o painel de administração da Evolution API</li>
                  <li>Vá para a seção de "API Keys" ou "Integrações"</li>
                  <li>Gere uma nova chave de API ou copie uma existente</li>
                  <li>Configure a chave no arquivo <code>.env</code></li>
                </ol>
              </AlertDescription>
            </Alert>
          )}
          
          {envKeyStatus === 'missing' && (
            <Alert className="bg-blue-50 text-blue-800 border-blue-200">
              <Icons.Key className="h-4 w-4" />
              <AlertDescription>
                <p className="font-medium">Configure a chave da API da Evolution para usar os recursos de WhatsApp.</p>
                <p className="mt-2 text-sm">O erro "Invalid integration" ocorre quando a chave não é válida. Certifique-se de inserir a chave correta fornecida pela Evolution API no arquivo <code>.env</code>.</p>
              </AlertDescription>
            </Alert>
          )}
          
          {envKeyStatus === 'valid' && (
            <Alert className="bg-green-50 text-green-800 border-green-200">
              <Icons.CheckCircle className="h-4 w-4" />
              <AlertTitle>Chave configurada corretamente</AlertTitle>
              <AlertDescription>
                A chave da Evolution API está configurada no arquivo <code>.env</code> e será usada para todas as requisições.
              </AlertDescription>
            </Alert>
          )}
        </div>
      </CardContent>
      <CardFooter>
        <div className="w-full text-center text-sm text-gray-500">
          Para alterar a chave, edite o arquivo <code>.env</code> e reinicie a aplicação
        </div>
      </CardFooter>
    </Card>
  );
}
