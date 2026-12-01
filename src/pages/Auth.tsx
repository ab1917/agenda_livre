
import React, { useState, useEffect, useRef } from 'react';
import { AuthForm } from '@/components/auth/AuthForm';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, ArrowRight, AlertCircle, Shield, Lock, CheckCircle, Building2 } from 'lucide-react';
import TypewriterEffect from '@/components/TypewriterEffect';
import { useAuth } from '@/contexts/AuthContext';
import { Navigate, Link } from 'react-router-dom';
import { useIsMobile } from '@/hooks/use-mobile';
import { motion, AnimatePresence } from 'framer-motion';

type RoutePoint = {
  x: number;
  y: number;
  delay: number;
};

const DotMap = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });

  // Set up routes that will animate across the map
  const routes: { start: RoutePoint; end: RoutePoint; color: string }[] = [
    {
      start: { x: 100, y: 150, delay: 0 },
      end: { x: 200, y: 80, delay: 2 },
      color: "#10b981", // green-500
    },
    {
      start: { x: 200, y: 80, delay: 2 },
      end: { x: 260, y: 120, delay: 4 },
      color: "#10b981",
    },
    {
      start: { x: 50, y: 50, delay: 1 },
      end: { x: 150, y: 180, delay: 3 },
      color: "#10b981",
    },
    {
      start: { x: 280, y: 60, delay: 0.5 },
      end: { x: 180, y: 180, delay: 2.5 },
      color: "#10b981",
    },
  ];

  // Create dots for the world map
  const generateDots = (width: number, height: number) => {
    const dots = [];
    const gap = 12;
    const dotRadius = 1;

    for (let x = 0; x < width; x += gap) {
      for (let y = 0; y < height; y += gap) {
        const isInMapShape =
          // North America
          ((x < width * 0.25 && x > width * 0.05) && (y < height * 0.4 && y > height * 0.1)) ||
          // South America
          ((x < width * 0.25 && x > width * 0.15) && (y < height * 0.8 && y > height * 0.4)) ||
          // Europe
          ((x < width * 0.45 && x > width * 0.3) && (y < height * 0.35 && y > height * 0.15)) ||
          // Africa
          ((x < width * 0.5 && x > width * 0.35) && (y < height * 0.65 && y > height * 0.35)) ||
          // Asia
          ((x < width * 0.7 && x > width * 0.45) && (y < height * 0.5 && y > height * 0.1)) ||
          // Australia
          ((x < width * 0.8 && x > width * 0.65) && (y < height * 0.8 && y > height * 0.6));

        if (isInMapShape && Math.random() > 0.3) {
          dots.push({
            x,
            y,
            radius: dotRadius,
            opacity: Math.random() * 0.3 + 0.1,
          });
        }
      }
    }
    return dots;
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resizeObserver = new ResizeObserver(entries => {
      const { width, height } = entries[0].contentRect;
      setDimensions({ width, height });
      canvas.width = width;
      canvas.height = height;
    });

    resizeObserver.observe(canvas.parentElement as Element);
    return () => resizeObserver.disconnect();
  }, []);

  useEffect(() => {
    if (!dimensions.width || !dimensions.height) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dots = generateDots(dimensions.width, dimensions.height);
    let animationFrameId: number;
    let startTime = Date.now();

    function drawDots() {
      if (!ctx) return;
      ctx.clearRect(0, 0, dimensions.width, dimensions.height);

      dots.forEach(dot => {
        ctx.beginPath();
        ctx.arc(dot.x, dot.y, dot.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(16, 185, 129, ${dot.opacity})`;
        ctx.fill();
      });
    }

    function drawRoutes() {
      if (!ctx) return;
      const currentTime = (Date.now() - startTime) / 1000;

      routes.forEach(route => {
        const elapsed = currentTime - route.start.delay;
        if (elapsed <= 0) return;

        const duration = 3;
        const progress = Math.min(elapsed / duration, 1);
        const x = route.start.x + (route.end.x - route.start.x) * progress;
        const y = route.start.y + (route.end.y - route.start.y) * progress;

        ctx.beginPath();
        ctx.moveTo(route.start.x, route.start.y);
        ctx.lineTo(x, y);
        ctx.strokeStyle = route.color;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(route.start.x, route.start.y, 3, 0, Math.PI * 2);
        ctx.fillStyle = route.color;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fillStyle = "#10b981";
        ctx.fill();

        ctx.beginPath();
        ctx.arc(x, y, 6, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(16, 185, 129, 0.4)";
        ctx.fill();

        if (progress === 1) {
          ctx.beginPath();
          ctx.arc(route.end.x, route.end.y, 3, 0, Math.PI * 2);
          ctx.fillStyle = route.color;
          ctx.fill();
        }
      });
    }

    function animate() {
      drawDots();
      drawRoutes();

      const currentTime = (Date.now() - startTime) / 1000;
      if (currentTime > 15) {
        startTime = Date.now();
      }

      animationFrameId = requestAnimationFrame(animate);
    }

    animate();
    return () => cancelAnimationFrame(animationFrameId);
  }, [dimensions]);

  return (
    <div className="relative w-full h-full overflow-hidden">
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
    </div>
  );
};

const Auth = () => {
  const { user, isLoading } = useAuth();
  const [isSignUp, setIsSignUp] = useState(false);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [needConfirmation, setNeedConfirmation] = useState(false);
  const [isPasswordReset, setIsPasswordReset] = useState(false);
  const [error, setError] = useState('');
  const isMobile = useIsMobile();
  
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const hashParams = new URLSearchParams(window.location.hash.substring(1));
    
    setNeedConfirmation(urlParams.get('needConfirmation') === 'true');
    
    const error = hashParams.get('error');
    const errorCode = hashParams.get('error_code');
    
    if (error === 'access_denied' && errorCode === 'otp_expired') {
      setError('Link de recuperação expirado. Solicite um novo link de recuperação.');
      setIsForgotPassword(true);
      setIsPasswordReset(false);
      setIsSignUp(false);
      return;
    }
    
    const resetParam = urlParams.get('reset') || hashParams.get('reset');
    const accessToken = urlParams.get('access_token') || hashParams.get('access_token');
    const tokenType = urlParams.get('type') || hashParams.get('type');
    
    if (resetParam === 'true' || (accessToken && tokenType === 'recovery')) {
      setIsPasswordReset(true);
      setIsForgotPassword(false);
      setIsSignUp(false);
    }
  }, []);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0F172A]">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-500 mx-auto"></div>
          <img src="/Logo_VoceAgenda.svg" alt="Você Agenda" className="h-10 w-auto mx-auto" loading="eager" />
          <p className="text-slate-400">carregando...</p>
        </div>
      </div>
    );
  }

  if (user) {
    return <Navigate to="/app" replace />;
  }

  const typewriterTexts = [
    "confirmam no automático",
    "vendem 24 horas por dia",
    "trazem mais clientes",
    "fazem seu negócio crescer",
  ];

  return (
    <div className="min-h-screen w-full flex flex-col bg-[#0F172A]">
      {/* Exibição do erro */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="absolute top-4 left-4 right-4 z-50 lg:left-8 lg:right-8"
          >
            <div className="p-3 lg:p-4 bg-red-500/10 border border-red-500/20 rounded-lg shadow-lg backdrop-blur-sm">
              <div className="flex items-center">
                <AlertCircle className="h-4 w-4 text-red-400 mr-2 flex-shrink-0" />
                <p className="text-red-400 text-sm">{error}</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex-1 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-6xl overflow-hidden rounded-2xl flex bg-slate-900/50 backdrop-blur-sm shadow-xl border border-slate-800"
        >
          {/* Left side - Map */}
          <div className="hidden md:block w-1/2 min-h-[700px] relative overflow-hidden border-r border-slate-800">
            <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
              {/* DotMap como fundo - centralizado */}
              <div className="absolute inset-0 flex items-center justify-center opacity-40">
                <div className="w-full max-w-2xl h-full max-h-[500px]">
                  <DotMap />
                </div>
              </div>
              
              {/* Content overlay - acima do DotMap */}
              <div className="absolute inset-0 flex flex-col items-center justify-center p-8 z-10">
                {/* Logo */}
                <motion.div 
                  initial={{ opacity: 0, y: -20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.6, duration: 0.5 }}
                  className="mb-8"
                >
                  <img src="/Logo_VoceAgenda.svg" alt="Você Agenda" className="h-16 w-auto" loading="eager" />
                </motion.div>

                {/* Frase com typewriter */}
                <motion.div
                  initial={{ opacity: 0, y: -20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.7, duration: 0.5 }}
                  className="text-center text-slate-300 max-w-md mb-3"
                >
                  <span className="text-lg">Agendamentos que</span>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: -20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.8, duration: 0.5 }}
                  className="text-center max-w-md min-h-[3rem] flex items-center justify-center mb-12"
                >
                  <span className="bg-gradient-to-r from-green-400 to-blue-400 bg-clip-text text-transparent font-semibold text-2xl">
                    <TypewriterEffect 
                      texts={typewriterTexts}
                      speed={120}
                      deleteSpeed={80}
                      pauseTime={2500}
                    />
                  </span>
                </motion.div>

                {/* Depoimento e Estatísticas */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 1, duration: 0.5 }}
                  className="w-full max-w-md space-y-6"
                >
                  {/* Depoimento Rápido */}
                  <div className="p-5 bg-slate-800/60 rounded-xl border border-slate-700/50 shadow-lg backdrop-blur-sm">
                    <div className="flex items-start gap-3">
                      <CheckCircle className="h-6 w-6 text-green-400 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm text-slate-200 italic leading-relaxed">
                          "Reduzi faltas em 70% no primeiro mês. Meus clientes amam agendar pelo celular!"
                        </p>
                        <p className="text-sm text-slate-400 mt-3 font-medium">
                          — Maria Silva, Cabeleireira
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Estatísticas de Confiança */}
                  <div className="grid grid-cols-3 gap-3 text-center">
                    <div className="p-4 bg-slate-800/40 rounded-lg border border-slate-700/30 backdrop-blur-sm">
                      <div className="text-2xl font-bold text-green-400 mb-1">500+</div>
                      <div className="text-xs text-slate-400 font-medium">Profissionais</div>
                    </div>
                    <div className="p-4 bg-slate-800/40 rounded-lg border border-slate-700/30 backdrop-blur-sm">
                      <div className="text-2xl font-bold text-green-400 mb-1">70%</div>
                      <div className="text-xs text-slate-400 font-medium">Menos Faltas</div>
                    </div>
                    <div className="p-4 bg-slate-800/40 rounded-lg border border-slate-700/30 backdrop-blur-sm">
                      <div className="text-2xl font-bold text-green-400 mb-1">24/7</div>
                      <div className="text-xs text-slate-400 font-medium">Disponível</div>
                    </div>
                  </div>
                </motion.div>
              </div>
            </div>
          </div>

          {/* Right side - Sign In Form */}
          <div className="w-full md:w-1/2 p-8 md:p-12 flex flex-col justify-center bg-slate-900/80 backdrop-blur-sm min-h-[700px]">
            {/* Logo mobile */}
            <div className="md:hidden mb-8 text-center">
              <img src="/Logo_VoceAgenda.svg" alt="Você Agenda" className="h-14 w-auto mx-auto mb-4" loading="eager" />
              <h2 className="text-2xl font-bold text-white">Você Agenda</h2>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="flex-1 flex flex-col justify-center"
            >
              <h1 className="text-3xl md:text-4xl font-bold mb-2 text-white">
                {needConfirmation ? 'Confirme seu email' :
                 isForgotPassword ? 'Recuperar senha' :
                 isPasswordReset ? 'Redefinir senha' :
                 isSignUp ? 'Criar conta' : 'Bem-vindo de volta'}
              </h1>
              <p className="text-slate-400 mb-10 text-lg">
                {needConfirmation ? 'Enviamos um link de confirmação para seu email' :
                 isForgotPassword ? 'Digite seu email para recuperar a senha' :
                 isPasswordReset ? 'Digite sua nova senha' :
                 isSignUp ? 'Crie sua conta gratuita' : 'Entre na sua conta'}
              </p>

              {!needConfirmation && (
                <AuthForm 
                  isSignUp={isSignUp}
                  isForgotPassword={isForgotPassword}
                  isPasswordReset={isPasswordReset}
                />
              )}
              
              {!needConfirmation && !isForgotPassword && !isPasswordReset && (
                <div className="space-y-6 mt-8">
                  <div className="text-center">
                    <span className="text-base text-slate-400">
                      {isSignUp ? 'Já tem uma conta?' : 'Não tem uma conta?'}
                    </span>
                    <Button
                      variant="link" 
                      onClick={() => setIsSignUp(!isSignUp)}
                      className="p-0 h-auto ml-2 text-base font-semibold text-green-400 hover:text-green-300 transition-colors"
                    >
                      {isSignUp ? 'Fazer login' : 'Criar conta gratuita'}
                    </Button>
                  </div>

                  {!isSignUp && (
                    <div className="text-center space-y-3">
                      <Button
                        variant="link" 
                        onClick={() => setIsForgotPassword(true)}
                        className="p-0 h-auto text-base text-slate-400 hover:text-slate-300 transition-colors"
                      >
                        Esqueci minha senha
                      </Button>
                    </div>
                  )}
                </div>
              )}

              {/* Link para voltar */}
              <div className="mt-10 text-center">
                <Link to="/" className="inline-flex items-center text-slate-400 hover:text-white transition-colors text-base font-medium">
                  <ArrowLeft className="mr-2 h-5 w-5" />
                  Voltar para a página inicial
                </Link>
              </div>
            </motion.div>
          </div>
        </motion.div>
      </div>

      {/* Footer */}
      <div className="w-full bg-slate-900/80 border-t border-slate-800 py-4 px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-slate-400">
          {/* Left - Company Info */}
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-green-400" />
            <span>AB7DIGITAL | CNPJ: 65.354.836/0001-30</span>
          </div>

          {/* Center - Security */}
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-green-400" />
            <span>Conexão Segura (HTTPS)</span>
            <Lock className="h-3 w-3 text-green-400" />
          </div>

          {/* Right - Links */}
          <div className="flex items-center gap-3">
            <Link to="/privacy" className="hover:text-green-400 transition-colors">
              Privacidade
            </Link>
            <span>•</span>
            <Link to="/terms" className="hover:text-green-400 transition-colors">
              Termos de Uso
            </Link>
            <span>•</span>
            <Link to="/lgpd" className="hover:text-green-400 transition-colors">
              LGPD
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Auth;
