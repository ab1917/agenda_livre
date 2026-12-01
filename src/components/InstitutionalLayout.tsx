import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, Menu, X } from 'lucide-react';
import SharedFooter from '@/components/SharedFooter';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';

interface InstitutionalLayoutProps {
  children: React.ReactNode;
  title: string;
  subtitle?: string;
  heroIcon?: React.ReactNode;
}

const InstitutionalLayout: React.FC<InstitutionalLayoutProps> = ({ 
  children, 
  title, 
  subtitle,
  heroIcon
}) => {
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  const MobileMenu = () => (
    <div className="flex flex-col space-y-4 p-4">
      <button onClick={() => { navigate('/'); setMobileMenuOpen(false); }} className="text-gray-600 hover:text-gray-900 transition-colors text-lg py-2 text-left">Home</button>
      <button onClick={() => { navigate('/#features'); setMobileMenuOpen(false); }} className="text-gray-600 hover:text-gray-900 transition-colors text-lg py-2 text-left">Funcionalidades</button>
      <button onClick={() => { navigate('/plans'); setMobileMenuOpen(false); }} className="text-gray-600 hover:text-gray-900 transition-colors text-lg py-2 text-left">Preços</button>
      <div className="border-t pt-4 space-y-3">
        <Button 
          variant="outline"
          className="w-full"
          onClick={() => {
            navigate('/login');
            setMobileMenuOpen(false);
          }}
        >
          Entrar
        </Button>
        <Button 
          className="w-full bg-green-600 hover:bg-green-700"
          onClick={() => {
            navigate('/login', { state: { isSignUp: true } });
            setMobileMenuOpen(false);
          }}
        >
          Começar grátis hoje
        </Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-gray-100 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div 
              onClick={() => navigate('/')} 
              className="flex items-center space-x-3 cursor-pointer"
            >
              <div className="w-8 h-8 lg:w-10 lg:h-10 bg-gradient-to-r from-green-500 to-blue-500 rounded-xl flex items-center justify-center">
                <Calendar className="w-5 h-5 lg:w-6 lg:h-6 text-white" />
              </div>
              <span className="text-xl lg:text-2xl font-bold bg-gradient-to-r from-green-600 to-blue-600 bg-clip-text text-transparent">
                Você Agenda
              </span>
            </div>
            
            {/* Desktop Menu */}
            <div className="hidden md:flex items-center space-x-8">
              <button onClick={() => navigate('/')} className="text-gray-600 hover:text-gray-900 transition-colors">Home</button>
              <button onClick={() => navigate('/#features')} className="text-gray-600 hover:text-gray-900 transition-colors">Funcionalidades</button>
              <button onClick={() => navigate('/plans')} className="text-gray-600 hover:text-gray-900 transition-colors">Preços</button>
              <Button 
                variant="outline"
                onClick={() => navigate('/login')}
              >
                Entrar
              </Button>
              <Button 
                className="bg-green-600 hover:bg-green-700"
                onClick={() => navigate('/login', { state: { isSignUp: true } })}
              >
                Começar grátis hoje
              </Button>
            </div>

            {/* Mobile Menu */}
            <div className="md:hidden">
              <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
                <SheetTrigger asChild>
                  <Button variant="ghost" size="sm">
                    <Menu className="w-6 h-6" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="right" className="w-[300px]">
                  <div className="flex items-center space-x-3 mb-8">
                    <div className="w-8 h-8 bg-gradient-to-r from-green-500 to-blue-500 rounded-xl flex items-center justify-center">
                      <Calendar className="w-5 h-5 text-white" />
                    </div>
                    <span className="text-xl font-bold bg-gradient-to-r from-green-600 to-blue-600 bg-clip-text text-transparent">
                      Você Agenda
                    </span>
                  </div>
                  <MobileMenu />
                </SheetContent>
              </Sheet>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-12 lg:py-20 bg-gradient-to-br from-gray-50 via-white to-blue-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          {heroIcon && (
            <div className="flex justify-center mb-6">
              <div className="p-4 bg-white rounded-2xl shadow-lg">
                {heroIcon}
              </div>
            </div>
          )}
          <h1 className="text-4xl lg:text-5xl font-bold text-gray-900 mb-6">
            {title}
          </h1>
          {subtitle && (
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              {subtitle}
            </p>
          )}
        </div>
      </section>

      {/* Main Content */}
      <main className="flex-grow py-12 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {children}
        </div>
      </main>

      <SharedFooter />
    </div>
  );
};

export default InstitutionalLayout;