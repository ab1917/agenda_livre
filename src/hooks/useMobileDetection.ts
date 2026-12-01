import { useState, useEffect } from 'react';
import { MOBILE_CONFIG, isMobileEnvironment, generateMobileUrl, generateDesktopUrl, isBookingPage, wasRedirectDismissed } from '@/config/mobile';

export function useMobileDetection() {
  const [isMobile, setIsMobile] = useState(false);
  const [isTablet, setIsTablet] = useState(false);
  const [userAgent, setUserAgent] = useState('');

  useEffect(() => {
    const detectDevice = () => {
      const ua = navigator.userAgent;
      setUserAgent(ua);

      // Detectar mobile
      const mobileRegex = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i;
      const isMobileDevice = mobileRegex.test(ua);
      
      // Detectar tablet especificamente
      const tabletRegex = /iPad|Android(?=.*\bMobile\b)(?=.*\bSafari\b)|Android(?=.*\bTablet\b)/i;
      const isTabletDevice = tabletRegex.test(ua);
      
      // Verificar tamanho da tela também
      const screenWidth = window.innerWidth;
      const isMobileScreen = screenWidth <= MOBILE_CONFIG.DEVICE_DETECTION.MOBILE_BREAKPOINT;
      const isTabletScreen = screenWidth > MOBILE_CONFIG.DEVICE_DETECTION.MOBILE_BREAKPOINT && screenWidth <= MOBILE_CONFIG.DEVICE_DETECTION.TABLET_BREAKPOINT;
      
      setIsMobile(isMobileDevice || isMobileScreen);
      setIsTablet(isTabletDevice || isTabletScreen);
    };

    detectDevice();
    
    // Listener para mudanças de orientação/redimensionamento
    window.addEventListener('resize', detectDevice);
    window.addEventListener('orientationchange', detectDevice);
    
    return () => {
      window.removeEventListener('resize', detectDevice);
      window.removeEventListener('orientationchange', detectDevice);
    };
  }, []);

  const shouldUseMobileVersion = () => {
    // Usar versão mobile se for mobile ou tablet em modo portrait
    return isMobile || (isTablet && window.innerHeight > window.innerWidth);
  };

  const getMobileRedirectUrl = (currentUrl: string) => {
    const mobileUrl = generateMobileUrl(currentUrl);
    return mobileUrl === currentUrl ? null : mobileUrl;
  };

  const getDesktopRedirectUrl = (currentUrl: string) => {
    const desktopUrl = generateDesktopUrl(currentUrl);
    return desktopUrl === currentUrl ? null : desktopUrl;
  };

  return {
    isMobile,
    isTablet,
    userAgent,
    shouldUseMobileVersion,
    getMobileRedirectUrl,
    getDesktopRedirectUrl
  };
}

export function useAutoMobileRedirect() {
  const { shouldUseMobileVersion, getMobileRedirectUrl, getDesktopRedirectUrl } = useMobileDetection();

  useEffect(() => {
    // Verificar se o redirecionamento automático está habilitado
    if (!MOBILE_CONFIG.AUTO_REDIRECT.ENABLED) return;
    
    const currentUrl = window.location.href;
    const pathname = window.location.pathname;
    
    // Verificar se é uma página de agendamento público (se configurado para apenas essas páginas)
    if (MOBILE_CONFIG.AUTO_REDIRECT.ONLY_BOOKING_PAGES && !isBookingPage(pathname)) {
      return;
    }
    
    // Verificar se o redirecionamento foi dispensado recentemente
    if (wasRedirectDismissed(pathname)) {
      return;
    }

    if (shouldUseMobileVersion()) {
      const mobileUrl = getMobileRedirectUrl(currentUrl);
      if (mobileUrl && mobileUrl !== currentUrl) {
        window.location.href = mobileUrl;
      }
    } else {
      const desktopUrl = getDesktopRedirectUrl(currentUrl);
      if (desktopUrl && desktopUrl !== currentUrl) {
        window.location.href = desktopUrl;
      }
    }
  }, [shouldUseMobileVersion, getMobileRedirectUrl, getDesktopRedirectUrl]);
}