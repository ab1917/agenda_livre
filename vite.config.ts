import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
import { Plugin } from 'vite';

// Plugin para adicionar cabeçalhos CSP
function cspPlugin(): Plugin {
  return {
    name: 'vite-plugin-csp',
    transformIndexHtml(html) {
      return html.replace(
        '<head>',
        `<head>
    <meta http-equiv="Content-Security-Policy" content="default-src 'self'; connect-src 'self' https://api.supabase.co https://*.ab7digital.com.br https://*.supabase.co https://*.stripe.com https://checkout.stripe.com https://js.stripe.com https://hooks.stripe.com https://api.mercadopago.com https://*.mercadopago.com wss://localhost:* ws://localhost:* wss://agendalivre.ab7digital.com.br:* ws://agendalivre.ab7digital.com.br:*; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://*.stripe.com https://js.stripe.com https://*.js.stripe.com https://checkout.stripe.com 'sha256-BNulBYV1JXGvq9NQg7814ZyyVZCqfRI1aq5d+PSIdgI=' 'sha256-07a14Cy/YhMKyExVdep6IcUJoQoM7a+1G5wM4CDoleM=' 'sha256-agVSHA/eAewTYmLxzAIytt5bR5BkvZAzCaHuhH9ScyM=' 'sha256-ieoeWczDHkReVBsRBqaal5AFMlBtNjMzgwKvLqi/tSU=' 'sha256-Z2/iFzh9VMlVkEOar1f/oSHWwQk3ve1qk/C2WdsC4Xk='; script-src-elem 'self' 'unsafe-inline' 'unsafe-eval' https://*.stripe.com https://js.stripe.com https://*.js.stripe.com https://checkout.stripe.com 'sha256-BNulBYV1JXGvq9NQg7814ZyyVZCqfRI1aq5d+PSIdgI=' 'sha256-07a14Cy/YhMKyExVdep6IcUJoQoM7a+1G5wM4CDoleM=' 'sha256-agVSHA/eAewTYmLxzAIytt5bR5BkvZAzCaHuhH9ScyM=' 'sha256-ieoeWczDHkReVBsRBqaal5AFMlBtNjMzgwKvLqi/tSU=' 'sha256-Z2/iFzh9VMlVkEOar1f/oSHWwQk3ve1qk/C2WdsC4Xk='; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: https://* https://*.stripe.com; frame-src 'self' https://*.stripe.com https://checkout.stripe.com https://hooks.stripe.com; worker-src 'self' blob: https://m.stripe.network;">`
      );
    }
  };
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // Carregar variáveis de ambiente com base no modo
  const env = loadEnv(mode, process.cwd(), '');

  return {
    plugins: [
      react(),
      cspPlugin(),
      // Plugin para garantir MIME types corretos
      {
        name: 'vite-plugin-correct-mime-types',
        configureServer(server) {
          server.middlewares.use((req, res, next) => {
            // Forçar o tipo MIME correto para arquivos JavaScript
            if (req.url && (
                req.url.includes('node_modules/.vite/deps/') || 
                req.url.endsWith('.js') || 
                req.url.endsWith('.ts') || 
                req.url.endsWith('.tsx')
              )) {
              res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
            }
            next();
          });
        }
      }
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
      dedupe: ['react', 'react-dom']
    },
    server: {
      host: "::",
      port: 4003,
      allowedHosts: [
        "agendalivre.ab7digital.com.br",
        "m.agendalivre.ab7digital.com.br",
        "voceagenda.app",
        "www.voceagenda.app"
      ]
    },
    preview: {
      port: 4003, // Port configured for proxy
      host: "::",
      allowedHosts: [
        "agendalivre.ab7digital.com.br",
        "m.agendalivre.ab7digital.com.br",
        "voceagenda.app",
        "www.voceagenda.app"
      ]
    },
    build: {
      // Configurações otimizadas para iOS Safari
      minify: 'terser',
      target: ['es2015', 'safari11'],
      terserOptions: {
        safari10: true,
        compress: {
          drop_console: false,
          drop_debugger: true
        },
        format: {
          safari10: true
        }
      },
      rollupOptions: {
        output: {
          // Cache busting com hash nos nomes dos arquivos
          entryFileNames: 'assets/[name]-[hash].js',
          chunkFileNames: 'assets/[name]-[hash].js',
          assetFileNames: 'assets/[name]-[hash].[ext]',
          manualChunks: {
            vendor: ['react', 'react-dom'],
            router: ['react-router-dom'],
            ui: ['@radix-ui/react-dialog', '@radix-ui/react-dropdown-menu', '@radix-ui/react-toast'],
            stripe: ['@stripe/stripe-js', '@stripe/react-stripe-js'],
            supabase: ['@supabase/supabase-js'],
            query: ['@tanstack/react-query']
          }
        },
        // Resolver problema com o módulo crypto
        external: ['crypto']
      },
      chunkSizeWarningLimit: 1000,
      // Configurações adicionais para resolver problemas de carregamento
      sourcemap: false,
      assetsInlineLimit: 4096
    }
  };
});
