import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Menu } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';

const SharedHeader: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <header className="bg-[#0F172A]/80 backdrop-blur-md border-b border-slate-800 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <a href="/">
            <img src="/Logo_VoceAgenda.svg" alt="Você Agenda" className="h-8 lg:h-10 w-auto" loading="eager" />
          </a>

          {/* Desktop */}
          <div className="hidden md:flex items-center space-x-8">
            <a href="/#features" className="text-slate-400 hover:text-white transition-colors text-sm">Funcionalidades</a>
            <a href="/#pricing" className="text-slate-400 hover:text-white transition-colors text-sm">Preços</a>
            <a href="/roadmap" className="text-slate-400 hover:text-white transition-colors text-sm">Roadmap</a>
            <Button
              variant="outline"
              className="border-slate-600 text-slate-300 hover:text-white hover:bg-slate-800 bg-transparent"
              onClick={() => navigate('/login')}
            >
              Entrar
            </Button>
            <Button
              className="bg-green-500 hover:bg-green-600 text-white"
              onClick={() => navigate('/login', { state: { isSignUp: true } })}
            >
              Começar grátis
            </Button>
          </div>

          {/* Mobile */}
          <div className="md:hidden">
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="sm" className="text-slate-300 hover:text-white hover:bg-slate-800">
                  <Menu className="w-6 h-6" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-[300px] bg-[#0F172A] border-slate-800 p-0">
                <div className="p-4 border-b border-slate-800">
                  <img src="/Logo_VoceAgenda.svg" alt="Você Agenda" className="h-8 w-auto" loading="eager" />
                </div>
                <div className="flex flex-col space-y-4 p-4 bg-[#0F172A]">
                  <a href="/#features" className="text-slate-300 hover:text-white transition-colors text-lg py-2" onClick={() => setMobileMenuOpen(false)}>Funcionalidades</a>
                  <a href="/#pricing" className="text-slate-300 hover:text-white transition-colors text-lg py-2" onClick={() => setMobileMenuOpen(false)}>Preços</a>
                  <a href="/roadmap" className="text-slate-300 hover:text-white transition-colors text-lg py-2" onClick={() => setMobileMenuOpen(false)}>Roadmap</a>
                  <div className="border-t border-slate-700 pt-4 space-y-3">
                    <Button
                      variant="outline"
                      className="w-full border-slate-600 text-slate-300 hover:text-white hover:bg-slate-800"
                      onClick={() => { navigate('/login'); setMobileMenuOpen(false); }}
                    >
                      Entrar
                    </Button>
                    <Button
                      className="w-full bg-green-500 hover:bg-green-600 text-white"
                      onClick={() => { navigate('/login', { state: { isSignUp: true } }); setMobileMenuOpen(false); }}
                    >
                      Começar grátis hoje
                    </Button>
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </header>
  );
};

export default SharedHeader;
