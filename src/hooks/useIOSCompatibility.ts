import { useEffect } from 'react';

/**
 * Hook para detectar iOS e aplicar correções de compatibilidade
 */
export const useIOSCompatibility = () => {
  useEffect(() => {
    // Detectar se é iOS
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || 
                  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    
    // Detectar se é Safari
    const isSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent);
    
    if (isIOS || isSafari) {
      console.log('[iOS] Aplicando correções de compatibilidade');
      
      // Adicionar classe CSS para iOS
      document.documentElement.classList.add('ios-device');
      document.body.classList.add('ios-device');
      
      // Corrigir altura da viewport
      const updateViewportHeight = () => {
        const vh = window.innerHeight * 0.01;
        document.documentElement.style.setProperty('--vh', `${vh}px`);
      };
      
      updateViewportHeight();
      window.addEventListener('resize', updateViewportHeight);
      window.addEventListener('orientationchange', updateViewportHeight);
      
      // Detectar e corrigir teclado virtual
      let initialViewportHeight = window.innerHeight;
      let keyboardOpen = false;
      
      const handleKeyboardToggle = () => {
        const currentHeight = window.innerHeight;
        const heightDifference = initialViewportHeight - currentHeight;
        
        // Considerar teclado aberto se a diferença for maior que 150px
        const isKeyboardOpen = heightDifference > 150;
        
        if (isKeyboardOpen !== keyboardOpen) {
          keyboardOpen = isKeyboardOpen;
          
          if (keyboardOpen) {
            console.log('[iOS] Teclado virtual detectado - aplicando correções');
            document.documentElement.classList.add('ios-keyboard-open');
            document.body.classList.add('ios-keyboard-open');
            
            // Adicionar classes de correção aos elementos relevantes
            const modals = document.querySelectorAll('[role="dialog"], .modal, .popup');
            modals.forEach(modal => {
              modal.classList.add('ios-modal-keyboard-fix');
            });
            
            const formCards = document.querySelectorAll('.card, .form-container, [data-form]');
            formCards.forEach(card => {
              card.classList.add('ios-form-card');
            });
            
            const fixedElements = document.querySelectorAll('.fixed, [style*="position: fixed"]');
            fixedElements.forEach(element => {
              if (element.style.bottom || element.classList.contains('bottom-0')) {
                element.classList.add('ios-fixed-bottom');
              }
            });
            
          } else {
            console.log('[iOS] Teclado virtual fechado - removendo correções');
            document.documentElement.classList.remove('ios-keyboard-open');
            document.body.classList.remove('ios-keyboard-open');
            
            // Remover classes de correção
            document.querySelectorAll('.ios-modal-keyboard-fix').forEach(el => {
              el.classList.remove('ios-modal-keyboard-fix');
            });
            
            document.querySelectorAll('.ios-form-card').forEach(el => {
              el.classList.remove('ios-form-card');
            });
            
            document.querySelectorAll('.ios-fixed-bottom').forEach(el => {
              el.classList.remove('ios-fixed-bottom');
            });
          }
        }
      };
      
      // Monitorar mudanças na altura da viewport
      window.addEventListener('resize', handleKeyboardToggle);
      
      // Prevenir zoom em inputs e adicionar scroll automático
      const handleInputFocus = (e: Event) => {
        const target = e.target as HTMLElement;
        if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT') {
          target.style.fontSize = '16px';
          target.classList.add('ios-input-focused');
          
          // Scroll automático para o input focado após um pequeno delay
          setTimeout(() => {
            target.scrollIntoView({ 
              behavior: 'smooth', 
              block: 'center',
              inline: 'nearest'
            });
          }, 300);
        }
      };
      
      const handleInputBlur = (e: Event) => {
        const target = e.target as HTMLElement;
        if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT') {
          target.classList.remove('ios-input-focused');
        }
      };
      
      document.addEventListener('focusin', handleInputFocus);
      document.addEventListener('focusout', handleInputBlur);
      
      // Corrigir problemas de scroll
      const fixScrollIssues = () => {
        document.body.style.webkitOverflowScrolling = 'touch';
        document.body.style.overscrollBehavior = 'none';
        document.documentElement.classList.add('ios-scroll-to-input');
      };
      
      fixScrollIssues();
      
      // Aplicar correções específicas
      applyIOSFixes();
      
      // Corrigir problemas de memory leak
      const optimizePerformance = () => {
        // Limpar will-change após animações
        const elements = document.querySelectorAll('[style*="will-change"]');
        elements.forEach(el => {
          const element = el as HTMLElement;
          setTimeout(() => {
            element.style.willChange = 'auto';
          }, 1000);
        });
      };
      
      // Executar otimização periodicamente
      const performanceInterval = setInterval(optimizePerformance, 5000);
      
      // Cleanup
      return () => {
        window.removeEventListener('resize', updateViewportHeight);
        window.removeEventListener('resize', handleKeyboardToggle);
        window.removeEventListener('orientationchange', updateViewportHeight);
        document.removeEventListener('focusin', handleInputFocus);
        document.removeEventListener('focusout', handleInputBlur);
        clearInterval(performanceInterval);
        document.documentElement.classList.remove('ios-device', 'ios-keyboard-open', 'ios-scroll-to-input');
        document.body.classList.remove('ios-device', 'ios-keyboard-open');
      };
    }
  }, []);
  
  return {
    isIOS: /iPad|iPhone|iPod/.test(navigator.userAgent) || 
           (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1),
    isSafari: /^((?!chrome|android).)*safari/i.test(navigator.userAgent)
  };
};

