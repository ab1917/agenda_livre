import React, { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useSubscription } from '@/contexts/SubscriptionContext';
import { Search, Bell, LogOut, Crown } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ShareAppButton } from './ShareAppButton';

interface AppHeaderNewProps {
  toggleMenu: () => void;
}

// Componente do botão de upgrade
const UpgradeButton: React.FC = () => {
  const { subscription } = useSubscription();
  // Mostrar botão de upgrade para planos FREE e START
  const shouldShowUpgrade = !subscription || subscription?.plan_id === 'FREE' || subscription?.plan_id === 'START';
  
  if (!shouldShowUpgrade) return null;
  
  return (
    <Link 
      to="/app/plans" 
      className="hidden sm:flex items-center px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm font-medium text-white bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 rounded-md shadow-sm transition-all duration-200 transform hover:scale-105"
      title="Fazer upgrade do plano"
    >
      <Crown className="h-3 w-3 sm:h-4 sm:w-4 mr-1" />
      <span className="hidden lg:inline">Upgrade</span>
    </Link>
  );
};

// Componente do botão de upgrade para mobile
const MobileUpgradeButton: React.FC = () => {
  const { subscription } = useSubscription();
  // Mostrar botão de upgrade para planos FREE e START
  const shouldShowUpgrade = !subscription || subscription?.plan_id === 'FREE' || subscription?.plan_id === 'START';
  
  if (!shouldShowUpgrade) return null;
  
  return (
    <Link 
      to="/app/plans" 
      className="sm:hidden flex items-center px-2 py-1.5 text-xs font-medium text-white bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 rounded-md shadow-sm transition-all duration-200 min-w-[44px] min-h-[44px] justify-center"
      title="Fazer upgrade do plano"
    >
      <Crown className="h-4 w-4 mr-1" />
      <span className="text-xs">Up</span>
    </Link>
  );
};

export function AppHeaderNew({ toggleMenu }: AppHeaderNewProps) {
  const { user, logout } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [notifications, setNotifications] = useState(3); // Exemplo de notificações

  const handleLogout = async () => {
    await logout();
  };

  return (
    <header className="bg-white border-b border-gray-200 shadow-sm sticky top-0 z-30">
      <div className="flex items-center justify-between px-3 sm:px-4 lg:px-6 py-2.5 sm:py-3">
        {/* Menu button and mobile upgrade for mobile */}
        <div className="flex items-center space-x-2 md:hidden">
          <button 
            onClick={toggleMenu} 
            className="text-gray-500 hover:text-gray-700 focus:outline-none focus:ring-2 focus:ring-green-500 rounded-md p-2 transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center"
            aria-label="Abrir menu"
          >
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <MobileUpgradeButton />
        </div>
        
        {/* Search bar */}
        <div className="flex-1 mx-1 sm:mx-2 lg:mx-4">
          <div className="relative max-w-xs sm:max-w-sm lg:max-w-md">
            <div className="absolute inset-y-0 left-0 pl-2 sm:pl-3 flex items-center pointer-events-none">
              <Search className="h-3 w-3 sm:h-4 sm:w-4 lg:h-5 lg:w-5 text-gray-400" />
            </div>
            <input
              type="text"
              className="block w-full pl-6 sm:pl-8 lg:pl-10 pr-2 sm:pr-3 py-1.5 sm:py-2 border border-gray-300 rounded-md leading-5 bg-gray-50 placeholder-gray-500 focus:outline-none focus:ring-green-500 focus:border-green-500 text-xs sm:text-sm transition-colors"
              placeholder="Buscar..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>
        
        {/* Action buttons */}
        <div className="flex items-center space-x-1 sm:space-x-2 lg:space-x-4">
          {/* Upgrade Button */}
          <UpgradeButton />
          {/* Indique e Ganhe */}
          <div className="hidden sm:block">
            <ShareAppButton popoverDirection="down" />
          </div>
          <div className="relative">
            <button 
              className="text-gray-500 hover:text-gray-700 focus:outline-none focus:ring-2 focus:ring-green-500 rounded-md p-2 transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center"
              aria-label="Notificações"
            >
              <div className="relative">
                <Bell className="h-5 w-5 lg:h-6 lg:w-6" />
                {notifications > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 sm:-top-1 sm:-right-1 bg-red-500 text-white text-xs font-bold rounded-full h-3 w-3 sm:h-4 sm:w-4 flex items-center justify-center min-w-[12px] sm:min-w-[16px] text-[10px] sm:text-xs">
                    {notifications > 9 ? '9+' : notifications}
                  </span>
                )}
              </div>
            </button>
          </div>
          <div className="relative">
            <button 
              onClick={handleLogout} 
              className="flex items-center text-gray-500 hover:text-gray-700 focus:outline-none focus:ring-2 focus:ring-green-500 rounded-md p-2 transition-colors min-w-[44px] min-h-[44px] justify-center"
              title="Sair"
              aria-label="Sair"
            >
              <LogOut className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}

export default AppHeaderNew;
