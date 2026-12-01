import { Page, Locator } from '@playwright/test';

/**
 * Utilitários para medição de elementos e validação de propriedades CSS
 * Spec: mobile-responsive-audit
 * Requirements: 1.6, 1.7, 10.1-10.7, 11.1-11.7
 */

export interface ElementDimensions {
  width: number;
  height: number;
  x: number;
  y: number;
}

export interface SpacingValues {
  paddingTop: number;
  paddingRight: number;
  paddingBottom: number;
  paddingLeft: number;
  marginTop: number;
  marginRight: number;
  marginBottom: number;
  marginLeft: number;
}

export interface FontProperties {
  fontSize: number;
  lineHeight: number;
  fontFamily: string;
  fontWeight: string;
}

/**
 * Obtém as dimensões completas de um elemento
 */
export async function getElementDimensions(
  locator: Locator
): Promise<ElementDimensions> {
  const box = await locator.boundingBox();
  if (!box) {
    throw new Error('Elemento não encontrado ou não visível');
  }
  return box;
}

/**
 * Verifica se há overflow horizontal na página
 */
export async function hasHorizontalOverflow(page: Page): Promise<boolean> {
  return await page.evaluate(() => {
    return document.documentElement.scrollWidth > document.documentElement.clientWidth;
  });
}

/**
 * Obtém a largura de scroll da página
 */
export async function getScrollWidth(page: Page): Promise<number> {
  return await page.evaluate(() => document.documentElement.scrollWidth);
}

/**
 * Obtém a largura do cliente (viewport)
 */
export async function getClientWidth(page: Page): Promise<number> {
  return await page.evaluate(() => document.documentElement.clientWidth);
}

/**
 * Verifica se um elemento específico tem overflow horizontal
 */
export async function elementHasHorizontalOverflow(
  locator: Locator
): Promise<boolean> {
  return await locator.evaluate((el) => {
    return el.scrollWidth > el.clientWidth;
  });
}

/**
 * Obtém o tamanho de fonte de um elemento em pixels
 */
export async function getFontSize(locator: Locator): Promise<number> {
  const fontSize = await locator.evaluate((el) => {
    return parseFloat(window.getComputedStyle(el).fontSize);
  });
  return fontSize;
}

/**
 * Valida que o tamanho de fonte atende ao mínimo especificado
 */
export async function validateMinFontSize(
  locator: Locator,
  minSize: number
): Promise<{ valid: boolean; actual: number; message: string }> {
  const actual = await getFontSize(locator);
  const valid = actual >= minSize;
  
  return {
    valid,
    actual,
    message: valid
      ? `Tamanho de fonte válido: ${actual}px`
      : `Tamanho de fonte muito pequeno: ${actual}px (mínimo: ${minSize}px)`,
  };
}

/**
 * Obtém as propriedades de fonte de um elemento
 */
export async function getFontProperties(
  locator: Locator
): Promise<FontProperties> {
  return await locator.evaluate((el) => {
    const computed = window.getComputedStyle(el);
    return {
      fontSize: parseFloat(computed.fontSize),
      lineHeight: parseFloat(computed.lineHeight),
      fontFamily: computed.fontFamily,
      fontWeight: computed.fontWeight,
    };
  });
}

/**
 * Valida que o line-height atende ao mínimo especificado
 */
export async function validateMinLineHeight(
  locator: Locator,
  minRatio: number = 1.5
): Promise<{ valid: boolean; actual: number; message: string }> {
  const props = await getFontProperties(locator);
  const ratio = props.lineHeight / props.fontSize;
  const valid = ratio >= minRatio;
  
  return {
    valid,
    actual: ratio,
    message: valid
      ? `Line-height válido: ${ratio.toFixed(2)}`
      : `Line-height muito pequeno: ${ratio.toFixed(2)} (mínimo: ${minRatio})`,
  };
}

/**
 * Obtém os valores de espaçamento (padding e margin) de um elemento
 */
export async function getSpacing(locator: Locator): Promise<SpacingValues> {
  return await locator.evaluate((el) => {
    const computed = window.getComputedStyle(el);
    return {
      paddingTop: parseFloat(computed.paddingTop),
      paddingRight: parseFloat(computed.paddingRight),
      paddingBottom: parseFloat(computed.paddingBottom),
      paddingLeft: parseFloat(computed.paddingLeft),
      marginTop: parseFloat(computed.marginTop),
      marginRight: parseFloat(computed.marginRight),
      marginBottom: parseFloat(computed.marginBottom),
      marginLeft: parseFloat(computed.marginLeft),
    };
  });
}

/**
 * Valida padding mínimo nas bordas
 */
