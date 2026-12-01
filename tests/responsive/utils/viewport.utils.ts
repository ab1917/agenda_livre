import { Page } from '@playwright/test';

/**
 * Utilitários para gerenciamento de viewports
 * Spec: mobile-responsive-audit
 */

export interface ViewportConfig {
  width: number;
  height: number;
  deviceScaleFactor?: number;
}

export type BreakpointType = 'mobile' | 'tablet' | 'desktop';

/**
 * Detecta o tipo de breakpoint baseado na largura do viewport
 */
export function getBreakpointType(width: number): BreakpointType {
  if (width < 640) return 'mobile';
  if (width < 1024) return 'tablet';
  return 'desktop';
}

/**
 * Verifica se o viewport atual é mobile
 */
export function isMobile(width: number): boolean {
  return width < 640;
}

/**
 * Verifica se o viewport atual é tablet
 */
export function isTablet(width: number): boolean {
  return width >= 640 && width < 1024;
}

/**
 * Verifica se o viewport atual é desktop
 */
export function isDesktop(width: number): boolean {
  return width >= 1024;
}

/**
 * Obtém as dimensões do viewport atual
 */
export async function getViewportSize(page: Page): Promise<ViewportConfig> {
  const viewport = page.viewportSize();
  if (!viewport) {
    throw new Error('Viewport não está configurado');
  }
  return viewport;
}

/**
 * Configura um viewport customizado
 */
export async function setViewport(
  page: Page,
  config: ViewportConfig
): Promise<void> {
  await page.setViewportSize({
    width: config.width,
    height: config.height,
  });
}

/**
 * Simula rotação de tela (portrait <-> landscape)
 */
export async function rotateScreen(page: Page): Promise<void> {
  const viewport = await getViewportSize(page);
  await setViewport(page, {
    width: viewport.height,
    height: viewport.width,
    deviceScaleFactor: viewport.deviceScaleFactor,
  });
}

/**
 * Verifica se o viewport está em modo landscape
 */
export function isLandscape(viewport: ViewportConfig): boolean {
  return viewport.width > viewport.height;
}

/**
 * Verifica se o viewport está em modo portrait
 */
export function isPortrait(viewport: ViewportConfig): boolean {
  return viewport.height > viewport.width;
}

/**
 * Viewports predefinidos para testes
 */
export const VIEWPORTS = {
  mobileSmall: { width: 320, height: 568, deviceScaleFactor: 2 },
  mobileMedium: { width: 375, height: 667, deviceScaleFactor: 2 },
  mobileLarge: { width: 414, height: 896, deviceScaleFactor: 3 },
  tablet: { width: 768, height: 1024, deviceScaleFactor: 2 },
  desktopSmall: { width: 1024, height: 768, deviceScaleFactor: 1 },
  desktopLarge: { width: 1920, height: 1080, deviceScaleFactor: 1 },
} as const;

/**
 * Aguarda o viewport estar estável após redimensionamento
 */
export async function waitForViewportStable(page: Page): Promise<void> {
  await page.waitForTimeout(100);
  await page.waitForLoadState('networkidle');
}
