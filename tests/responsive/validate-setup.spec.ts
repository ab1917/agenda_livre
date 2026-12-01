import { test, expect } from '@playwright/test';

/**
 * Teste de validação da configuração do Playwright
 * Este teste verifica se o Playwright está configurado corretamente
 * sem depender do servidor de desenvolvimento
 */

test.describe('Validação da Configuração', () => {
  test('deve ter viewport configurado', async ({ page }) => {
    const viewport = page.viewportSize();
    expect(viewport).toBeTruthy();
    expect(viewport?.width).toBeGreaterThan(0);
    expect(viewport?.height).toBeGreaterThan(0);
    
    console.log(`✓ Viewport configurado: ${viewport?.width}x${viewport?.height}`);
  });

  test('deve ter user agent configurado', async ({ page }) => {
    const userAgent = await page.evaluate(() => navigator.userAgent);
    expect(userAgent).toBeTruthy();
    expect(userAgent.length).toBeGreaterThan(0);
    
    console.log(`✓ User Agent: ${userAgent.substring(0, 50)}...`);
  });

  test('deve suportar touch events em mobile', async ({ page, isMobile }) => {
    if (isMobile) {
      const hasTouch = await page.evaluate(() => 'ontouchstart' in window);
      expect(hasTouch).toBe(true);
      console.log('✓ Touch events suportados em mobile');
    } else {
      console.log('✓ Teste executado em desktop (touch não obrigatório)');
    }
  });
});