/**
 * Função utilitária para aplicar correções específicas do iOS
 */
export const applyIOSFixes = () => {
  // Corrigir problemas de position fixed
  const fixedElements = document.querySelectorAll('.fixed');
  fixedElements.forEach(el => {
    const element = el as HTMLElement;
    element.style.transform = 'translateZ(0)';
    element.style.webkitTransform = 'translateZ(0)';
  });
  
  // Corrigir problemas de backdrop-filter
  const blurElements = document.querySelectorAll('.backdrop-blur');
  blurElements.forEach(el => {
    const element = el as HTMLElement;
    element.style.webkitBackdropFilter = element.style.backdropFilter;
  });
  
  // Corrigir problemas de flexbox
  const flexElements = document.querySelectorAll('.flex');
  flexElements.forEach(el => {
    const element = el as HTMLElement;
    element.style.display = '-webkit-flex';
  });
};

/**
 * Hook para detectar mudanças de orientação no iOS
 */
export const useIOSOrientationFix = () => {
  useEffect(() => {
    const handleOrientationChange = () => {
      // Aguardar a mudança de orientação completar
      setTimeout(() => {
        // Recalcular viewport height
        const vh = window.innerHeight * 0.01;
        document.documentElement.style.setProperty('--vh', `${vh}px`);
        
        // Aplicar correções novamente
        applyIOSFixes();
      }, 100);
    };
    
    window.addEventListener('orientationchange', handleOrientationChange);
    
    return () => {
      window.removeEventListener('orientationchange', handleOrientationChange);
    };
  }, []);
};

/**
 * Hook para otimizar performance no iOS
 */
export const useIOSPerformanceOptimization = () => {
  useEffect(() => {
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || 
                  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    
    if (isIOS) {
      // Otimizar imagens lazy loading
      const optimizeImages = () => {
        const images = document.querySelectorAll('img[loading="lazy"]');
        images.forEach(img => {
          const image = img as HTMLImageElement;
          image.style.willChange = 'auto';
        });
      };
      
      // Otimizar animações
      const optimizeAnimations = () => {
        const animatedElements = document.querySelectorAll('[class*="animate-"]');
        animatedElements.forEach(el => {
          const element = el as HTMLElement;
          element.addEventListener('animationend', () => {
            element.style.willChange = 'auto';
          });
        });
      };
      
      optimizeImages();
      optimizeAnimations();
      
      // Executar otimizações periodicamente
      const interval = setInterval(() => {
        optimizeImages();
        optimizeAnimations();
      }, 10000);
      
      return () => {
        clearInterval(interval);
      };
    }
  }, []);
};