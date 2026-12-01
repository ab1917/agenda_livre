import { defineConfig, devices } from '@playwright/test';

/**
 * Configuração do Playwright para testes de responsividade
 * Spec: mobile-responsive-audit
 * 
 * Esta configuração define múltiplos viewports para testar a aplicação
 * em diferentes tamanhos de tela: mobile (320px, 375px, 414px), 
 * tablet (768px) e desktop (1024px, 1920px).
 */
export default defineConfig({
  testDir: './tests/responsive',
  
  // Timeout para cada teste (30 segundos)
  timeout: 30 * 1000,
  
  // Configuração de expect
  expect: {
    timeout: 5000
  },
  
  // Executar testes em paralelo
  fullyParallel: true,
  
  // Falhar o build se houver testes com .only
  forbidOnly: !!process.env.CI,
  
  // Retry em caso de falha (apenas em CI)
  retries: process.env.CI ? 2 : 0,
  
  // Número de workers
  workers: process.env.CI ? 1 : undefined,
  
  // Reporter
  reporter: [
    ['html', { outputFolder: 'playwright-report' }],
    ['json', { outputFile: 'test-results/results.json' }],
    ['list']
  ],
  
  // Configuração compartilhada para todos os projetos
  use: {
    // URL base da aplicação
    baseURL: 'http://localhost:5173',
    
    // Coletar trace em caso de falha
    trace: 'on-first-retry',
    
    // Screenshot em caso de falha
    screenshot: 'only-on-failure',
    
    // Vídeo em caso de falha
    video: 'retain-on-failure',
  },

  // Configurar servidor de desenvolvimento
  // Comentado para permitir testes sem servidor rodando
  // Descomente quando for executar testes E2E completos
  // webServer: {
  //   command: 'npm run dev',
  //   url: 'http://localhost:5173',
  //   reuseExistingServer: !process.env.CI,
  //   timeout: 120 * 1000,
  // },

  // Projetos de teste para diferentes viewports
  projects: [
    // Mobile Small - 320px (iPhone SE antigo, dispositivos pequenos)
    {
      name: 'mobile-small',
      use: {
        ...devices['iPhone SE'],
        viewport: { width: 320, height: 568 },
        deviceScaleFactor: 2,
        isMobile: true,
        hasTouch: true,
      },
    },

    // Mobile Medium - 375px (iPhone padrão)
    {
      name: 'mobile-medium',
      use: {
        ...devices['iPhone 12'],
        viewport: { width: 375, height: 667 },
        deviceScaleFactor: 2,
        isMobile: true,
        hasTouch: true,
      },
    },

    // Mobile Large - 414px (iPhone Plus, dispositivos grandes)
    {
      name: 'mobile-large',
      use: {
        ...devices['iPhone 12 Pro Max'],
        viewport: { width: 414, height: 896 },
        deviceScaleFactor: 3,
        isMobile: true,
        hasTouch: true,
      },
    },

    // Tablet - 768px (iPad Mini)
    {
      name: 'tablet',
      use: {
        ...devices['iPad Mini'],
        viewport: { width: 768, height: 1024 },
        deviceScaleFactor: 2,
        isMobile: true,
        hasTouch: true,
      },
    },

    // Desktop Small - 1024px
    {
      name: 'desktop-small',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1024, height: 768 },
        deviceScaleFactor: 1,
        isMobile: false,
        hasTouch: false,
      },
    },

    // Desktop Large - 1920px (Full HD)
    {
      name: 'desktop-large',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1920, height: 1080 },
        deviceScaleFactor: 1,
        isMobile: false,
        hasTouch: false,
      },
    },

    // Landscape Mobile - Para testes de orientação
    {
      name: 'mobile-landscape',
      use: {
        ...devices['iPhone 12'],
        viewport: { width: 844, height: 390 },
        deviceScaleFactor: 3,
        isMobile: true,
        hasTouch: true,
      },
    },

    // Landscape Tablet - Para testes de orientação
    {
      name: 'tablet-landscape',
      use: {
        ...devices['iPad Mini landscape'],
        viewport: { width: 1024, height: 768 },
        deviceScaleFactor: 2,
        isMobile: true,
        hasTouch: true,
      },
    },
  ],
});
