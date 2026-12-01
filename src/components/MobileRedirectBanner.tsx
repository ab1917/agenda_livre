import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Smartphone, X } from 'lucide-react';
import { MOBILE_CONFIG, isMobileEnvironment, generateMobileUrl, isBookingPage, markRedirectDismissed, wasRedirectDismissed } from '@/config/mobile';

export function MobileRedirectBanner() {
  const [showBanner, setShowBanner] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    // Verificar se deve mostrar o banner
    const checkShouldShow = () => {
      // Não mostrar se já foi dispensado nesta sessão
      if (dismissed) return false;
      
      // Não mostrar se já está no subdomínio mobile
      if (isMobileEnvironment()) return false;
      
      // Não mostrar se não é uma página de agendamento
      if (!isBookingPage()) return false;
      
      // Verificar se já foi dispensado anteriormente (localStorage)
      if (wasRedirectDismissed(window.location.pathname)) return false;
      
      // Verificar se é mobile
      const userAgent = navigator.userAgent.toLowerCase();
      const mobileAgents = MOBILE_CONFIG.DEVICE_DETECTION.FORCE_MOBILE_USER_AGENTS.map(agent => agent.toLowerCase());
      const isMobileDevice = mobileAgents.some(agent => userAgent.includes(agent));
      const isMobileScreen = window.innerWidth <= MOBILE_CONFIG.DEVICE_DETECTION.MOBILE_BREAKPOINT;
      
      return isMobileDevice || isMobileScreen;
    };

    const shouldShow = checkShouldShow();
    setShowBanner(shouldShow);
  }, [dismissed]);

  const handleRedirect = () => {
    const mobileUrl = generateMobileUrl(window.location.href);
    window.location.href = mobileUrl;
  };

  const handleDismiss = () => {
    setDismissed(true);
    setShowBanner(false);
    markRedirectDismissed(window.location.pathname);
  };

  if (!showBanner) {
    return null;
  }

  return (
    <div className="fixed top-0 left-0 right-0 z-50 p-4">
      <Card className="bg-blue-50 border-blue-200 shadow-lg">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <div className="flex-shrink-0">
              <Smartphone className="h-5 w-5 text-blue-600 mt-0.5" />
            </div>
            <div className="flex-1">
              <h3 className="font-medium text-blue-900 text-sm">
                Versão Mobile Disponível
              </h3>
              <p className="text-blue-700 text-xs mt-1">
                Acesse nossa versão otimizada para dispositivos móveis para uma melhor experiência de agendamento.
              </p>
              <div className="flex gap-2 mt-3">
                <Button
                  onClick={handleRedirect}
                  size="sm"
                  className="bg-blue-600 hover:bg-blue-700 text-white text-xs h-8"
                >
                  Acessar Versão Mobile
                </Button>
                <Button
                  onClick={handleDismiss}
                  variant="outline"
                  size="sm"
                  className="border-blue-300 text-blue-700 hover:bg-blue-100 text-xs h-8"
                >
                  Continuar Aqui
                </Button>
              </div>
            </div>
            <Button
              onClick={handleDismiss}
              variant="ghost"
              size="sm"
              className="flex-shrink-0 h-6 w-6 p-0 text-blue-600 hover:bg-blue-100"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}