export async function validateMinPadding(
  locator: Locator,
  minPadding: number
): Promise<{ valid: boolean; message: string }> {
  const spacing = await getSpacing(locator);
  const valid =
    spacing.paddingTop >= minPadding &&
    spacing.paddingRight >= minPadding &&
    spacing.paddingBottom >= minPadding &&
    spacing.paddingLeft >= minPadding;
  
  if (!valid) {
    return {
      valid: false,
      message: `Padding insuficiente: ${spacing.paddingTop}px ${spacing.paddingRight}px ${spacing.paddingBottom}px ${spacing.paddingLeft}px (mínimo: ${minPadding}px)`,
    };
  }
  
  return {
    valid: true,
    message: `Padding adequado: ${spacing.paddingTop}px ${spacing.paddingRight}px ${spacing.paddingBottom}px ${spacing.paddingLeft}px`,
  };
}

/**
 * Obtém o gap de um grid ou flexbox
 */
export async function getGap(locator: Locator): Promise<number> {
  return await locator.evaluate((el) => {
    const computed = window.getComputedStyle(el);
    const gap = computed.gap || computed.gridGap;
    return parseFloat(gap) || 0;
  });
}

/**
 * Valida gap mínimo de um grid
 */
export async function validateMinGap(
  locator: Locator,
  minGap: number
): Promise<{ valid: boolean; actual: number; message: string }> {
  const actual = await getGap(locator);
  const valid = actual >= minGap;
  
  return {
    valid,
    actual,
    message: valid
      ? `Gap adequado: ${actual}px`
      : `Gap insuficiente: ${actual}px (mínimo: ${minGap}px)`,
  };
}

/**
 * Obtém a largura máxima de um elemento
 */
export async function getMaxWidth(locator: Locator): Promise<number | null> {
  return await locator.evaluate((el) => {
    const computed = window.getComputedStyle(el);
    const maxWidth = computed.maxWidth;
    if (maxWidth === 'none') return null;
    return parseFloat(maxWidth);
  });
}

/**
 * Conta o número de caracteres por linha em um elemento de texto
 */
export async function getCharactersPerLine(locator: Locator): Promise<number> {
  return await locator.evaluate((el) => {
    const text = el.textContent || '';
    const computed = window.getComputedStyle(el);
    const fontSize = parseFloat(computed.fontSize);
    const width = el.clientWidth;
    
    // Estimativa aproximada (0.5em por caractere em média)
    const avgCharWidth = fontSize * 0.5;
    return Math.floor(width / avgCharWidth);
  });
}

/**
 * Verifica se um elemento está visível no viewport
 */
export async function isInViewport(locator: Locator): Promise<boolean> {
  return await locator.evaluate((el) => {
    const rect = el.getBoundingClientRect();
    return (
      rect.top >= 0 &&
      rect.left >= 0 &&
      rect.bottom <= window.innerHeight &&
      rect.right <= window.innerWidth
    );
  });
}

/**
 * Obtém a posição de um elemento (sticky, fixed, relative, etc)
 */
export async function getPosition(locator: Locator): Promise<string> {
  return await locator.evaluate((el) => {
    return window.getComputedStyle(el).position;
  });
}

/**
 * Verifica se um elemento está fixo (sticky ou fixed)
 */
export async function isFixed(locator: Locator): Promise<boolean> {
  const position = await getPosition(locator);
  return position === 'fixed' || position === 'sticky';
}

/**
 * Obtém o número de colunas de um grid
 */
export async function getGridColumns(locator: Locator): Promise<number> {
  return await locator.evaluate((el) => {
    const computed = window.getComputedStyle(el);
    const gridTemplateColumns = computed.gridTemplateColumns;
    if (gridTemplateColumns === 'none') return 0;
    return gridTemplateColumns.split(' ').length;
  });
}

/**
 * Valida que um grid tem o número esperado de colunas
 */
export async function validateGridColumns(
  locator: Locator,
  expectedColumns: number
): Promise<{ valid: boolean; actual: number; message: string }> {
  const actual = await getGridColumns(locator);
  const valid = actual === expectedColumns;
  
  return {
    valid,
    actual,
    message: valid
      ? `Grid com ${actual} colunas (esperado: ${expectedColumns})`
      : `Grid com ${actual} colunas, esperado ${expectedColumns}`,
  };
}

/**
 * Obtém o z-index de um elemento
 */
export async function getZIndex(locator: Locator): Promise<number> {
  return await locator.evaluate((el) => {
    const zIndex = window.getComputedStyle(el).zIndex;
    return zIndex === 'auto' ? 0 : parseInt(zIndex, 10);
  });
}
