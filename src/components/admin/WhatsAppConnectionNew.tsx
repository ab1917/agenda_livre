import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CheckCircle, AlertTriangle, QrCode, Phone, RefreshCw, Loader2, Trash2, Settings, XCircle, Wifi, WifiOff } from 'lucide-react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import { WhatsAppManager, WhatsAppConnectionData } from '@/utils/whatsappManager';
import { EvolutionApiKeyConfig } from './ApiKeyConfig';
import { ApiKeyConfig } from '@/utils/apiKeyConfig';
import { supabase } from '@/integrations/supabase/client';
import { useWhatsAppRealtime } from '@/hooks/useWhatsAppRealtime';
import { useProfessional } from '@/hooks/useProfessional';

const WhatsAppConnectionNew: React.FC = () => {
  const { user } = useAuth();
  const { professional } = useProfessional();
  const { toast } = useToast();
  
  // Estados
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('connection');
  const [hasApiKey, setHasApiKey] = useState(false);
  const [professionalId, setProfessionalId] = useState<string | null>(null);
  const [lastStatusCheck, setLastStatusCheck] = useState<Date | null>(null);
  
  // Hook de tempo real para WhatsApp
  const {
    isConnected: realtimeConnected,
    connectionData,
    error: realtimeError,
    isInitialized: realtimeInitialized,
    connectToAllConnections,
    disconnectFromAllConnections,
    getStats,
    clearError: clearRealtimeError
  } = useWhatsAppRealtime({
    professionalId: professionalId || undefined,
    autoConnect: true,
    showToasts: true,
    onConnectionUpdate: (data) => {
      console.log('🔄 Dados de conexão atualizados via realtime:', data);
      setLastStatusCheck(new Date());
      // Limpar erro se a conexão foi bem-sucedida
      if (data.status === 'connected') {
        setError(null);
      }
    },
    onStatusChange: (status, instanceName) => {
      console.log(`📱 Status mudou para ${status} na instância ${instanceName}`);
      setLastStatusCheck(new Date());
    },
    onQRCodeUpdate: (qrCode, instanceName) => {
      console.log(`🔄 QR Code atualizado para ${instanceName}`);
    },
    onPhoneConnected: (phoneNumber, instanceName) => {
      console.log(`📞 Telefone ${phoneNumber} conectado na instância ${instanceName}`);
    }
  });

  // Verificar chave da API
  useEffect(() => {
    const apiKey = ApiKeyConfig.getEvolutionApiKey();
    setHasApiKey(!!apiKey);
    
    if (!apiKey) {
      setActiveTab('config');
    }
  }, []);

  // Buscar ID do profissional
  useEffect(() => {
    if (professional?.id) {
      setProfessionalId(professional.id);
    }
  }, [professional]);

  // Carregar dados da conexão inicialmente
  useEffect(() => {
    if (!professionalId || !hasApiKey) return;
    
    loadConnectionData();
  }, [professionalId, hasApiKey]);

  // Sincronizar erros entre o sistema tradicional e o realtime
  useEffect(() => {
    if (realtimeError) {
      setError(realtimeError);
    }
  }, [realtimeError]);

  // Função para forçar reconexão do realtime (se necessário)
  const reconnectRealtime = () => {
    if (professionalId) {
      disconnectFromAllConnections();
      setTimeout(() => {
        connectToAllConnections();
      }, 1000);
    }
  };

  const loadConnectionData = async () => {
    if (!professionalId) return;
    
    try {
      setLoading(true);
      setError(null);
      
      const data = await WhatsAppManager.getConnectionData(professionalId);
      setLastStatusCheck(new Date());
      
      console.log('📱 Dados carregados:', data);
      
      // Se não há dados de conexão via realtime, usar os dados carregados
      // O realtime irá sobrescrever quando disponível
      if (!connectionData && data) {
        console.log('📡 Usando dados carregados até o realtime estar disponível');
      }
    } catch (err) {
      console.error('❌ Erro ao carregar dados:', err);
      setError(err instanceof Error ? err.message : 'Erro desconhecido');
    } finally {
      setLoading(false);
    }
  };

  const createConnection = async () => {
    if (!professionalId) return;
    
    try {
      setActionLoading(true);
      setError(null);
      
      const connectionData = await WhatsAppManager.createConnection(professionalId);
      
      if (connectionData) {
        toast({
          title: "Sucesso!",
          description: "Conexão WhatsApp criada com sucesso! O status será atualizado automaticamente.",
        });
        
        // Recarregar dados iniciais
        await loadConnectionData();
        
        // O realtime irá capturar as atualizações automaticamente
        console.log('🚀 Conexão criada, aguardando atualizações via realtime...');
      } else {
        throw new Error('Erro ao criar conexão');
      }
    } catch (err) {
      console.error('❌ Erro ao criar conexão:', err);
      const errorMessage = err instanceof Error ? err.message : 'Erro ao criar conexão';
      setError(errorMessage);
      toast({
        title: "Erro",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setActionLoading(false);
    }
  };

  const refreshQRCode = async () => {
    if (!connectionData?.instanceName) return;
    
    try {
      setActionLoading(true);
      setError(null);
      
      const qrCode = await WhatsAppManager.refreshQRCode(connectionData.instanceName);
      
      if (qrCode) {
        toast({
          title: "QR Code atualizado",
          description: "Novo QR Code gerado! A atualização será exibida automaticamente.",
        });
        
        console.log('🔄 QR Code atualizado, aguardando sincronização via realtime...');
      } else {
        throw new Error('Não foi possível obter novo QR Code');
      }
    } catch (err) {
      console.error('❌ Erro ao atualizar QR Code:', err);
      const errorMessage = err instanceof Error ? err.message : 'Erro ao atualizar QR Code';
      setError(errorMessage);
      toast({
        title: "Erro",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setActionLoading(false);
    }
  };

  const disconnectWhatsApp = async () => {
    if (!connectionData?.instanceName) return;
    
    try {
      setActionLoading(true);
      setError(null);
      
      await WhatsAppManager.disconnectInstance(connectionData.instanceName);
      
      // Atualizar no banco - o realtime irá capturar a mudança automaticamente
      if (professionalId) {
        await supabase
          .from('whatsapp_connection')
          .update({
            status: 'disconnected',
            qr_code: null,
            phone_number: null,
            updated_at: new Date().toISOString()
          })
          .eq('professional_id', professionalId);
      }
      
      toast({
        title: "WhatsApp desconectado",
        description: "A conexão foi encerrada com sucesso. O status será atualizado automaticamente.",
      });
      
      console.log('📱 WhatsApp desconectado, aguardando atualização via realtime...');
    } catch (err) {
      console.error('Erro ao desconectar:', err);
      const errorMessage = err instanceof Error ? err.message : 'Erro ao desconectar';
      setError(errorMessage);
      
      toast({
        title: "Erro",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setActionLoading(false);
    }
  };

  const removeConnection = async () => {
    if (!connectionData?.instanceName) return;
    
    try {
      setActionLoading(true);
      setError(null);
      
      await WhatsAppManager.removeConnection(connectionData.instanceName);
      
      toast({
        title: "Conexão removida",
        description: "A conexão WhatsApp foi removida com sucesso.",
      });
      
      // O realtime irá atualizar automaticamente o estado
      console.log('🗑️ Conexão removida, aguardando atualização via realtime...');
    } catch (err) {
      console.error('❌ Erro ao remover conexão:', err);
      const errorMessage = err instanceof Error ? err.message : 'Erro ao remover conexão';
      setError(errorMessage);
      toast({
        title: "Erro",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setActionLoading(false);
    }
  };

  const getStatusBadge = (status: WhatsAppConnectionData['status']) => {
    switch (status) {
      case 'connected':
        return <Badge className="bg-green-500 text-white"><CheckCircle className="w-3 h-3 mr-1" />Conectado</Badge>;
      case 'qr_ready':
        return <Badge className="bg-yellow-500 text-white"><QrCode className="w-3 h-3 mr-1" />QR Code Pronto</Badge>;
      case 'disconnected':
        return <Badge variant="secondary"><AlertTriangle className="w-3 h-3 mr-1" />Desconectado</Badge>;
      case 'error':
        return <Badge variant="destructive"><AlertTriangle className="w-3 h-3 mr-1" />Erro</Badge>;
      default:
        return <Badge variant="outline">Desconhecido</Badge>;
    }
  };

  const getRealtimeBadge = () => {
    if (!realtimeInitialized) {
      return <Badge variant="outline" className="ml-2"><Loader2 className="w-3 h-3 mr-1 animate-spin" />Inicializando</Badge>;
    }
    if (realtimeConnected) {
      return <Badge className="bg-green-100 text-green-800 hover:bg-green-200 ml-2"><Wifi className="w-3 h-3 mr-1" />Tempo Real</Badge>;
    }
    return <Badge variant="outline" className="ml-2"><WifiOff className="w-3 h-3 mr-1" />Offline</Badge>;
  };

  const formatQRCodeForDisplay = (qrCode: string): string => {
    if (qrCode.startsWith('data:image/')) {
      return qrCode;
    }
    return `data:image/png;base64,${qrCode}`;
  };

  if (!hasApiKey) {
    return (
      <Card className="w-full max-w-4xl mx-auto">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="w-5 h-5" />
            Configuração da Evolution API
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Alert className="mb-4">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              Configure a chave da Evolution API para usar o WhatsApp.
            </AlertDescription>
          </Alert>
          <EvolutionApiKeyConfig onApiKeyConfigured={() => {
            setHasApiKey(true);
            setActiveTab('connection');
          }} />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-4xl mx-auto">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <CardTitle className="text-xl font-bold">WhatsApp Business</CardTitle>
            {connectionData && getStatusBadge(connectionData.status)}
            {getRealtimeBadge()}
          </div>
          <div className="flex items-center space-x-2">
            {lastStatusCheck && (
              <span className="text-sm text-gray-500">
                Última verificação: {lastStatusCheck.toLocaleTimeString()}
              </span>
            )}
            {connectionData && (
              <Button
                variant="outline"
                size="sm"
                onClick={loadConnectionData}
                disabled={loading}
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </Button>
            )}
            {realtimeConnected && (
              <Button
                variant="outline"
                size="sm"
                onClick={reconnectRealtime}
                title="Reconectar tempo real"
              >
                <Wifi className="w-4 h-4" />
              </Button>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="connection">Conexão</TabsTrigger>
            <TabsTrigger value="config">Configuração</TabsTrigger>
          </TabsList>
          
          <TabsContent value="connection" className="space-y-4">
              {error && (
                <Alert variant="destructive">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>
                    {error}
                    {realtimeError && (
                      <Button
                        variant="link"
                        size="sm"
                        onClick={clearRealtimeError}
                        className="ml-2 p-0 h-auto"
                      >
                        Limpar erro
                      </Button>
                    )}
                  </AlertDescription>
                </Alert>
              )}
              
              {realtimeInitialized && (
                <Alert>
                  <Wifi className="h-4 w-4" />
                  <AlertDescription>
                    <div className="flex items-center justify-between">
                      <span>
                        Sistema de tempo real ativo - Atualizações automáticas habilitadas
                      </span>
                      <div className="text-xs text-gray-500">
                        {(() => {
                          const stats = getStats();
                          return `${stats.activeChannels.length} conexões monitoradas`;
                        })()}
                      </div>
                    </div>
                  </AlertDescription>
                </Alert>
              )}
            
            {loading ? (
              <div className="flex items-center justify-center p-8">
                <Loader2 className="w-6 h-6 animate-spin mr-2" />
                Carregando...
              </div>
            ) : connectionData ? (
              <div className="space-y-4">
                {/* Status da Conexão */}
                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div>
                    <h3 className="font-medium">Status da Conexão</h3>
                    <p className="text-sm text-gray-600">Instância: {connectionData.instanceName}</p>
                    {connectionData.phoneNumber && (
                      <p className="text-sm text-gray-600">Telefone: {connectionData.phoneNumber}</p>
                    )}
                    {realtimeConnected && (
                      <div className="flex items-center gap-1 mt-1">
                        <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                        <span className="text-xs text-green-600">Tempo real ativo</span>
                      </div>
                    )}
                    {lastStatusCheck && (
                      <p className="text-xs text-gray-500 mt-1">
                        Última verificação: {lastStatusCheck.toLocaleTimeString('pt-BR')}
                      </p>
                    )}
                  </div>
                  <div className="text-right">
                    {getStatusBadge(connectionData.status)}
                    {connectionData.lastConnectedAt && (
                      <p className="text-xs text-gray-500 mt-1">
                        Última conexão: {new Date(connectionData.lastConnectedAt).toLocaleString()}
                      </p>
                    )}
                  </div>
                </div>
                
                {/* Ações */}
                <div className="flex gap-2 flex-wrap">
                  <Button
                    onClick={loadConnectionData}
                    disabled={actionLoading}
                    variant="outline"
                  >
                    <RefreshCw className={`w-4 h-4 mr-2 ${actionLoading ? 'animate-spin' : ''}`} />
                    Atualizar
                  </Button>
                  
                  {connectionData.status !== 'connected' && (
                    <Button
                      onClick={refreshQRCode}
                      disabled={actionLoading}
                    >
                      <QrCode className="w-4 h-4 mr-2" />
                      {connectionData.status === 'qr_ready' ? 'Atualizar QR' : 'Gerar QR Code'}
                    </Button>
                  )}
                  
                  {connectionData.status === 'connected' && (
                    <>
                      <Button
                        onClick={reconnectRealtime}
                        disabled={actionLoading || !realtimeInitialized}
                        variant="outline"
                        title="Reconectar sistema de tempo real"
                      >
                        <Wifi className="w-4 h-4 mr-2" />
                        Reconectar Tempo Real
                      </Button>

                      <Button
                        onClick={disconnectWhatsApp}
                        disabled={actionLoading}
                        variant="outline"
                        size="sm"
                      >
                        <XCircle className="h-4 w-4 mr-2" />
                        Desconectar
                      </Button>
                    </>
                  )}
                  
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="destructive" disabled={actionLoading}>
                        <Trash2 className="w-4 h-4 mr-2" />
                        Remover Instância
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Remover Instância WhatsApp</AlertDialogTitle>
                        <AlertDialogDescription>
                          Esta ação irá remover completamente a instância WhatsApp. 
                          Você precisará criar uma nova conexão para usar o WhatsApp novamente.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={removeConnection}>
                          Remover
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
                
                {/* Usuário Conectado */}
                {connectionData.status === 'connected' && (
                  <div className="border rounded-lg p-4 bg-green-50">
                    <div className="flex items-center gap-2 mb-3">
                      <CheckCircle className="w-5 h-5 text-green-600" />
                      <h3 className="font-medium text-green-800">WhatsApp Conectado com Sucesso!</h3>
                    </div>
                    
                    <div className="space-y-3">
                      {/* Status em Tempo Real */}
                      {realtimeConnected && (
                        <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                          <div className="flex items-center gap-2 mb-2">
                            <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                            <span className="text-sm font-medium text-green-800">Sistema de Tempo Real Ativo</span>
                          </div>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                            <div className="text-center">
                              <div className={`w-3 h-3 rounded-full mx-auto mb-1 ${
                                connectionData?.connectionDetails?.isOnline ? 'bg-green-500' : 'bg-red-500'
                              }`}></div>
                              <p className="text-gray-600">Status</p>
                              <p className="font-medium">
                                {connectionData?.connectionDetails?.isOnline ? 'Online' : 'Offline'}
                              </p>
                            </div>
                            
                            <div className="text-center">
                              <div className="w-3 h-3 bg-blue-500 rounded-full mx-auto mb-1 animate-pulse"></div>
                              <p className="text-gray-600">Monitoramento</p>
                              <p className="font-medium">Ativo</p>
                            </div>
                            
                            <div className="text-center">
                              <div className="w-3 h-3 bg-gray-400 rounded-full mx-auto mb-1"></div>
                              <p className="text-gray-600">Última Verificação</p>
                              <p className="font-medium">
                                {lastStatusCheck ? lastStatusCheck.toLocaleTimeString('pt-BR', { 
                                  hour: '2-digit', 
                                  minute: '2-digit' 
                                }) : '--:--'}
                              </p>
                            </div>
                            
                            <div className="text-center">
                              <div className="w-3 h-3 bg-green-500 rounded-full mx-auto mb-1"></div>
                              <p className="text-gray-600">Instância</p>
                              <p className="font-medium">Ativa</p>
                            </div>
                          </div>
                        </div>
                      )}
                      
                      {/* Informações do Perfil */}
                      <div className="flex items-center gap-3 p-3 bg-white rounded-lg border">
                        {connectionData.profilePictureUrl ? (
                          <img 
                            src={connectionData.profilePictureUrl} 
                            alt="Foto do perfil" 
                            className="w-12 h-12 rounded-full object-cover"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-full bg-gray-200 flex items-center justify-center">
                            <Phone className="w-6 h-6 text-gray-500" />
                          </div>
                        )}
                        
                        <div className="flex-1">
                          {connectionData.profileName && (
                            <div className="font-medium text-gray-900">
                              {connectionData.profileName}
                            </div>
                          )}
                          {connectionData.phoneNumber && (
                            <div className="flex items-center gap-2 text-sm text-gray-600">
                              <Phone className="w-4 h-4" />
                              <span>{connectionData.phoneNumber}</span>
                            </div>
                          )}
                          {connectionData.connectionDetails?.isOnline && (
                            <div className="flex items-center gap-2 text-sm text-green-600">
                              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                              <span>Online agora</span>
                            </div>
                          )}
                        </div>
                      </div>
                      
                      {/* Detalhes da Conexão */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-gray-700">Instância:</span>
                          <span className="text-sm text-gray-600">{connectionData.instanceName}</span>
                        </div>
                        
                        {connectionData.lastConnectedAt && (
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium text-gray-700">Conectado em:</span>
                            <span className="text-sm text-gray-600">
                              {new Date(connectionData.lastConnectedAt).toLocaleString('pt-BR')}
                            </span>
                          </div>
                        )}
                        
                        {connectionData.connectionDetails?.platform && (
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium text-gray-700">Plataforma:</span>
                            <span className="text-sm text-gray-600">{connectionData.connectionDetails.platform}</span>
                          </div>
                        )}
                        
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-gray-700">Status:</span>
                          <span className="text-sm text-green-600 font-medium">✅ Ativo e Funcionando</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="mt-4 p-3 bg-blue-50 rounded border border-blue-200">
                      <p className="text-sm text-blue-800">
                        <strong>✅ Seu WhatsApp está funcionando!</strong><br/>
                        Agora você pode receber notificações automáticas de agendamentos, 
                        lembretes de consultas e outras comunicações importantes diretamente no seu WhatsApp.
                      </p>
                    </div>
                  </div>
                )}
                
                {/* QR Code */}
                {connectionData.status === 'qr_ready' && connectionData.qrCode && (
                  <div className="border rounded-lg p-4">
                    <h3 className="font-medium mb-2">QR Code para Conexão</h3>
                    <p className="text-sm text-gray-600 mb-4">
                      Escaneie este QR Code com seu WhatsApp para conectar:
                    </p>
                    <div className="flex justify-center">
                      <img
                        src={formatQRCodeForDisplay(connectionData.qrCode)}
                        alt="QR Code WhatsApp"
                        className="max-w-xs border rounded"
                        onError={(e) => {
                          console.error('Erro ao carregar QR Code');
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    </div>
                    <div className="mt-4 text-center">
                      <p className="text-sm text-gray-600">
                        1. Abra o WhatsApp no seu celular<br/>
                        2. Vá em Configurações → Aparelhos conectados<br/>
                        3. Toque em "Conectar um aparelho"<br/>
                        4. Escaneie este QR Code
                      </p>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center p-8">
                <p className="text-gray-600 mb-4">Nenhuma conexão WhatsApp encontrada.</p>
                <Button onClick={createConnection} disabled={actionLoading}>
                  {actionLoading ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <Phone className="w-4 h-4 mr-2" />
                  )}
                  Criar Conexão WhatsApp
                </Button>
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="config">
            <EvolutionApiKeyConfig onApiKeyConfigured={() => {
              setHasApiKey(true);
              setActiveTab('connection');
            }} />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
};

export default WhatsAppConnectionNew;