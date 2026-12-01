// vite.config.ts
import { defineConfig } from "file:///www/wwwroot/agenda_livre/node_modules/vite/dist/node/index.js";
import react from "file:///www/wwwroot/agenda_livre/node_modules/@vitejs/plugin-react-swc/index.mjs";
import path from "path";
var __vite_injected_original_dirname = "/www/wwwroot/agenda_livre";
function cspPlugin() {
  return {
    name: "vite-plugin-csp",
    transformIndexHtml(html) {
      return html.replace(
        "<head>",
        `<head>
    <meta http-equiv="Content-Security-Policy" content="default-src 'self'; connect-src 'self' https://api.supabase.co https://*.ab7digital.com.br https://*.supabase.co https://*.stripe.com https://checkout.stripe.com https://js.stripe.com https://hooks.stripe.com; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://*.stripe.com https://js.stripe.com https://*.js.stripe.com https://checkout.stripe.com 'sha256-BNulBYV1JXGvq9NQg7814ZyyVZCqfRI1aq5d+PSIdgI=' 'sha256-07a14Cy/YhMKyExVdep6IcUJoQoM7a+1G5wM4CDoleM=' 'sha256-agVSHA/eAewTYmLxzAIytt5bR5BkvZAzCaHuhH9ScyM=' 'sha256-ieoeWczDHkReVBsRBqaal5AFMlBtNjMzgwKvLqi/tSU='; script-src-elem 'self' 'unsafe-inline' 'unsafe-eval' https://*.stripe.com https://js.stripe.com https://*.js.stripe.com https://checkout.stripe.com 'sha256-BNulBYV1JXGvq9NQg7814ZyyVZCqfRI1aq5d+PSIdgI=' 'sha256-07a14Cy/YhMKyExVdep6IcUJoQoM7a+1G5wM4CDoleM=' 'sha256-agVSHA/eAewTYmLxzAIytt5bR5BkvZAzCaHuhH9ScyM=' 'sha256-ieoeWczDHkReVBsRBqaal5AFMlBtNjMzgwKvLqi/tSU='; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: https://* https://*.stripe.com; frame-src 'self' https://*.stripe.com https://checkout.stripe.com https://hooks.stripe.com; worker-src 'self' blob: https://m.stripe.network;">`
      );
    }
  };
}
var vite_config_default = defineConfig({
  plugins: [react(), cspPlugin()],
  resolve: {
    alias: {
      "@": path.resolve(__vite_injected_original_dirname, "./src")
    }
  },
  server: {
    port: 7007,
    host: true,
    strictPort: true,
    cors: true,
    proxy: {},
    hmr: {
      host: "localhost",
      port: 7007
    },
    watch: {
      usePolling: true
    },
    fs: {
      strict: false
    },
    headers: {
      "Access-Control-Allow-Origin": "*"
    },
    origin: "https://agendalivre.ab7digital.com.br",
    allowedHosts: ["agendalivre.ab7digital.com.br", "localhost", "127.0.0.1"]
  },
  preview: {
    port: 7007,
    host: true,
    strictPort: true,
    cors: true,
    headers: {
      "Access-Control-Allow-Origin": "*"
    },
    origin: "https://agendalivre.ab7digital.com.br"
  },
  build: {
    // Configurações otimizadas para iOS Safari
    minify: "terser",
    target: ["es2015", "safari11"],
    terserOptions: {
      safari10: true,
      compress: {
        drop_console: false,
        drop_debugger: true,
        pure_funcs: ["console.log"]
      },
      format: {
        safari10: true
      }
    },
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ["react", "react-dom"],
          router: ["react-router-dom"],
          ui: ["@radix-ui/react-dialog", "@radix-ui/react-toast"]
        }
      },
      // Resolver problema com o módulo crypto
      external: ["crypto"]
    },
    chunkSizeWarningLimit: 1e3
  }
});
export {
  vite_config_default as default
};
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsidml0ZS5jb25maWcudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbImNvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9kaXJuYW1lID0gXCIvd3d3L3d3d3Jvb3QvYWdlbmRhX2xpdnJlXCI7Y29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2ZpbGVuYW1lID0gXCIvd3d3L3d3d3Jvb3QvYWdlbmRhX2xpdnJlL3ZpdGUuY29uZmlnLnRzXCI7Y29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2ltcG9ydF9tZXRhX3VybCA9IFwiZmlsZTovLy93d3cvd3d3cm9vdC9hZ2VuZGFfbGl2cmUvdml0ZS5jb25maWcudHNcIjtpbXBvcnQgeyBkZWZpbmVDb25maWcsIGxvYWRFbnYgfSBmcm9tIFwidml0ZVwiO1xuaW1wb3J0IHJlYWN0IGZyb20gXCJAdml0ZWpzL3BsdWdpbi1yZWFjdC1zd2NcIjtcbmltcG9ydCBwYXRoIGZyb20gXCJwYXRoXCI7XG5pbXBvcnQgeyBQbHVnaW4gfSBmcm9tICd2aXRlJztcbi8vIGltcG9ydCB7IGNvbXBvbmVudFRhZ2dlciB9IGZyb20gXCJsb3ZhYmxlLXRhZ2dlclwiOyAvLyBDb21tZW50ZWQgb3V0IGFzIGl0J3Mgbm90IHVzZWRcblxuLy8gUGx1Z2luIHBhcmEgYWRpY2lvbmFyIGNhYmVcdTAwRTdhbGhvcyBDU1BcbmZ1bmN0aW9uIGNzcFBsdWdpbigpOiBQbHVnaW4ge1xuICByZXR1cm4ge1xuICAgIG5hbWU6ICd2aXRlLXBsdWdpbi1jc3AnLFxuICAgIHRyYW5zZm9ybUluZGV4SHRtbChodG1sKSB7XG4gICAgICByZXR1cm4gaHRtbC5yZXBsYWNlKFxuICAgICAgICAnPGhlYWQ+JyxcbiAgICAgICAgYDxoZWFkPlxuICAgIDxtZXRhIGh0dHAtZXF1aXY9XCJDb250ZW50LVNlY3VyaXR5LVBvbGljeVwiIGNvbnRlbnQ9XCJkZWZhdWx0LXNyYyAnc2VsZic7IGNvbm5lY3Qtc3JjICdzZWxmJyBodHRwczovL2FwaS5zdXBhYmFzZS5jbyBodHRwczovLyouYWI3ZGlnaXRhbC5jb20uYnIgaHR0cHM6Ly8qLnN1cGFiYXNlLmNvIGh0dHBzOi8vKi5zdHJpcGUuY29tIGh0dHBzOi8vY2hlY2tvdXQuc3RyaXBlLmNvbSBodHRwczovL2pzLnN0cmlwZS5jb20gaHR0cHM6Ly9ob29rcy5zdHJpcGUuY29tOyBzY3JpcHQtc3JjICdzZWxmJyAndW5zYWZlLWlubGluZScgJ3Vuc2FmZS1ldmFsJyBodHRwczovLyouc3RyaXBlLmNvbSBodHRwczovL2pzLnN0cmlwZS5jb20gaHR0cHM6Ly8qLmpzLnN0cmlwZS5jb20gaHR0cHM6Ly9jaGVja291dC5zdHJpcGUuY29tICdzaGEyNTYtQk51bEJZVjFKWEd2cTlOUWc3ODE0Wnl5VlpDcWZSSTFhcTVkK1BTSWRnST0nICdzaGEyNTYtMDdhMTRDeS9ZaE1LeUV4VmRlcDZJY1VKb1FvTTdhKzFHNXdNNENEb2xlTT0nICdzaGEyNTYtYWdWU0hBL2VBZXdUWW1MeHpBSXl0dDViUjVCa3ZaQXpDYUh1aEg5U2N5TT0nICdzaGEyNTYtaWVvZVdjekRIa1JlVkJzUkJxYWFsNUFGTWxCdE5qTXpnd0t2THFpL3RTVT0nOyBzY3JpcHQtc3JjLWVsZW0gJ3NlbGYnICd1bnNhZmUtaW5saW5lJyAndW5zYWZlLWV2YWwnIGh0dHBzOi8vKi5zdHJpcGUuY29tIGh0dHBzOi8vanMuc3RyaXBlLmNvbSBodHRwczovLyouanMuc3RyaXBlLmNvbSBodHRwczovL2NoZWNrb3V0LnN0cmlwZS5jb20gJ3NoYTI1Ni1CTnVsQllWMUpYR3ZxOU5RZzc4MTRaeXlWWkNxZlJJMWFxNWQrUFNJZGdJPScgJ3NoYTI1Ni0wN2ExNEN5L1loTUt5RXhWZGVwNkljVUpvUW9NN2ErMUc1d000Q0RvbGVNPScgJ3NoYTI1Ni1hZ1ZTSEEvZUFld1RZbUx4ekFJeXR0NWJSNUJrdlpBekNhSHVoSDlTY3lNPScgJ3NoYTI1Ni1pZW9lV2N6REhrUmVWQnNSQnFhYWw1QUZNbEJ0TmpNemd3S3ZMcWkvdFNVPSc7IHN0eWxlLXNyYyAnc2VsZicgJ3Vuc2FmZS1pbmxpbmUnIGh0dHBzOi8vZm9udHMuZ29vZ2xlYXBpcy5jb207IGZvbnQtc3JjICdzZWxmJyBkYXRhOiBodHRwczovL2ZvbnRzLmdzdGF0aWMuY29tOyBpbWctc3JjICdzZWxmJyBkYXRhOiBodHRwczovLyogaHR0cHM6Ly8qLnN0cmlwZS5jb207IGZyYW1lLXNyYyAnc2VsZicgaHR0cHM6Ly8qLnN0cmlwZS5jb20gaHR0cHM6Ly9jaGVja291dC5zdHJpcGUuY29tIGh0dHBzOi8vaG9va3Muc3RyaXBlLmNvbTsgd29ya2VyLXNyYyAnc2VsZicgYmxvYjogaHR0cHM6Ly9tLnN0cmlwZS5uZXR3b3JrO1wiPmBcbiAgICAgICk7XG4gICAgfVxuICB9O1xufVxuXG4vLyBodHRwczovL3ZpdGVqcy5kZXYvY29uZmlnL1xuZXhwb3J0IGRlZmF1bHQgZGVmaW5lQ29uZmlnKHtcbiAgcGx1Z2luczogW3JlYWN0KCksIGNzcFBsdWdpbigpXSxcbiAgcmVzb2x2ZToge1xuICAgIGFsaWFzOiB7XG4gICAgICAnQCc6IHBhdGgucmVzb2x2ZShfX2Rpcm5hbWUsICcuL3NyYycpLFxuICAgIH0sXG4gIH0sXG4gIHNlcnZlcjoge1xuICAgIHBvcnQ6IDcwMDcsXG4gICAgaG9zdDogdHJ1ZSxcbiAgICBzdHJpY3RQb3J0OiB0cnVlLFxuICAgIGNvcnM6IHRydWUsXG4gICAgcHJveHk6IHt9LFxuICAgIGhtcjoge1xuICAgICAgaG9zdDogJ2xvY2FsaG9zdCcsXG4gICAgICBwb3J0OiA3MDA3XG4gICAgfSxcbiAgICB3YXRjaDoge1xuICAgICAgdXNlUG9sbGluZzogdHJ1ZVxuICAgIH0sXG4gICAgZnM6IHtcbiAgICAgIHN0cmljdDogZmFsc2VcbiAgICB9LFxuICAgIGhlYWRlcnM6IHtcbiAgICAgICdBY2Nlc3MtQ29udHJvbC1BbGxvdy1PcmlnaW4nOiAnKidcbiAgICB9LFxuICAgIG9yaWdpbjogJ2h0dHBzOi8vYWdlbmRhbGl2cmUuYWI3ZGlnaXRhbC5jb20uYnInLFxuICAgIGFsbG93ZWRIb3N0czogWydhZ2VuZGFsaXZyZS5hYjdkaWdpdGFsLmNvbS5icicsICdsb2NhbGhvc3QnLCAnMTI3LjAuMC4xJ11cbiAgfSxcbiAgcHJldmlldzoge1xuICAgIHBvcnQ6IDcwMDcsXG4gICAgaG9zdDogdHJ1ZSxcbiAgICBzdHJpY3RQb3J0OiB0cnVlLFxuICAgIGNvcnM6IHRydWUsXG4gICAgaGVhZGVyczoge1xuICAgICAgJ0FjY2Vzcy1Db250cm9sLUFsbG93LU9yaWdpbic6ICcqJ1xuICAgIH0sXG4gICAgb3JpZ2luOiAnaHR0cHM6Ly9hZ2VuZGFsaXZyZS5hYjdkaWdpdGFsLmNvbS5icidcbiAgfSxcbiAgYnVpbGQ6IHtcbiAgICAvLyBDb25maWd1cmFcdTAwRTdcdTAwRjVlcyBvdGltaXphZGFzIHBhcmEgaU9TIFNhZmFyaVxuICAgIG1pbmlmeTogJ3RlcnNlcicsXG4gICAgdGFyZ2V0OiBbJ2VzMjAxNScsICdzYWZhcmkxMSddLFxuICAgIHRlcnNlck9wdGlvbnM6IHtcbiAgICAgIHNhZmFyaTEwOiB0cnVlLFxuICAgICAgY29tcHJlc3M6IHtcbiAgICAgICAgZHJvcF9jb25zb2xlOiBmYWxzZSxcbiAgICAgICAgZHJvcF9kZWJ1Z2dlcjogdHJ1ZSxcbiAgICAgICAgcHVyZV9mdW5jczogWydjb25zb2xlLmxvZyddXG4gICAgICB9LFxuICAgICAgZm9ybWF0OiB7XG4gICAgICAgIHNhZmFyaTEwOiB0cnVlXG4gICAgICB9XG4gICAgfSxcbiAgICByb2xsdXBPcHRpb25zOiB7XG4gICAgICBvdXRwdXQ6IHtcbiAgICAgICAgbWFudWFsQ2h1bmtzOiB7XG4gICAgICAgICAgdmVuZG9yOiBbJ3JlYWN0JywgJ3JlYWN0LWRvbSddLFxuICAgICAgICAgIHJvdXRlcjogWydyZWFjdC1yb3V0ZXItZG9tJ10sXG4gICAgICAgICAgdWk6IFsnQHJhZGl4LXVpL3JlYWN0LWRpYWxvZycsICdAcmFkaXgtdWkvcmVhY3QtdG9hc3QnXVxuICAgICAgICB9XG4gICAgICB9LFxuICAgICAgLy8gUmVzb2x2ZXIgcHJvYmxlbWEgY29tIG8gbVx1MDBGM2R1bG8gY3J5cHRvXG4gICAgICBleHRlcm5hbDogWydjcnlwdG8nXVxuICAgIH0sXG4gICAgY2h1bmtTaXplV2FybmluZ0xpbWl0OiAxMDAwXG4gIH0sXG59KSJdLAogICJtYXBwaW5ncyI6ICI7QUFBNlAsU0FBUyxvQkFBNkI7QUFDblMsT0FBTyxXQUFXO0FBQ2xCLE9BQU8sVUFBVTtBQUZqQixJQUFNLG1DQUFtQztBQU96QyxTQUFTLFlBQW9CO0FBQzNCLFNBQU87QUFBQSxJQUNMLE1BQU07QUFBQSxJQUNOLG1CQUFtQixNQUFNO0FBQ3ZCLGFBQU8sS0FBSztBQUFBLFFBQ1Y7QUFBQSxRQUNBO0FBQUE7QUFBQSxNQUVGO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFDRjtBQUdBLElBQU8sc0JBQVEsYUFBYTtBQUFBLEVBQzFCLFNBQVMsQ0FBQyxNQUFNLEdBQUcsVUFBVSxDQUFDO0FBQUEsRUFDOUIsU0FBUztBQUFBLElBQ1AsT0FBTztBQUFBLE1BQ0wsS0FBSyxLQUFLLFFBQVEsa0NBQVcsT0FBTztBQUFBLElBQ3RDO0FBQUEsRUFDRjtBQUFBLEVBQ0EsUUFBUTtBQUFBLElBQ04sTUFBTTtBQUFBLElBQ04sTUFBTTtBQUFBLElBQ04sWUFBWTtBQUFBLElBQ1osTUFBTTtBQUFBLElBQ04sT0FBTyxDQUFDO0FBQUEsSUFDUixLQUFLO0FBQUEsTUFDSCxNQUFNO0FBQUEsTUFDTixNQUFNO0FBQUEsSUFDUjtBQUFBLElBQ0EsT0FBTztBQUFBLE1BQ0wsWUFBWTtBQUFBLElBQ2Q7QUFBQSxJQUNBLElBQUk7QUFBQSxNQUNGLFFBQVE7QUFBQSxJQUNWO0FBQUEsSUFDQSxTQUFTO0FBQUEsTUFDUCwrQkFBK0I7QUFBQSxJQUNqQztBQUFBLElBQ0EsUUFBUTtBQUFBLElBQ1IsY0FBYyxDQUFDLGlDQUFpQyxhQUFhLFdBQVc7QUFBQSxFQUMxRTtBQUFBLEVBQ0EsU0FBUztBQUFBLElBQ1AsTUFBTTtBQUFBLElBQ04sTUFBTTtBQUFBLElBQ04sWUFBWTtBQUFBLElBQ1osTUFBTTtBQUFBLElBQ04sU0FBUztBQUFBLE1BQ1AsK0JBQStCO0FBQUEsSUFDakM7QUFBQSxJQUNBLFFBQVE7QUFBQSxFQUNWO0FBQUEsRUFDQSxPQUFPO0FBQUE7QUFBQSxJQUVMLFFBQVE7QUFBQSxJQUNSLFFBQVEsQ0FBQyxVQUFVLFVBQVU7QUFBQSxJQUM3QixlQUFlO0FBQUEsTUFDYixVQUFVO0FBQUEsTUFDVixVQUFVO0FBQUEsUUFDUixjQUFjO0FBQUEsUUFDZCxlQUFlO0FBQUEsUUFDZixZQUFZLENBQUMsYUFBYTtBQUFBLE1BQzVCO0FBQUEsTUFDQSxRQUFRO0FBQUEsUUFDTixVQUFVO0FBQUEsTUFDWjtBQUFBLElBQ0Y7QUFBQSxJQUNBLGVBQWU7QUFBQSxNQUNiLFFBQVE7QUFBQSxRQUNOLGNBQWM7QUFBQSxVQUNaLFFBQVEsQ0FBQyxTQUFTLFdBQVc7QUFBQSxVQUM3QixRQUFRLENBQUMsa0JBQWtCO0FBQUEsVUFDM0IsSUFBSSxDQUFDLDBCQUEwQix1QkFBdUI7QUFBQSxRQUN4RDtBQUFBLE1BQ0Y7QUFBQTtBQUFBLE1BRUEsVUFBVSxDQUFDLFFBQVE7QUFBQSxJQUNyQjtBQUFBLElBQ0EsdUJBQXVCO0FBQUEsRUFDekI7QUFDRixDQUFDOyIsCiAgIm5hbWVzIjogW10KfQo=
