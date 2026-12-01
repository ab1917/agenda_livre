import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useSubscription } from '@/contexts/SubscriptionContext';
import LogoAgendaLivre from './ui/LogoAgendaLivre';
import LogoCompact from './ui/LogoCompact';
import { ShareAppButton } from './ShareAppButton';
import { LucideIcon, User, Users, XCircle, ChevronLeft, ChevronRight, Lock } from 'lucide-react';

const PLAN_HIERARCHY: Record<string, number> = {
  FREE: 0, START: 1, PRO: 2, PRO_PLUS: 2, SUPER_PLUS: 3
};
const REQUIRED_PLAN_MAP: Record<string, string> = {
  start: 'START', pro: 'PRO', super_plus: 'SUPER_PLUS'
};

interface SidebarItemProps {
  icon: LucideIcon;
  label: string;
  path: string;
  isActive: boolean;
  isCollapsed?: boolean;
  locked?: boolean;
  onClick?: () => void;
}

const SidebarItem: React.FC<SidebarItemProps> = ({ icon: Icon, label, path, isActive, isCollapsed = false, locked = false, onClick }) => {
  return (
    <Link
      to={path}
      className={`flex items-center px-3 sm:px-4 py-3 text-sm font-medium transition-all duration-200 rounded-lg mx-2 min-h-[44px] ${
        isActive
          ? 'bg-green-50 text-green-600 border-l-4 border-green-600 shadow-sm'
          : locked
          ? 'text-gray-400 hover:bg-gray-50 hover:text-gray-500'
          : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
      } ${isCollapsed ? 'justify-center' : ''}`}
      onClick={onClick}
      aria-current={isActive ? 'page' : undefined}
      title={isCollapsed ? label : undefined}
    >
      <Icon className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0" />
      {!isCollapsed && (
        <span className="truncate text-sm ml-2 sm:ml-3 flex-1">{label}</span>
      )}
      {!isCollapsed && locked && (
        <Lock className="w-3 h-3 text-gray-400 flex-shrink-0" />
      )}
    </Link>
  );
};

interface SidebarItem {
  icon: LucideIcon;
  label: string;
  path: string;
  section?: string;
  requiredPlan?: string;
}

interface AppSidebarNewProps {
  items: SidebarItem[];
  isMenuOpen: boolean;
  toggleMenu: () => void;
}

