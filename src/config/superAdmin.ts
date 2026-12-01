// Configurações para o Super Admin
// Em produção, estes valores devem vir de variáveis de ambiente

export const SUPER_ADMIN_CONFIG = {
  // Credenciais para acesso direto (bypass)
  credentials: {
    email: import.meta.env.VITE_SUPER_ADMIN_EMAIL || 'admin@agendalivre.com',
    // Em produção, nunca armazene senhas no código
    password: import.meta.env.VITE_SUPER_ADMIN_PASSWORD || 'admin123', 
  },
  
  // Token de acesso com validade de 24 horas
  token: {
    // Tempo de expiração em horas
    expiryHours: 24,
    // Secret para assinar o token (deve ser uma string longa e aleatória em produção)
    secret: import.meta.env.VITE_SUPER_ADMIN_TOKEN_SECRET || 'super-admin-secret-key-change-in-production',
  },
  
  // Níveis de acesso do Super Admin
  accessLevels: {
    FULL: 'full',       // Acesso total ao sistema
    STANDARD: 'standard', // Acesso padrão (algumas restrições)
    BASIC: 'basic',     // Acesso básico (muitas restrições)
  },
  
  // Rotas protegidas
  routes: {
    login: '/admin/login',
    dashboard: '/admin/dashboard',
    settings: '/admin/settings',
  }
};
