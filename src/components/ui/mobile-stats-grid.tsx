import React from 'react';
import { cn } from '@/lib/utils';
import { LucideIcon } from 'lucide-react';

interface StatItem {
  label: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  color: 'blue' | 'green' | 'yellow' | 'red' | 'purple' | 'gray';
  trend?: {
    value: number;
    isPositive: boolean;
  };
}

interface MobileStatsGridProps {
  stats: StatItem[];
  className?: string;
}

const colorClasses = {
  blue: {
    bg: 'bg-blue-50',
    border: 'border-blue-200',
    icon: 'text-blue-600',
    iconBg: 'bg-blue-100',
    text: 'text-blue-600',
    value: 'text-blue-900',
    subtitle: 'text-blue-700'
  },
  green: {
    bg: 'bg-green-50',
    border: 'border-green-200',
    icon: 'text-green-600',
    iconBg: 'bg-green-100',
    text: 'text-green-600',
    value: 'text-green-900',
    subtitle: 'text-green-700'
  },
  yellow: {
    bg: 'bg-yellow-50',
    border: 'border-yellow-200',
    icon: 'text-yellow-600',
    iconBg: 'bg-yellow-100',
    text: 'text-yellow-600',
    value: 'text-yellow-900',
    subtitle: 'text-yellow-700'
  },
  red: {
    bg: 'bg-red-50',
    border: 'border-red-200',
    icon: 'text-red-600',
    iconBg: 'bg-red-100',
    text: 'text-red-600',
    value: 'text-red-900',
    subtitle: 'text-red-700'
  },
  purple: {
    bg: 'bg-purple-50',
    border: 'border-purple-200',
    icon: 'text-purple-600',
    iconBg: 'bg-purple-100',
    text: 'text-purple-600',
    value: 'text-purple-900',
    subtitle: 'text-purple-700'
  },
  gray: {
    bg: 'bg-gray-50',
    border: 'border-gray-200',
    icon: 'text-gray-600',
    iconBg: 'bg-gray-100',
    text: 'text-gray-600',
    value: 'text-gray-900',
    subtitle: 'text-gray-700'
  }
};

export const MobileStatsGrid: React.FC<MobileStatsGridProps> = ({ 
  stats, 
  className = '' 
}) => {
  return (
    <div className={cn('mobile-stats-grid', className)}>
      {stats.map((stat, index) => {
        const Icon = stat.icon;
        const colors = colorClasses[stat.color];
        
        return (
          <div 
            key={index} 
            className={cn(
              'mobile-stats-card border',
              colors.bg,
              colors.border
            )}
          >
            <div className="mobile-stats-content">
              <div className={cn('mobile-stats-icon', colors.iconBg)}>
                <Icon className={cn('w-6 h-6 sm:w-8 sm:h-8', colors.icon)} />
              </div>
              
              <div className="mobile-stats-text">
                <div className="flex items-center justify-between mb-1">
                  <p className={cn('text-sm font-medium', colors.text)}>
                    {stat.label}
                  </p>
                  {stat.trend && (
                    <span className={cn(
                      'text-xs px-2 py-1 rounded-full',
                      stat.trend.isPositive 
                        ? 'bg-green-100 text-green-700' 
                        : 'bg-red-100 text-red-700'
                    )}>
                      {stat.trend.isPositive ? '+' : ''}{stat.trend.value}%
                    </span>
                  )}
                </div>
                
                <p className={cn('text-xl sm:text-2xl font-bold', colors.value)}>
                  {stat.value}
                </p>
                
                {stat.subtitle && (
                  <p className={cn('text-xs truncate mt-1', colors.subtitle)}>
                    {stat.subtitle}
                  </p>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

interface MobileStatsCardProps {
  stat: StatItem;
  onClick?: () => void;
  className?: string;
}

export const MobileStatsCard: React.FC<MobileStatsCardProps> = ({
  stat,
  onClick,
  className = ''
}) => {
  const Icon = stat.icon;
  const colors = colorClasses[stat.color];
  
  const CardComponent = onClick ? 'button' : 'div';
  
  return (
    <CardComponent
      onClick={onClick}
      className={cn(
        'mobile-stats-card border w-full text-left',
        colors.bg,
        colors.border,
        onClick && 'hover:shadow-md transition-shadow cursor-pointer touch-target',
        className
      )}
    >
      <div className="mobile-stats-content">
        <div className={cn('mobile-stats-icon', colors.iconBg)}>
          <Icon className={cn('w-6 h-6 sm:w-8 sm:h-8', colors.icon)} />
        </div>
        
        <div className="mobile-stats-text">
          <div className="flex items-center justify-between mb-1">
            <p className={cn('text-sm font-medium', colors.text)}>
              {stat.label}
            </p>
            {stat.trend && (
              <span className={cn(
                'text-xs px-2 py-1 rounded-full',
                stat.trend.isPositive 
                  ? 'bg-green-100 text-green-700' 
                  : 'bg-red-100 text-red-700'
              )}>
                {stat.trend.isPositive ? '+' : ''}{stat.trend.value}%
              </span>
            )}
          </div>
          
          <p className={cn('text-xl sm:text-2xl font-bold', colors.value)}>
            {stat.value}
          </p>
          
          {stat.subtitle && (
            <p className={cn('text-xs truncate mt-1', colors.subtitle)}>
              {stat.subtitle}
            </p>
          )}
        </div>
      </div>
    </CardComponent>
  );
};

interface MobileStatsRowProps {
  stats: StatItem[];
  onStatClick?: (stat: StatItem, index: number) => void;
  className?: string;
}

export const MobileStatsRow: React.FC<MobileStatsRowProps> = ({
  stats,
  onStatClick,
  className = ''
}) => {
  return (
    <div className={cn('flex flex-col sm:flex-row gap-4 sm:gap-6', className)}>
      {stats.map((stat, index) => (
        <MobileStatsCard
          key={index}
          stat={stat}
          onClick={onStatClick ? () => onStatClick(stat, index) : undefined}
          className="flex-1"
        />
      ))}
    </div>
  );
};

export default MobileStatsGrid;