export function AppSidebarNew({ items, isMenuOpen, toggleMenu }: AppSidebarNewProps) {
  const location = useLocation();
  const { user } = useAuth();
  const { currentPlan, subscription } = useSubscription();
  const [activeTab, setActiveTab] = useState('');
  const [isCollapsed, setIsCollapsed] = useState(false);

  const userPlanLevel = PLAN_HIERARCHY[(currentPlan || 'FREE').toUpperCase()] ?? 0;

  const isItemLocked = (item: SidebarItem) => {
    if (!item.requiredPlan) return false;
    const required = REQUIRED_PLAN_MAP[item.requiredPlan] || item.requiredPlan.toUpperCase();
    return userPlanLevel < (PLAN_HIERARCHY[required] ?? 0);
  };

  // Agrupar itens por seção
  const groupedItems = items.reduce((acc: Record<string, SidebarItem[]>, item) => {
    const section = item.section || 'PRINCIPAL';
    if (!acc[section]) {
      acc[section] = [];
    }
    acc[section].push(item);
    return acc;
  }, {});

  // Definir a aba ativa com base na localização atual
  useEffect(() => {
    const path = location.pathname;
    
    // Primeiro, tentar encontrar uma correspondência exata
    let matchingItem = items.find(item => path === item.path);
    
    // Se não encontrar, procurar por caminhos que comecem com o caminho do item
    // Ordenar por comprimento do caminho (mais longo primeiro) para pegar o match mais específico
    if (!matchingItem) {
      const possibleMatches = items
        .filter(item => path.startsWith(item.path + '/') || path === item.path)
        .sort((a, b) => b.path.length - a.path.length);
      
      if (possibleMatches.length > 0) {
        matchingItem = possibleMatches[0];
      }
    }
    
    if (matchingItem) {
      setActiveTab(matchingItem.path);
    } else if (path === '/app' || path === '/app/') {
      // Fallback para o dashboard se estivermos na raiz
      setActiveTab('/app');
    } else {
      setActiveTab(path); // Fallback to current path if not found in items
    }
  }, [location.pathname, items]);

  return (
    <>
      {/* Desktop Sidebar - Colapsável em tablet */}
      <div className={`hidden md:flex md:flex-col md:bg-white md:border-r md:border-gray-200 transition-all duration-300 ${
        isCollapsed ? 'md:w-16 lg:w-20' : 'md:w-60 lg:w-64'
      }`}>
        <div className="p-3 lg:p-4 border-b border-gray-200 flex items-center justify-between">
          {!isCollapsed && <LogoAgendaLivre />}
          {isCollapsed && <LogoCompact />}
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="hidden md:flex lg:hidden items-center justify-center p-1.5 hover:bg-gray-100 rounded-md transition-colors"
            aria-label={isCollapsed ? "Expandir sidebar" : "Recolher sidebar"}
          >
            {isCollapsed ? (
              <ChevronRight className="h-5 w-5 text-gray-600" />
            ) : (
              <ChevronLeft className="h-5 w-5 text-gray-600" />
            )}
          </button>
        </div>
        <nav className="flex-1 pt-3 lg:pt-4 pb-3 lg:pb-4 overflow-y-auto">
          {Object.entries(groupedItems).map(([section, sectionItems]) => (
            <div key={section} className="mb-4 lg:mb-6">
              {!isCollapsed && (
                <div className="px-3 lg:px-4 mb-2 lg:mb-3">
                  <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">{section}</h2>
                </div>
              )}
              <div className="space-y-0.5 lg:space-y-1">
                {sectionItems.map((item) => (
                  <SidebarItem
                    key={item.path}
                    icon={item.icon}
                    label={item.label}
                    path={item.path}
                    isActive={activeTab === item.path}
                    isCollapsed={isCollapsed}
                    locked={isItemLocked(item)}
                    onClick={() => setActiveTab(item.path)}
                  />
                ))}
              </div>
            </div>
          ))}
        </nav>
        <div className="p-3 lg:p-4 border-t border-gray-200 space-y-1">
          <ShareAppButton isCollapsed={isCollapsed} />
          <Link 
            to="/app/settings" 
            className={`flex items-center w-full hover:bg-gray-50 rounded-lg p-2 transition-colors duration-200 ${
              isCollapsed ? 'justify-center' : ''
            }`}
            title={user?.name || 'Usuário'}
          >
            <div className="w-8 h-8 lg:w-10 lg:h-10 rounded-full bg-green-100 flex items-center justify-center text-green-600 flex-shrink-0">
              {user?.name ? (
                <span className="text-xs lg:text-sm font-medium">{user.name.charAt(0).toUpperCase()}</span>
              ) : (
                <User className="h-4 w-4 lg:h-5 lg:w-5" />
              )}
            </div>
            {!isCollapsed && (
              <div className="ml-2 lg:ml-3 min-w-0 flex-1">
                <p className="text-xs lg:text-sm font-medium text-gray-800 truncate">{user?.name || 'Usuário'}</p>
                <p className="text-xs text-gray-500 truncate">
                  {subscription?.plan_name || (currentPlan === 'FREE' ? 'Plano Free' : `Plano ${currentPlan}`)}
                </p>
              </div>
            )}
          </Link>
        </div>
      </div>

      {/* Mobile menu overlay */}
      <div 
        className={`fixed inset-0 bg-black bg-opacity-50 z-40 transition-opacity duration-300 md:hidden ${
          isMenuOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`} 
        onClick={toggleMenu}
      ></div>
      
      {/* Sidebar - Mobile */}
      <div 
        className={`fixed inset-y-0 left-0 z-50 w-[85vw] max-w-sm bg-white shadow-xl transform transition-transform duration-300 ease-in-out md:hidden ${
          isMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col h-full">
          <div className="p-3 sm:p-4 border-b border-gray-200 flex justify-between items-center bg-gray-50">
            <LogoAgendaLivre />
            <button 
              onClick={toggleMenu} 
              className="text-gray-500 hover:text-gray-700 focus:outline-none focus:ring-2 focus:ring-green-500 rounded-full p-1.5 sm:p-2 transition-colors"
              aria-label="Fechar menu"
            >
              <XCircle className="h-5 w-5 sm:h-6 sm:w-6" />
            </button>
          </div>
          
          <nav className="flex-1 pt-3 sm:pt-4 pb-3 sm:pb-4 overflow-y-auto">
            {Object.entries(groupedItems).map(([section, sectionItems]) => (
              <div key={section} className="mb-4 sm:mb-6">
                <div className="px-3 sm:px-4 mb-2 sm:mb-3">
                  <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">{section}</h2>
                </div>
                <div className="space-y-0.5 sm:space-y-1">
                  {sectionItems.map((item) => (
                    <SidebarItem
                      key={item.path}
                      icon={item.icon}
                      label={item.label}
                      path={item.path}
                      isActive={activeTab === item.path}
                      locked={isItemLocked(item)}
                      onClick={() => {
                        setActiveTab(item.path);
                        toggleMenu();
                      }}
                    />
                  ))}
                </div>
              </div>
            ))}
          </nav>
          
          <div className="p-3 sm:p-4 border-t border-gray-200 bg-gray-50 space-y-1">
            <ShareAppButton />
            <Link 
              to="/app/settings" 
              className="flex items-center w-full hover:bg-gray-100 rounded-lg p-2 transition-colors duration-200"
              onClick={toggleMenu}
            >
              <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-green-100 flex items-center justify-center text-green-600 flex-shrink-0">
                {user?.name ? (
                  <span className="text-sm sm:text-base font-medium">{user.name[0]}</span>
                ) : (
                  <User className="h-4 w-4 sm:h-5 sm:w-5" />
                )}
              </div>
              <div className="ml-2 sm:ml-3 min-w-0 flex-1">
                <p className="text-xs sm:text-sm font-medium text-gray-800 truncate">{user?.name || 'Usuário'}</p>
                <p className="text-xs text-gray-500 truncate">
                  {subscription?.plan_name || (currentPlan === 'FREE' ? 'Plano Free' : `Plano ${currentPlan}`)}
                </p>
              </div>
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}

export default AppSidebarNew;
