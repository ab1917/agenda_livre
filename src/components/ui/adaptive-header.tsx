import React from 'react';
import { cn } from '@/lib/utils';

interface AdaptiveHeaderProps {
  title: string;
  subtitle?: string;
  icon?: React.ComponentType<{ className?: string }>;
  actions?: React.ReactNode;
  className?: string;
}

export const AdaptiveHeader: React.FC<AdaptiveHeaderProps> = ({ 
  title, 
  subtitle, 
  icon: Icon,
  actions,
  className = ''
}) => {
  return (
    <div className={cn('border-b border-gray-200 bg-white sticky top-0 z-10', className)}>
      <div className="p-4 sm:p-6">
        {/* Mobile Layout */}
        <div className="flex flex-col space-y-4 sm:hidden">
          <div className="flex items-center space-x-3">
            {Icon && (
              <Icon className="w-6 h-6 text-green-600 flex-shrink-0" />
            )}
            <div className="min-w-0 flex-1">
              <h1 className="text-lg font-bold text-gray-900 truncate">{title}</h1>
              {subtitle && (
                <p className="text-sm text-gray-600 truncate">{subtitle}</p>
              )}
            </div>
          </div>
          {actions && (
            <div className="flex justify-end">
              {actions}
            </div>
          )}
        </div>
        
        {/* Desktop Layout */}
        <div className="hidden sm:flex items-center justify-between">
          <div className="flex items-center space-x-3">
            {Icon && (
              <Icon className="w-8 h-8 text-green-600" />
            )}
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
              {subtitle && (
                <p className="text-gray-600">{subtitle}</p>
              )}
            </div>
          </div>
          {actions}
        </div>
      </div>
    </div>
  );
};

export default AdaptiveHeader;