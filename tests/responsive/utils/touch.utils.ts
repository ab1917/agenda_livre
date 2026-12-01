import { Page, Locator } from '@playwright/test';

/**
 * Utilitários para validação de touch targets
 * Spec: mobile-responsive-audit
 * Requirements: 13.1-13.8
 */

export interface TouchTargetDimensions {
  width: number;
  height: number;
  minWidth: number;
  minHeight: number;
}

/**
 * Tamanho mínimo recomendado para touch targets (44x44px)
 * Baseado nas diretrizes de acessibilidade WCAG e Apple HIG
 */
export const MIN_TOUCH_TARGET_SIZE = 44;

/**
 * Espaçamento mínimo entre touch targets adjacentes (8px)
 */
export const MIN_TOUCH_TARGET_SPACING = 8;

/**
 * Obtém as dimensões de um elemento
 */
export async function getElementDimensions(
  locator: Locator
): Promise<{ width: number; height: number }> {
  const box = await locator.boundingBox();
  if (!box) {
    throw new Error('Elemento não encontrado ou não visível');
  }
  return {
    width: box.width,
    height: box.height,
  };
}

/**
 * Verifica se um elemento atende ao tamanho mínimo de touch target
 */
export async function isTouchTargetValid(
  locator: Locator,
  minSize: number = MIN_TOUCH_TARGET_SIZE
): Promise<boolean> {
  const dimensions = await getElementDimensions(locator);
  return dimensions.width >= minSize && dimensions.height >= minSize;
}

/**
 * Obtém as dimensões de touch target com validação
 */
export async function getTouchTargetDimensions(
  locator: Locator,
  minSize: number = MIN_TOUCH_TARGET_SIZE
): Promise<TouchTargetDimensions> {
  const dimensions = await getElementDimensions(locator);
  return {
    width: dimensions.width,
    height: dimensions.height,
    minWidth: minSize,
    minHeight: minSize,
  };
}

/**
 * Valida que um elemento tem área de toque adequada
 */
export async function validateTouchTarget(
  locator: Locator,
  minSize: number = MIN_TOUCH_TARGET_SIZE
): Promise<{ valid: boolean; message: string }> {
  const dimensions = await getElementDimensions(locator);
  const valid = dimensions.width >= minSize && dimensions.height >= minSize;
  
  if (!valid) {
    return {
      valid: false,
      message: `Touch target muito pequeno: ${dimensions.width}x${dimensions.height}px (mínimo: ${minSize}x${minSize}px)`,
    };
  }
  
  return {
    valid: true,
    message: `Touch target válido: ${dimensions.width}x${dimensions.height}px`,
  };
}

/**
 * Calcula o espaçamento entre dois elementos
 */
export async function getSpacingBetweenElements(
  element1: Locator,
  element2: Locator
): Promise<number> {
  const box1 = await element1.boundingBox();
  const box2 = await element2.boundingBox();
  
  if (!box1 || !box2) {
    throw new Error('Um ou ambos os elementos não foram encontrados');
  }
  
  // Calcula a distância horizontal ou vertical (a menor)
  const horizontalSpacing = Math.abs(box2.x - (box1.x + box1.width));
  const verticalSpacing = Math.abs(box2.y - (box1.y + box1.height));
  
  return Math.min(horizontalSpacing, verticalSpacing);
}

/**
 * Valida espaçamento entre elementos interativos adjacentes
 */
export async function validateTouchTargetSpacing(
  element1: Locator,
  element2: Locator,
  minSpacing: number = MIN_TOUCH_TARGET_SPACING
): Promise<{ valid: boolean; message: string }> {
  const spacing = await getSpacingBetweenElements(element1, element2);
  const valid = spacing >= minSpacing;
  
  if (!valid) {
    return {
      valid: false,
      message: `Espaçamento insuficiente: ${spacing}px (mínimo: ${minSpacing}px)`,
    };
  }
  
  return {
    valid: true,
    message: `Espaçamento adequado: ${spacing}px`,
  };
}

/**
 * Simula um toque em um elemento
 */
export async function tap(locator: Locator): Promise<void> {
  await locator.tap();
}

/**
 * Simula um toque longo (long press)
 */
export async function longPress(
  locator: Locator,
  duration: number = 500
): Promise<void> {
  const box = await locator.boundingBox();
  if (!box) {
    throw new Error('Elemento não encontrado');
  }
  
  const page = locator.page();
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(duration);
}

/**
 * Verifica se um elemento tem feedback visual em hover/active
 */
export async function hasTouchFeedback(
  locator: Locator
): Promise<boolean> {
  // Obtém o estilo inicial
  const initialStyle = await locator.evaluate((el) => {
    const computed = window.getComputedStyle(el);
    return {
      backgroundColor: computed.backgroundColor,
      opacity: computed.opacity,
      transform: computed.transform,
    };
  });
  
  // Simula hover
  await locator.hover();
  
  // Obtém o estilo após hover
  const hoverStyle = await locator.evaluate((el) => {
    const computed = window.getComputedStyle(el);
    return {
      backgroundColor: computed.backgroundColor,
      opacity: computed.opacity,
      transform: computed.transform,
    };
  });
  
  // Verifica se houve mudança visual
  return (
    initialStyle.backgroundColor !== hoverStyle.backgroundColor ||
    initialStyle.opacity !== hoverStyle.opacity ||
    initialStyle.transform !== hoverStyle.transform
  );
}

/**
 * Valida múltiplos touch targets em uma lista
 */
export async function validateTouchTargetList(
  locators: Locator[],
  minSize: number = MIN_TOUCH_TARGET_SIZE
): Promise<Array<{ index: number; valid: boolean; message: string }>> {
  const results = [];
  
  for (let i = 0; i < locators.length; i++) {
    const result = await validateTouchTarget(locators[i], minSize);
    results.push({
      index: i,
      ...result,
    });
  }
  
  return results;
}
