import React, { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { AppSidebarNew } from './AppSidebarNew';
import { AppHeaderNew } from './AppHeaderNew';
import { GlobalPaymentAlert } from './GlobalPaymentAlert';
import { LucideIcon } from 'lucide-react';
import { useIsMobile } from '@/hooks/use-mobile';

interface AppLayoutNewProps {
  children?: React.ReactNode;
  items: {
    icon: LucideIcon;
    label: string;
    path: string;
    section?: string;
    requiredPlan?: string;
  }[];
}

export function AppLayoutNew({ children, items }: AppLayoutNewProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const isMobile = useIsMobile();

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  // Fechar menu automaticamente quando mudar para desktop
  useEffect(() => {
    if (!isMobile && isMenuOpen) {
      setIsMenuOpen(false);
    }
  }, [isMobile, isMenuOpen]);

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      <AppSidebarNew items={items} isMenuOpen={isMenuOpen} toggleMenu={toggleMenu} />
      
      <div className="flex-1 flex flex-col min-w-0">
        <AppHeaderNew toggleMenu={toggleMenu} />
        
        <main className="flex-1 overflow-y-auto p-3 sm:p-4 md:p-4 lg:p-6">
          <div className="max-w-full min-h-full">
            {/* Alerta global de pagamento */}
            <GlobalPaymentAlert />
            
            <div className="w-full max-w-none overflow-x-auto">
              <div className="min-w-0">
                {children || <Outlet />}
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

export default AppLayoutNew;
