import { useEffect, useRef, useCallback, useState } from 'react';

// Hook específico para gerenciar o teclado virtual no iOS
export const useIOSKeyboard = () => {
  const initialHeightRef = useRef<number>(0);
  const keyboardOpenRef = useRef<boolean>(false);
  const resizeTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    // Detectar se é iOS
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || 
                  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    
    if (!isIOS) return;

    console.log('[iOS Keyboard] Inicializando gerenciamento do teclado virtual');
    
    // Armazenar altura inicial e aplicar classe de container
    initialHeightRef.current = window.innerHeight;
    
    // Aplicar classe de container iOS ao elemento principal
    const mainContainer = document.querySelector('main, .main-content, #root > div, body');
    if (mainContainer) {
      mainContainer.classList.add('ios-container-fix');
    }
    
    const handleResize = () => {
      // Debounce para evitar múltiplas execuções
      if (resizeTimeoutRef.current) {
        clearTimeout(resizeTimeoutRef.current);
      }
      
      resizeTimeoutRef.current = setTimeout(() => {
        const currentHeight = window.innerHeight;
        const heightDifference = initialHeightRef.current - currentHeight;
        
        // Detecção mais restritiva para evitar falsos positivos
        // Considerar teclado aberto apenas se:
        // 1. A diferença for significativa (>250px para telas grandes)
        // 2. Há um input focado que realmente precisa de teclado
        // 3. O input focado não é de tipo que não abre teclado
        const activeElement = document.activeElement;
        const hasActiveInput = activeElement && 
          (activeElement.tagName === 'INPUT' || 
           activeElement.tagName === 'TEXTAREA' || 
           activeElement.tagName === 'SELECT');
        
        let needsKeyboard = false;
        if (hasActiveInput && activeElement.tagName === 'INPUT') {
          const inputType = (activeElement as HTMLInputElement).type;
          needsKeyboard = !['button', 'submit', 'reset', 'checkbox', 'radio', 'file', 'image', 'hidden'].includes(inputType);
        } else if (hasActiveInput) {
          needsKeyboard = true; // textarea e select sempre precisam de teclado
        }
        
        const minHeightDifference = window.screen.height > 800 ? 250 : 200;
        const isKeyboardOpen = heightDifference > minHeightDifference && needsKeyboard;
        
        console.log(`[iOS Keyboard Debug] Altura inicial: ${initialHeightRef.current}, Atual: ${currentHeight}, Diferença: ${heightDifference}, Input ativo: ${!!hasActiveInput}, Precisa teclado: ${needsKeyboard}, Teclado detectado: ${isKeyboardOpen}`);
        
        if (isKeyboardOpen !== keyboardOpenRef.current) {
          keyboardOpenRef.current = isKeyboardOpen;
          
          if (isKeyboardOpen) {
            handleKeyboardOpen(heightDifference);
          } else {
            handleKeyboardClose();
          }
        }
      }, 50); // Reduzir delay para resposta mais rápida
    };
    
    const handleKeyboardOpen = (keyboardHeight: number) => {
      console.log(`[iOS Keyboard] Teclado aberto - altura: ${keyboardHeight}px`);
      
      // Adicionar classes CSS
      document.documentElement.classList.add('ios-keyboard-open');
      document.body.classList.add('ios-keyboard-open');
      
      // Definir variável CSS com altura do teclado
      document.documentElement.style.setProperty('--keyboard-height', `${keyboardHeight}px`);
      
      // Aplicar correções aos modais existentes
      const modals = document.querySelectorAll('.ios-modal-keyboard-fix');
      modals.forEach(modal => {
        modal.classList.add('ios-keyboard-open');
      });
      
      // Aplicar correções aos cards de formulário existentes
      const formCards = document.querySelectorAll('.ios-form-card');
      formCards.forEach(card => {
        card.classList.add('ios-keyboard-open');
      });
      
      // Aplicar correções aos elementos fixos na parte inferior
      const fixedElements = document.querySelectorAll('.fixed, [style*="position: fixed"]');
      fixedElements.forEach(element => {
        const computedStyle = window.getComputedStyle(element);
        if (computedStyle.bottom !== 'auto' || element.classList.contains('bottom-0')) {
          element.classList.add('ios-fixed-bottom');
        }
      });
      
      // Aplicar correção ao container principal
      const mainContainer = document.querySelector('main, .main-content, #root > div');
      if (mainContainer) {
        mainContainer.classList.add('ios-keyboard-fix');
      }
    };
    
    const handleKeyboardClose = () => {
      console.log('[iOS Keyboard] Teclado fechado');
      
      // Remover classes CSS
      document.documentElement.classList.remove('ios-keyboard-open');
      document.body.classList.remove('ios-keyboard-open');
      
      // Remover variável CSS
      document.documentElement.style.removeProperty('--keyboard-height');
      
      // Remover apenas a classe ios-keyboard-open dos modais (manter ios-modal-keyboard-fix)
      const modals = document.querySelectorAll('.ios-modal-keyboard-fix');
      modals.forEach(modal => modal.classList.remove('ios-keyboard-open'));
      
      // Remover apenas a classe ios-keyboard-open dos cards (manter ios-form-card)
      const formCards = document.querySelectorAll('.ios-form-card');
      formCards.forEach(card => card.classList.remove('ios-keyboard-open'));
      
      // Remover classes temporárias de correção
      document.querySelectorAll('.ios-fixed-bottom').forEach(el => {
        el.classList.remove('ios-fixed-bottom');
      });
      
      document.querySelectorAll('.ios-keyboard-fix').forEach(el => {
        el.classList.remove('ios-keyboard-fix');
      });
    };
    
    const handleInputFocus = (e: Event) => {
      const target = e.target as HTMLElement;
      
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT') {
        // Prevenir zoom
        target.style.fontSize = '16px';
        target.classList.add('ios-input-focused');
        
        // Verificar se é um input que realmente precisa de teclado
        const inputType = (target as HTMLInputElement).type;
        const needsKeyboard = !['button', 'submit', 'reset', 'checkbox', 'radio', 'file', 'image'].includes(inputType);
        
        if (needsKeyboard) {
          // Aguardar um pouco para o teclado aparecer
          setTimeout(() => {
            // Verificar se o elemento ainda está focado e se o teclado realmente abriu
            if (document.activeElement === target) {
              const currentHeight = window.innerHeight;
              const heightDifference = initialHeightRef.current - currentHeight;
              
              // Se houve mudança significativa na altura, fazer scroll
              if (heightDifference > 100) {
                const rect = target.getBoundingClientRect();
                const viewportHeight = window.innerHeight;
                
                // Se o input está muito baixo na tela, fazer scroll
                if (rect.bottom > viewportHeight - 60) {
                  target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'center',
                    inline: 'nearest'
                  });
                }
              }
            }
          }, 400); // Aumentar delay para aguardar o teclado
        }
      }
    };
    
    const handleInputBlur = (e: Event) => {
      const target = e.target as HTMLElement;
      
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT') {
        target.classList.remove('ios-input-focused');
      }
    };
    
    const handleOrientationChange = () => {
      // Atualizar altura inicial após mudança de orientação
      setTimeout(() => {
        initialHeightRef.current = window.innerHeight;
        keyboardOpenRef.current = false;
        handleKeyboardClose();
      }, 500);
    };
    
    // Adicionar event listeners
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleOrientationChange);
    document.addEventListener('focusin', handleInputFocus);
    document.addEventListener('focusout', handleInputBlur);
    
    // Cleanup
    return () => {
      if (resizeTimeoutRef.current) {
        clearTimeout(resizeTimeoutRef.current);
      }
      
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleOrientationChange);
      document.removeEventListener('focusin', handleInputFocus);
      document.removeEventListener('focusout', handleInputBlur);
      
      // Limpar classes e container
      handleKeyboardClose();
      
      // Remover classe de container iOS
      const mainContainer = document.querySelector('.ios-container-fix');
      if (mainContainer) {
        mainContainer.classList.remove('ios-container-fix');
      }
    };
  }, []);
};

// Hook para componentes específicos que precisam reagir ao teclado
export const useIOSKeyboardAware = (callback?: (isOpen: boolean) => void) => {
  useEffect(() => {
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || 
                  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    
    if (!isIOS || !callback) return;
    
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.type === 'attributes' && mutation.attributeName === 'class') {
          const target = mutation.target as HTMLElement;
          if (target === document.documentElement) {
            const isKeyboardOpen = target.classList.contains('ios-keyboard-open');
            callback(isKeyboardOpen);
          }
        }
      });
    });
    
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class']
    });
    
    return () => {
      observer.disconnect();
    };
  }, [callback]);
};