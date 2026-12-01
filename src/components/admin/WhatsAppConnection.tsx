import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CheckCircle, AlertTriangle, QrCode, Phone, RefreshCw, Loader2, Key, Settings, Trash2 } from 'lucide-react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useProfessional } from '@/hooks/useProfessional';
import { WhatsAppInstanceManager } from '@/utils/whatsappInstanceManager';
import { useToast } from '@/components/ui/use-toast';
import { EvolutionApiKeyConfig } from './ApiKeyConfig';
import { ApiKeyConfig } from '@/utils/apiKeyConfig';

type ConnectionStatus = 'disconnected' | 'qr_ready' | 'connected';

interface WhatsAppConnectionData {
  instance_name: string;
  status: ConnectionStatus;
  qr_code: string | null;
  phone_number: string | null;
  last_connected_at: string | null;
}

const WhatsAppConnection: React.FC = () => {
  const { user } = useAuth();
  const { professional } = useProfessional();
  const { toast } = useToast();
  const [connectionData, setConnectionData] = useState<WhatsAppConnectionData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [regenerating, setRegenerating] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [instanceName, setInstanceName] = useState<string>('');
  const [activeTab, setActiveTab] = useState<string>('connection');
  const [hasApiKey, setHasApiKey] = useState<boolean>(false);
  const [lastFetchTime, setLastFetchTime] = useState<number>(0);
  
  // Cache de sessão para evitar chamadas desnecessárias
  const CACHE_DURATION = 30000; // 30 segundos

  // Verificar se a chave da API está configurada
  useEffect(() => {
    const apiKey = ApiKeyConfig.getEvolutionApiKey();
    setHasApiKey(!!apiKey);
    
    // Se não tiver chave, forçar a aba de configuração
    if (!apiKey) {
      setActiveTab('config');
    }
  }, []);

  // Buscar status da conexão periodicamente
  useEffect(() => {
    if (!user || !professional) return;
    
    fetchConnectionStatus();
    
    // Configurar polling inteligente - reduzir frequência se já conectado ou com QR válido
    if (hasApiKey) {
      const interval = setInterval(() => {
        // Se já está conectado, verificar menos frequentemente (30 segundos)
        if (connectionData?.status === 'connected') {
          // Verificar apenas se a conexão ainda está ativa
          setTimeout(fetchConnectionStatus, 30000);
        } else {
          // Se não conectado, verificar mais frequentemente (10 segundos)
          fetchConnectionStatus();
        }
      }, connectionData?.status === 'connected' ? 30000 : 10000);
      
      return () => clearInterval(interval);
    }
  }, [user, professional, hasApiKey, connectionData?.status]);

  const fetchConnectionStatus = async (forceRefresh: boolean = false) => {
    if (!user || !hasApiKey) return;
    
    // Verificar cache de sessão (exceto se forçar refresh)
    const now = Date.now();
    if (!forceRefresh && connectionData && (now - lastFetchTime) < CACHE_DURATION) {
      console.log('📋 Usando dados do cache de sessão...');
      return;
    }
    
    try {
      setLoading(true);
      setError(null);
      setLastFetchTime(now);
      
      if (!professional) {
        throw new Error('Profissional não encontrado');
      }
      
      // Se já tiver uma instância, usar ela, senão criar um nome baseado no ID do profissional
      const currentInstanceName = professional.evolution_instance_id || 
        `prof_${professional.id.replace(/-/g, '_')}`;
      
      setInstanceName(currentInstanceName);
      
      // Buscar dados da conexão no banco
      const { data: connectionDbData } = await supabase
        .from('whatsapp_connection')
        .select('*')
        .eq('instance_name', currentInstanceName)
        .single();
      
      // Verificar status da conexão na Evolution API
      const connectionStatus = await WhatsAppInstanceManager.checkConnectionStatus(currentInstanceName);
      console.log('🔍 Status da conexão obtido:', connectionStatus);
      
      // Se não existe instância ou está desconectada, verificar QR code existente primeiro
      let qrCode = null;
      if (!connectionStatus.connected) {
        console.log('📱 Instância não conectada, verificando QR code existente...');
        
        // Primeiro, verificar se já existe um QR code válido no banco
        if (connectionDbData?.qr_code && connectionDbData?.status === 'qr_ready') {
          console.log('📱 QR code existente encontrado no banco, reutilizando...');
          qrCode = connectionDbData.qr_code;
        } else {
          console.log('📱 Nenhum QR code válido encontrado, obtendo novo...');
          qrCode = await WhatsAppInstanceManager.getQRCode(currentInstanceName);
          console.log('📱 QR code obtido:', qrCode ? 'SIM' : 'NÃO');
          if (qrCode) {
            console.log('📱 QR code length:', qrCode.length);
            console.log('📱 QR code primeiros 100 chars:', qrCode.substring(0, 100));
          }
        }
      }
      
      // Montar dados da conexão
      const connectionInfo: WhatsAppConnectionData = {
        instance_name: currentInstanceName,
        status: connectionStatus.connected ? 'connected' : qrCode ? 'qr_ready' : 'disconnected',
        qr_code: qrCode,
        phone_number: connectionStatus.phoneNumber || null,
        last_connected_at: connectionDbData?.last_connected_at || null
      };
      
      console.log('📊 Dados da conexão montados:', {
        instance_name: connectionInfo.instance_name,
        status: connectionInfo.status,
        has_qr_code: !!connectionInfo.qr_code,
        qr_code_length: connectionInfo.qr_code?.length,
        phone_number: connectionInfo.phone_number
      });
      
      setConnectionData(connectionInfo);
      
      // Atualizar status no banco de dados
      if (connectionInfo.status !== connectionDbData?.status || 
          connectionInfo.qr_code !== connectionDbData?.qr_code || 
          connectionInfo.phone_number !== connectionDbData?.phone_number) {
        
        await supabase
          .from('whatsapp_connection')
          .upsert({
            instance_name: currentInstanceName,
            professional_id: professional.id,
            professional_name: professional.name,
            status: connectionInfo.status,
            qr_code: connectionInfo.qr_code,
            phone_number: connectionInfo.phone_number,
            updated_at: new Date().toISOString(),
            ...(connectionInfo.status === 'connected' && !connectionDbData?.last_connected_at ? {
              last_connected_at: new Date().toISOString()
            } : {})
          }, {
            onConflict: 'instance_name'
          });
      }
    } catch (err) {
      console.error('Erro ao buscar status da conexão:', err);
      setError('Não foi possível verificar o status da conexão');
    } finally {
      setLoading(false);
    }
  };

  const regenerateQRCode = async () => {
    if (!user || !instanceName || !hasApiKey) return;
    
    setRegenerating(true);
    setError(null);
    
    try {
      // Forçar obtenção de novo QR Code (bypass cache)
      const qrCode = await WhatsAppInstanceManager.getQRCode(instanceName, true);
      
      if (qrCode) {
        // Atualizar estado local
        setConnectionData(prev => prev ? {
          ...prev,
          status: 'qr_ready',
          qr_code: qrCode
        } : null);
        
        // Atualizar no banco de dados
        await supabase
          .from('whatsapp_connection')
          .update({
            status: 'qr_ready',
            qr_code: qrCode,
            updated_at: new Date().toISOString()
          })
          .eq('instance_name', instanceName);
        
        toast({
          title: "QR Code atualizado",
          description: "Escaneie o novo QR Code com seu WhatsApp.",
          variant: "default",
        });
      } else {
        throw new Error('Não foi possível gerar um novo QR Code');
      }
    } catch (err) {
      console.error('Erro ao regenerar QR Code:', err);
      setError('Não foi possível gerar um novo QR Code');
      
      toast({
        title: "Erro",
        description: "Não foi possível gerar um novo QR Code. Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setRegenerating(false);
    }
  };

  const disconnectWhatsApp = async () => {
    if (!user || !instanceName || !hasApiKey) return;
    
    setRegenerating(true);
    setError(null);
    
    try {
      // Desconectar a instância
      await WhatsAppInstanceManager.deleteInstance(instanceName);
      
      // Atualizar status no banco de dados
      await supabase
        .from('whatsapp_connection')
        .update({
          status: 'disconnected',
          qr_code: null,
          last_disconnected_at: new Date().toISOString()
        })
        .eq('instance_name', instanceName);
      
      // Atualizar estado local
      setConnectionData(prev => prev ? {
        ...prev,
        status: 'disconnected',
        qr_code: null
      } : null);
      
      toast({
        title: "WhatsApp desconectado",
        description: "A conexão com o WhatsApp foi encerrada com sucesso.",
        variant: "default",
      });
      
      // Recarregar dados
      fetchConnectionStatus();
    } catch (err) {
      console.error('Erro ao desconectar WhatsApp:', err);
      setError('Ocorreu um erro ao desconectar o WhatsApp.');
      
      toast({
        title: "Erro ao desconectar",
        description: "Não foi possível desconectar o WhatsApp. Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setRegenerating(false);
    }
  };
  
  const removeWhatsAppInstance = async () => {
    if (!user || !instanceName || !hasApiKey) return;
    
    setRemoving(true);
    setError(null);
    
    try {
      // Remover completamente a instância usando o webhook n8n
      const result = await WhatsAppInstanceManager.deleteInstance(instanceName);
      
      if (!result) {
        throw new Error('Falha ao remover instância');
      }
      
      toast({
        title: "Instância removida",
        description: "A instância do WhatsApp foi removida com sucesso. Você pode criar uma nova quando desejar.",
        variant: "default",
      });
      
      // Recarregar dados após um breve intervalo para dar tempo ao webhook processar
      setTimeout(() => {
        fetchConnectionStatus();
      }, 2000);
    } catch (err) {
      console.error('Erro ao remover instância WhatsApp:', err);
      setError('Ocorreu um erro ao remover a instância do WhatsApp.');
      
      toast({
        title: "Erro ao remover instância",
        description: "Não foi possível remover a instância do WhatsApp. Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setRemoving(false);
    }
  };

  const renderStatusBadge = (status: ConnectionStatus) => {
    switch (status) {
      case 'connected':
        return (
          <Badge variant="outline" className="text-green-700 bg-green-100 border-green-200">
            <span className="flex items-center">
              <CheckCircle className="h-4 w-4 mr-1 text-green-700" />
              <span className="ml-1">Conectado</span>
            </span>
          </Badge>
        );
      case 'qr_ready':
        return (
          <Badge variant="outline" className="text-blue-700 bg-blue-100 border-blue-200">
            <span className="flex items-center">
              <QrCode className="h-4 w-4 mr-1 text-blue-700" />
              <span className="ml-1">QR Code Pronto</span>
            </span>
          </Badge>
        );
      case 'disconnected':
      default:
        return (
          <Badge variant="outline" className="text-gray-700 bg-gray-100 border-gray-200">
            <span className="flex items-center">
              <AlertTriangle className="h-4 w-4 mr-1 text-gray-700" />
              <span className="ml-1">Desconectado</span>
            </span>
          </Badge>
        );
    }
  };

  const handleApiKeyConfigured = () => {
    setHasApiKey(true);
    setActiveTab('connection');
    fetchConnectionStatus();
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Phone className="h-5 w-5" />
          Conexão com WhatsApp
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger 
              value="connection" 
              disabled={!hasApiKey}
              className={!hasApiKey ? 'opacity-50 cursor-not-allowed' : ''}
            >
              <Phone className="h-4 w-4 mr-2" />
              Status da Conexão
            </TabsTrigger>
            <TabsTrigger value="config">
              <Settings className="h-4 w-4 mr-2" />
              Configuração da API
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="connection">
            {!hasApiKey ? (
              <Alert className="mb-4">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  Você precisa configurar a chave da API primeiro. Vá para a aba "Configuração da API".
                </AlertDescription>
              </Alert>
            ) : loading ? (
              <div className="flex justify-center items-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-gray-500" />
              </div>
            ) : error ? (
              <Alert className="mb-4 bg-red-50 text-red-800 border-red-200">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            ) : connectionData ? (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">Status:</p>
                    <div className="mt-1">
                      {renderStatusBadge(connectionData.status)}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={fetchConnectionStatus}
                      disabled={regenerating}
                    >
                      <RefreshCw className={`h-4 w-4 mr-1 ${loading ? 'animate-spin' : ''}`} />
                      Atualizar
                    </Button>
                    <div className="flex gap-2">
                      {connectionData.status === 'connected' && (
                        <Button 
                          variant="destructive" 
                          size="sm"
                          onClick={disconnectWhatsApp}
                          disabled={regenerating || removing}
                        >
                          {regenerating ? (
                            <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                          ) : (
                            <AlertTriangle className="h-4 w-4 mr-1" />
                          )}
                          Desconectar
                        </Button>
                      )}
                      
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button 
                            variant="outline" 
                            size="sm"
                            className="border-red-300 text-red-600 hover:bg-red-50"
                            disabled={removing || regenerating}
                          >
                            {removing ? (
                              <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                            ) : (
                              <Trash2 className="h-4 w-4 mr-1" />
                            )}
                            Remover Instância
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Remover instância do WhatsApp?</AlertDialogTitle>
                            <AlertDialogDescription>
                              Esta ação irá remover completamente a instância do WhatsApp, tanto do banco de dados quanto da API Evolution.
                              Você poderá criar uma nova instância depois, mas todos os dados atuais serão perdidos.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={removeWhatsAppInstance} className="bg-red-600 hover:bg-red-700">
                              Sim, remover instância
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </div>
                </div>
                
                {connectionData.status === 'connected' && connectionData.phone_number && (
                  <div>
                    <p className="text-sm font-medium">Número conectado:</p>
                    <p className="text-sm mt-1">{connectionData.phone_number}</p>
                  </div>
                )}
                
                {connectionData.status === 'qr_ready' && connectionData.qr_code && (
                  <div className="space-y-4">
                    <p className="text-sm">Escaneie o QR Code abaixo com seu WhatsApp:</p>
                    <div className="flex justify-center">
                      <img 
                        src={(() => {
                          console.log('🖼️ Processando QR code para exibição:');
                          console.log('Status da conexão:', connectionData.status);
                          console.log('QR code existe:', !!connectionData.qr_code);
                          console.log('QR code length:', connectionData.qr_code?.length);
                          console.log('QR code primeiros 100 chars:', connectionData.qr_code?.substring(0, 100));
                          
                          // Verificar se o QR code já tem o prefixo data:image
                          if (connectionData.qr_code.startsWith('data:image/')) {
                            console.log('✅ QR code já tem prefixo data:image, usando diretamente');
                            return connectionData.qr_code;
                          }
                          // Se não tem, adicionar o prefixo
                          console.log('⚠️ QR code sem prefixo, adicionando data:image/png;base64,');
                          const finalSrc = `data:image/png;base64,${connectionData.qr_code}`;
                          console.log('🎯 URL final da imagem:', finalSrc.substring(0, 100) + '...');
                          return finalSrc;
                        })()} 
                        alt="QR Code para conexão do WhatsApp" 
                        className="w-64 h-64"
                        onLoad={() => {
                          console.log('✅ QR code carregado com sucesso!');
                        }}
                        onError={(e) => {
                          console.error('❌ Erro ao carregar QR code:', e);
                          console.log('QR code data completo:', connectionData.qr_code);
                          console.log('Target src:', e.currentTarget.src);
                        }}
                      />
                    </div>
                    <div className="flex justify-center">
                      <Button
                        variant="outline"
                        onClick={regenerateQRCode}
                        disabled={regenerating}
                      >
                        {regenerating ? (
                          <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                        ) : (
                          <RefreshCw className="h-4 w-4 mr-1" />
                        )}
                        Gerar novo QR Code
                      </Button>
                    </div>
                  </div>
                )}
                
                {connectionData.status === 'disconnected' && (
                  <div className="space-y-4">
                    <Alert className="bg-blue-50 text-blue-800 border-blue-200">
                      <AlertDescription>
                        Seu WhatsApp não está conectado. Clique no botão abaixo para gerar um QR Code e conectar.
                      </AlertDescription>
                    </Alert>
                    <div className="flex justify-center">
                      <Button
                        onClick={regenerateQRCode}
                        disabled={regenerating}
                      >
                        {regenerating ? (
                          <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                        ) : (
                          <QrCode className="h-4 w-4 mr-1" />
                        )}
                        Gerar QR Code
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <Alert className="bg-yellow-50 text-yellow-800 border-yellow-200">
                <AlertDescription>
                  Não foi possível obter informações da conexão. Tente atualizar.
                </AlertDescription>
              </Alert>
            )}
          </TabsContent>
          
          <TabsContent value="config">
            <EvolutionApiKeyConfig onApiKeyConfigured={handleApiKeyConfigured} />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
};

export default WhatsAppConnection;
