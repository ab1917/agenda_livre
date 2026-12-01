export const MOBILE_CONFIG = {
  // Configurações do subdomínio mobile
  MOBILE_SUBDOMAIN: 'm',
  
  // Configurações de redirecionamento automático
  AUTO_REDIRECT: {
    ENABLED: true,
    ONLY_BOOKING_PAGES: true,
    REMEMBER_DISMISSAL: true,
    DISMISSAL_DURATION: 24 * 60 * 60 * 1000, // 24 horas em ms
  },
  
  // Configurações de detecção de dispositivo
  DEVICE_DETECTION: {
    MOBILE_BREAKPOINT: 768,
    TABLET_BREAKPOINT: 1024,
    FORCE_MOBILE_USER_AGENTS: [
      'iPhone',
      'Android',
      'webOS',
      'BlackBerry',
      'Windows Phone'
    ],
    TABLET_USER_AGENTS: [
      'iPad',
      'Android.*Tablet',
      'Kindle'
    ]
  },
  
  // Configurações da interface mobile
  UI: {
    STEP_NAVIGATION: true,
    STICKY_HEADER: true,
    BOTTOM_ACTIONS: true,
    COMPACT_CARDS: true,
    TOUCH_FRIENDLY_BUTTONS: true,
    BUTTON_HEIGHT: 48, // em pixels
    MINIMUM_TOUCH_TARGET: 44, // em pixels
  },
  
  // Configurações de performance mobile
  PERFORMANCE: {
    LAZY_LOAD_IMAGES: true,
    REDUCE_ANIMATIONS: true,
    OPTIMIZE_FONTS: true,
    PRELOAD_CRITICAL_RESOURCES: true,
  },
  
  // Configurações específicas do iOS
  IOS: {
    KEYBOARD_FIX: true,
    ORIENTATION_FIX: true,
    SAFARI_FIXES: true,
    PWA_OPTIMIZATIONS: true,
  }
};

// Função para verificar se está no ambiente mobile
export function isMobileEnvironment(): boolean {
  if (typeof window === 'undefined') return false;
  return window.location.hostname.startsWith(`${MOBILE_CONFIG.MOBILE_SUBDOMAIN}.`);
}

// Função para gerar URL mobile
export function generateMobileUrl(url: string): string {
  try {
    const urlObj = new URL(url);
    const hostname = urlObj.hostname;
    
    // Se já é mobile, retornar a mesma URL
    if (hostname.startsWith(`${MOBILE_CONFIG.MOBILE_SUBDOMAIN}.`)) {
      return url;
    }
    
    // Remover www. se existir e adicionar m.
    const cleanHostname = hostname.replace(/^www\./, '');
    const mobileHostname = `${MOBILE_CONFIG.MOBILE_SUBDOMAIN}.${cleanHostname}`;
    
    urlObj.hostname = mobileHostname;
    return urlObj.toString();
  } catch (error) {
    console.error('Erro ao gerar URL mobile:', error);
    return url;
  }
}

// Função para gerar URL desktop
export function generateDesktopUrl(url: string): string {
  try {
    const urlObj = new URL(url);
    const hostname = urlObj.hostname;
    
    // Se não é mobile, retornar a mesma URL
    if (!hostname.startsWith(`${MOBILE_CONFIG.MOBILE_SUBDOMAIN}.`)) {
      return url;
    }
    
    // Remover m. do hostname
    const desktopHostname = hostname.replace(new RegExp(`^${MOBILE_CONFIG.MOBILE_SUBDOMAIN}\.`), '');
    urlObj.hostname = desktopHostname;
    
    return urlObj.toString();
  } catch (error) {
    console.error('Erro ao gerar URL desktop:', error);
    return url;
  }
}

// Função para verificar se é uma página de agendamento
export function isBookingPage(pathname: string = window.location.pathname): boolean {
  return /\/agenda\/[^/]+/.test(pathname);
}

// Função para verificar se o redirecionamento foi dispensado
export function wasRedirectDismissed(pathname: string): boolean {
  if (!MOBILE_CONFIG.AUTO_REDIRECT.REMEMBER_DISMISSAL) return false;
  
  const dismissedKey = `mobile-redirect-dismissed-${pathname}`;
  const dismissedTime = localStorage.getItem(dismissedKey);
  
  if (!dismissedTime) return false;
  
  const dismissedTimestamp = parseInt(dismissedTime, 10);
  const now = Date.now();
  const duration = MOBILE_CONFIG.AUTO_REDIRECT.DISMISSAL_DURATION;
  
  return (now - dismissedTimestamp) < duration;
}

// Função para marcar redirecionamento como dispensado
export function markRedirectDismissed(pathname: string): void {
  if (!MOBILE_CONFIG.AUTO_REDIRECT.REMEMBER_DISMISSAL) return;
  
  const dismissedKey = `mobile-redirect-dismissed-${pathname}`;
  localStorage.setItem(dismissedKey, Date.now().toString());
}