
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import LandingPage from '@/components/LandingPage';
import DashboardNew from '@/components/DashboardNew';

const Index = () => {
  const [currentView, setCurrentView] = useState<'landing' | 'dashboard'>('landing');
  const navigate = useNavigate();

  if (currentView === 'dashboard') {
    return (
      <div>
        <div className="fixed top-4 left-4 z-50">
          <Button 
            variant="outline" 
            onClick={() => setCurrentView('landing')}
            className="bg-white shadow-lg"
          >
            ← Voltar para Landing
          </Button>
        </div>
        <DashboardNew />
      </div>
    );
  }

  return (
    <div>
      <div className="fixed top-4 right-4 z-50 flex space-x-2">
        <Button 
          onClick={() => setCurrentView('dashboard')}
          variant="outline"
          className="bg-white shadow-lg"
        >
          Ver Dashboard Demo
        </Button>
        <Button 
          onClick={() => navigate('/app')}
          className="bg-green-600 hover:bg-green-700 shadow-lg"
        >
          Entrar na Plataforma
        </Button>
      </div>
      <LandingPage />
    </div>
  );
};

export default Index;
