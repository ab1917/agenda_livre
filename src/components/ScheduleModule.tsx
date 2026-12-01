import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Calendar } from '@/components/ui/calendar';
import { CalendarDays, Clock, Share2, Eye, Plus, Users, Settings, RefreshCw, QrCode, Download, Ban } from 'lucide-react';
import { useAppointments } from '@/hooks/useAppointments';
import { useProfessional } from '@/hooks/useProfessional';
import AvailabilityManager from './AvailabilityManager';
import BlockedTimesManager from './BlockedTimesManager';
import PlanLimitAlert from './PlanLimitAlert';
import UnifiedCalendar from './UnifiedCalendar';
import { toast } from '@/hooks/use-toast';
import QRCode from 'qrcode';
import html2canvas from 'html2canvas';
import ResponsiveContainer from './ui/responsive-container';
import AdaptiveHeader from './ui/adaptive-header';
import ResponsiveTabNavigation from './ui/responsive-tabs';
import { MobileButton } from './ui/mobile-form';
import MobileStatsGrid from './ui/mobile-stats-grid';
import { useNavigate } from 'react-router-dom';
import '../styles/mobile-responsive.css';

const ScheduleModule = () => {
  const { professional } = useProfessional();
  const { appointments, updateAppointmentStatus, rescheduleAppointment, isLoading, refreshData } = useAppointments();
  const navigate = useNavigate();
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [viewMode, setViewMode] = useState<'calendar' | 'list' | 'availability' | 'blocked'>('calendar');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showQRCode, setShowQRCode] = useState(false);
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string>('');
  const [cachedProfessional, setCachedProfessional] = useState<any>(null);

  useEffect(() => {
    console.log('📊 ScheduleModule - Appointments atualizados:', appointments);
    console.log('👤 ScheduleModule - Professional:', professional?.id);
  }, [appointments, professional]);

  // Cache do professional para evitar perda de dados
  useEffect(() => {
    if (professional?.slug) {
      console.log('💾 Cacheando dados do profissional:', professional.slug);
      setCachedProfessional(professional);
      // Salvar no localStorage como backup
      localStorage.setItem('cached_professional', JSON.stringify(professional));
    }
  }, [professional]);

  // Recuperar cache se professional não estiver disponível
  useEffect(() => {
    if (!professional?.slug && !cachedProfessional?.slug) {
      const cached = localStorage.getItem('cached_professional');
      if (cached) {
        try {
          const parsedCached = JSON.parse(cached);
          console.log('🔄 Recuperando dados do cache:', parsedCached.slug);
          setCachedProfessional(parsedCached);
        } catch (error) {
          console.error('❌ Erro ao recuperar cache:', error);
        }
      }
    }
  }, [professional, cachedProfessional]);

  // Usar professional ou cache para gerar URL
  const currentProfessional = professional || cachedProfessional;
  
  // Gerar URL absoluta para o link público de agendamento
  const publicBookingUrl = currentProfessional?.slug ? 
    `https://voceagenda.app/agenda/${currentProfessional.slug}` : '';

  const copyToClipboard = () => {
    if (publicBookingUrl) {
      navigator.clipboard.writeText(publicBookingUrl);
      toast({
        title: 'Link copiado!',
        description: 'O link da agenda foi copiado para a área de transferência.'
      });
    }
  };

  const openPublicPage = (e: React.MouseEvent) => {
    // Prevenir comportamento padrão para evitar que o componente seja desmontado
    e.preventDefault();
    e.stopPropagation();
    
    if (publicBookingUrl) {
      // Usar window.open para abrir em uma nova aba sem afetar a página atual
      const fullUrl = publicBookingUrl.startsWith('http') ? publicBookingUrl : `${window.location.origin}/agenda/${currentProfessional?.slug}`;
      console.log('🔗 Abrindo URL pública:', fullUrl);
      console.log('👤 Professional usado:', currentProfessional?.slug, '(cache:', !!cachedProfessional, ')');
      window.open(fullUrl, '_blank', 'noopener,noreferrer');
    } else {
      console.error('❌ URL pública não disponível - slug não encontrado');
      console.log('👤 Professional atual:', currentProfessional);
      toast({
        title: 'Erro',
        description: 'Link de agendamento público não disponível. Configure seu perfil profissional primeiro.',
        variant: 'destructive'
      });
    }
  };

  const generateQRCode = async () => {
    if (!publicBookingUrl) {
      toast({
        title: 'Erro',
        description: 'Link de agendamento não disponível.',
        variant: 'destructive'
      });
      return;
    }

    try {
      const qrDataUrl = await QRCode.toDataURL(publicBookingUrl, {
        width: 300,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#FFFFFF'
        }
      });
      setQrCodeDataUrl(qrDataUrl);
      setShowQRCode(true);
    } catch (error) {
      console.error('Erro ao gerar QR Code:', error);
      toast({
        title: 'Erro',
        description: 'Não foi possível gerar o QR Code.',
        variant: 'destructive'
      });
    }
  };

  const downloadQRCode = async () => {
    if (!qrCodeDataUrl) return;

    try {
      // Criar um elemento temporário para o QR Code personalizado
      const tempDiv = document.createElement('div');
      tempDiv.style.position = 'absolute';
      tempDiv.style.left = '-9999px';
      tempDiv.style.background = 'white';
      tempDiv.style.padding = '40px 36px';
      tempDiv.style.borderRadius = '20px';
      tempDiv.style.fontFamily = 'Arial, sans-serif';
      tempDiv.style.textAlign = 'center';
      tempDiv.style.width = '380px';
      tempDiv.style.boxShadow = '0 4px 24px rgba(0,0,0,0.08)';
      
      // Título "Aqui" em negrito
      const titleEl = document.createElement('p');
      titleEl.style.cssText = 'font-size: 20px; font-weight: 800; color: #111827; margin: 0 0 12px 0;';
      titleEl.textContent = 'Aqui';

      // Logo SVG via URL pública
      const logoImg = document.createElement('img');
      logoImg.src = `${window.location.origin}/Logo_VoceAgenda.svg`;
      logoImg.style.cssText = 'height: 40px; margin: 0 auto 16px auto; display: block;';

      const subtitle = document.createElement('p');
      subtitle.style.cssText = 'color: #6b7280; font-size: 14px; margin: 0 0 16px 0;';
      subtitle.textContent = 'Escaneie para agendar';

      const qrImage = document.createElement('img');
      qrImage.src = qrCodeDataUrl;
      qrImage.style.cssText = 'width: 280px; height: 280px; margin: 0 auto 16px auto; display: block;';

      const urlText = document.createElement('p');
      urlText.style.cssText = 'color: #9ca3af; font-size: 11px; margin: 0; word-break: break-all;';
      urlText.textContent = publicBookingUrl;

      tempDiv.appendChild(titleEl);
      tempDiv.appendChild(logoImg);
      tempDiv.appendChild(subtitle);
      tempDiv.appendChild(qrImage);
      tempDiv.appendChild(urlText);
      
      document.body.appendChild(tempDiv);

      // Aguardar carregamento do logo antes de capturar
      await new Promise<void>((resolve) => {
        if (logoImg.complete) { resolve(); return; }
        logoImg.onload = () => resolve();
        logoImg.onerror = () => resolve();
      });
      
      // Capturar como imagem
      const canvas = await html2canvas(tempDiv, {
        backgroundColor: 'white',
        scale: 2
      });
      
      // Remover elemento temporário
      document.body.removeChild(tempDiv);
      
      // Download da imagem
      const link = document.createElement('a');
      link.download = `agenda-livre-qrcode-${professional?.name?.replace(/\s+/g, '-').toLowerCase() || 'agendamento'}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      
      toast({
        title: 'QR Code baixado!',
        description: 'O arquivo foi salvo em seus downloads.'
      });
    } catch (error) {
      console.error('Erro ao baixar QR Code:', error);
      toast({
        title: 'Erro',
        description: 'Não foi possível baixar o QR Code.',
        variant: 'destructive'
      });
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await refreshData();
      toast({
        title: 'Dados atualizados!',
        description: 'Os agendamentos foram recarregados com sucesso.'
      });
    } catch (error) {
      console.error('Erro ao atualizar dados:', error);
      toast({
        title: 'Erro ao atualizar',
        description: 'Não foi possível atualizar os dados.',
        variant: 'destructive'
      });
    } finally {
      setIsRefreshing(false);
    }
  };

  // Filtrar agendamentos do dia selecionado - CORRIGIDO
  const todayAppointments = selectedDate ? 
    appointments.filter(apt => {
      const aptDate = new Date(apt.appointment_date + 'T00:00:00');
      const selectedDateStr = selectedDate.toISOString().split('T')[0];
      const aptDateStr = apt.appointment_date;
      console.log('📅 Comparando datas CORRIGIDO:', { 
        selectedDateStr, 
        aptDateStr, 
        match: selectedDateStr === aptDateStr,
        selectedDate: selectedDate.toDateString(),
        aptDateObj: aptDate.toDateString()
      });
      return aptDateStr === selectedDateStr;
    }) : [];

  console.log('📅 Agendamentos do dia selecionado:', todayAppointments);

  // Estatísticas
  const today = new Date();
  const todayStr = today.toISOString().split('T')[0];
  const todayCount = appointments.filter(apt => {
    console.log('📊 Comparando data hoje:', { aptDate: apt.appointment_date, todayStr });
    return apt.appointment_date === todayStr;
  }).length;
  const pendingCount = appointments.filter(apt => apt.status === 'pending').length;
  const thisMonth = appointments.filter(apt => {
    const aptDate = new Date(apt.appointment_date);
    return aptDate.getMonth() === today.getMonth() && aptDate.getFullYear() === today.getFullYear();
  }).length;

  console.log('📊 Estatísticas calculadas:', { todayCount, pendingCount, thisMonth, totalAppointments: appointments.length });

  const scheduleStats = [
    { title: 'Agendamentos Hoje', value: todayCount.toString(), icon: <CalendarDays className="w-5 h-5" />, color: 'text-blue-600' },
    { title: 'Pendentes', value: pendingCount.toString(), icon: <Clock className="w-5 h-5" />, color: 'text-yellow-600' },
    { title: 'Este Mês', value: thisMonth.toString(), icon: <Users className="w-5 h-5" />, color: 'text-green-600' },
    { title: 'Total de Agendamentos', value: appointments.length.toString(), icon: <CalendarDays className="w-5 h-5" />, color: 'text-purple-600' },
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'confirmed': return 'bg-green-100 text-green-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      case 'completed': return 'bg-blue-100 text-blue-800';
      default: return 'bg-gray-100 text-gray-600';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'confirmed': return 'Confirmado';
      case 'pending': return 'Pendente';
      case 'cancelled': return 'Cancelado';
      case 'completed': return 'Concluído';
      default: return status;
    }
  };

  if (isLoading) {
    return (
      <div className="text-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600 mx-auto mb-4"></div>
        <p className="text-gray-600">Carregando agenda...</p>
      </div>
    );
  }

  // Preparar dados das estatísticas para o componente responsivo
  const statsData = [
    {
      label: 'Agendamentos Hoje',
      value: todayCount,
      subtitle: 'Agendamentos de hoje',
      icon: CalendarDays,
      color: 'blue' as const
    },
    {
      label: 'Pendentes',
      value: pendingCount,
      subtitle: 'Aguardando confirmação',
      icon: Clock,
      color: 'yellow' as const
    },
    {
      label: 'Este Mês',
      value: thisMonth,
      subtitle: 'Agendamentos do mês',
      icon: Users,
      color: 'green' as const
    },
    {
      label: 'Total',
      value: appointments.length,
      subtitle: 'Todos os agendamentos',
      icon: CalendarDays,
      color: 'purple' as const
    }
  ];

  // Preparar tabs para navegação responsiva
  const tabsData = [
    { id: 'calendar', label: 'Calendário', icon: CalendarDays },
    { id: 'list', label: 'Lista', icon: Users },
    { id: 'availability', label: 'Horários', icon: Settings },
    { id: 'blocked', label: 'Bloqueios', icon: Ban }
  ];

  if (isLoading) {
    return (
      <ResponsiveContainer>
        <div className="mobile-loading">
          <RefreshCw className="mobile-loading-spinner" />
          <span className="ml-2 mobile-text-responsive">Carregando agenda...</span>
        </div>
      </ResponsiveContainer>
    );
  }

  return (
    <ResponsiveContainer maxWidth="xl" padding="md">
      <div className="mobile-space-y">
        {/* Header Responsivo */}
        <AdaptiveHeader
          title="Gestão de Agenda"
          subtitle="Gerencie seus horários e agendamentos"
          icon={CalendarDays}
          actions={
            <div className="flex flex-col sm:flex-row gap-2">
              <MobileButton
                onClick={() => navigate('/app/schedule/new')}
                variant="primary"
                size="sm"
              >
                <Plus className="w-4 h-4" />
                <span>Novo Agendamento</span>
              </MobileButton>
              <MobileButton
                onClick={handleRefresh}
                disabled={isRefreshing}
                variant="secondary"
                size="sm"
              >
                <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                <span>Atualizar</span>
              </MobileButton>
              
              {publicBookingUrl && (
                <>
                  <MobileButton
                    onClick={copyToClipboard}
                    variant="secondary"
                    size="sm"
                  >
                    <Share2 className="w-4 h-4" />
                    <span className="hidden sm:inline">Copiar Link</span>
                    <span className="sm:hidden">Copiar</span>
                  </MobileButton>
                  
                  <MobileButton
                    onClick={(e) => openPublicPage(e)}
                    variant="secondary"
                    size="sm"
                  >
                    <Eye className="w-4 h-4" />
                    <span className="hidden sm:inline">Visualizar</span>
                    <span className="sm:hidden">Ver</span>
                  </MobileButton>
                </>
              )}
            </div>
          }
        />

        {/* Navegação por Tabs Responsiva */}
        <ResponsiveTabNavigation
          tabs={tabsData}
          activeTab={viewMode}
          onTabChange={(tabId) => setViewMode(tabId as 'calendar' | 'list' | 'availability' | 'blocked')}
        />

        {/* Plan Limits Alert */}
        <PlanLimitAlert />

        {/* Stats Cards Responsivos */}
        <MobileStatsGrid stats={statsData} />

      {viewMode === 'availability' ? (
        <>
          {/* Link de Compartilhamento - sempre visível */}
          {publicBookingUrl && (
            <Card>
              <CardHeader className="pb-3 sm:pb-6">
                <CardTitle className="flex items-center space-x-2 text-base sm:text-lg">
                  <Share2 className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0" />
                  <span className="truncate">Link Público de Agendamento</span>
                </CardTitle>
                <CardDescription className="text-xs sm:text-sm">Compartilhe este link para que seus clientes façam agendamentos</CardDescription>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-3 sm:space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center space-y-3 sm:space-y-0 sm:space-x-4 p-3 sm:p-4 bg-gray-50 rounded-lg">
                    <div className="flex-1 min-w-0">
                      <p className="text-xs sm:text-sm font-medium text-gray-900 mb-1">Link da sua agenda:</p>
                      <p className="text-xs sm:text-sm text-blue-600 break-all">{publicBookingUrl}</p>
                    </div>
                    <div className="flex space-x-2 flex-shrink-0">
                      <Button variant="outline" size="sm" onClick={copyToClipboard} className="text-xs sm:text-sm">
                        <span className="hidden sm:inline">Copiar Link</span>
                        <span className="sm:hidden">Copiar</span>
                      </Button>
                      <Button variant="outline" size="sm" onClick={(e) => openPublicPage(e)} className="text-xs sm:text-sm">
                        <Eye className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                        <span className="hidden sm:inline">Visualizar</span>
                        <span className="sm:hidden">Ver</span>
                      </Button>
                    </div>
                  </div>
                  
                  {/* Seção do QR Code */}
                  <div className="border-t pt-3 sm:pt-4">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-2 sm:space-y-0 mb-3">
                      <div className="flex-1">
                        <h4 className="text-xs sm:text-sm font-medium text-gray-900">QR Code de Agendamento</h4>
                        <p className="text-xs text-gray-600 mt-1">Gere um QR Code para facilitar o acesso dos seus clientes</p>
                      </div>
                      <Button variant="outline" size="sm" onClick={generateQRCode} className="text-xs sm:text-sm flex-shrink-0">
                        <QrCode className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                        <span className="hidden sm:inline">Gerar QR Code</span>
                        <span className="sm:hidden">Gerar QR</span>
                      </Button>
                    </div>
                    
                    {showQRCode && qrCodeDataUrl && (
                      <div id="qr-card-preview" className="bg-white border rounded-2xl p-4 sm:p-6 text-center shadow-sm">
                        {/* Título */}
                        <p className="text-base sm:text-lg font-bold text-gray-900 mb-2">Aqui</p>
                        {/* Logo SVG */}
                        <img
                          src="/Logo_VoceAgenda.svg"
                          alt="Você Agenda"
                          className="mx-auto mb-3 sm:mb-4 h-8 sm:h-10"
                        />
                        <p className="text-xs sm:text-sm text-gray-500 mb-3 sm:mb-4">Escaneie para agendar</p>
                        <img 
                          src={qrCodeDataUrl} 
                          alt="QR Code de Agendamento" 
                          className="mx-auto mb-3 sm:mb-4 w-32 h-32 sm:w-48 sm:h-48 lg:w-52 lg:h-52"
                        />
                        <p className="text-xs text-gray-400 break-all px-2">{publicBookingUrl}</p>
                        <Button onClick={downloadQRCode} className="w-full mt-3 sm:mt-4 text-xs sm:text-sm">
                          <Download className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                          <span className="hidden sm:inline">Baixar QR Code Personalizado</span>
                          <span className="sm:hidden">Baixar QR Code</span>
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </>
      ) : (
        <>
          {/* Link de Compartilhamento - sempre visível */}
          {publicBookingUrl && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Share2 className="w-5 h-5" />
                  <span>Link Público de Agendamento</span>
                </CardTitle>
                <CardDescription>Compartilhe este link para que seus clientes façam agendamentos</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center space-x-4 p-4 bg-gray-50 rounded-lg">
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900">Link da sua agenda:</p>
                      <p className="text-sm text-blue-600 break-all">{publicBookingUrl}</p>
                    </div>
                    <div className="flex space-x-2">
                      <Button variant="outline" size="sm" onClick={copyToClipboard}>
                        Copiar Link
                      </Button>
                      <Button variant="outline" size="sm" onClick={(e) => openPublicPage(e)}>
                        <Eye className="w-4 h-4 mr-2" />
                        Visualizar
                      </Button>
                    </div>
                  </div>
                  
                  {/* Seção do QR Code */}
                  <div className="border-t pt-4">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <h4 className="text-sm font-medium text-gray-900">QR Code de Agendamento</h4>
                        <p className="text-xs text-gray-600">Gere um QR Code para facilitar o acesso dos seus clientes</p>
                      </div>
                      <Button variant="outline" size="sm" onClick={generateQRCode}>
                        <QrCode className="w-4 h-4 mr-2" />
                        Gerar QR Code
                      </Button>
                    </div>
                    
                    {showQRCode && qrCodeDataUrl && (
                      <div id="qr-card-preview-desktop" className="bg-white border rounded-2xl p-6 text-center shadow-sm">
                        {/* Título */}
                        <p className="text-lg font-bold text-gray-900 mb-2">Aqui</p>
                        {/* Logo SVG */}
                        <img
                          src="/Logo_VoceAgenda.svg"
                          alt="Você Agenda"
                          className="mx-auto mb-4 h-10"
                        />
                        <p className="text-sm text-gray-500 mb-4">Escaneie para agendar</p>
                        <img 
                          src={qrCodeDataUrl} 
                          alt="QR Code de Agendamento" 
                          className="mx-auto mb-4"
                          style={{ width: '200px', height: '200px' }}
                        />
                        <p className="text-xs text-gray-400 break-all px-2 mb-4">{publicBookingUrl}</p>
                        <Button onClick={downloadQRCode} className="w-full">
                          <Download className="w-4 h-4 mr-2" />
                          Baixar QR Code Personalizado
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}

      {viewMode === 'availability' ? (
        <AvailabilityManager />
      ) : viewMode === 'blocked' ? (
        <BlockedTimesManager />
      ) : (
        <UnifiedCalendar 
          appointments={appointments}
          onAppointmentClick={(appointment) => {
            console.log('Appointment clicked:', appointment);
          }}
          onDateSelect={(date) => {
            setSelectedDate(date);
          }}
          onStatusUpdate={updateAppointmentStatus}
          onReschedule={rescheduleAppointment}
        />
      )}
    </div>
    </ResponsiveContainer>
  );
};

export default ScheduleModule;
