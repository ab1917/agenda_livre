import React from 'react';
import { cn } from '@/lib/utils';
import { ChevronRight, MoreVertical } from 'lucide-react';

interface TableColumn {
  key: string;
  label: string;
  priority?: 'high' | 'medium' | 'low'; // For mobile column prioritization
  render?: (value: any, row: any) => React.ReactNode;
  className?: string;
}

interface TableRow {
  [key: string]: any;
}

interface MobileTableProps {
  columns: TableColumn[];
  data: TableRow[];
  emptyMessage?: string;
  emptyIcon?: React.ComponentType<{ className?: string }>;
  onRowClick?: (row: TableRow, index: number) => void;
  className?: string;
}

export const MobileTable: React.FC<MobileTableProps> = ({
  columns,
  data,
  emptyMessage = "Nenhum dado encontrado",
  emptyIcon: EmptyIcon,
  onRowClick,
  className = ''
}) => {
  // Filter columns by priority for mobile
  const highPriorityColumns = columns.filter(col => col.priority === 'high' || !col.priority);
  const allColumns = columns;

  if (data.length === 0) {
    return (
      <div className={cn('mobile-table-container', className)}>
        <div className="mobile-empty-state">
          {EmptyIcon && <EmptyIcon className="mobile-empty-icon" />}
          <p className="mobile-empty-text">{emptyMessage}</p>
        </div>
      </div>
    );
  }

  return (
    <div className={cn('mobile-table-container', className)}>
      {/* Mobile: Card Layout */}
      <div className="sm:hidden">
        <div className="divide-y divide-gray-200">
          {data.map((row, index) => (
            <div
              key={index}
              className={cn(
                'mobile-table-card',
                onRowClick && 'cursor-pointer hover:bg-gray-50 touch-target'
              )}
              onClick={onRowClick ? () => onRowClick(row, index) : undefined}
            >
              <div className="space-y-3">
                {/* Primary info - always visible */}
                {highPriorityColumns.slice(0, 2).map(column => (
                  <div key={column.key} className="mobile-table-row">
                    <span className="mobile-table-label">
                      {column.label}:
                    </span>
                    <span className="mobile-table-value">
                      {column.render ? column.render(row[column.key], row) : row[column.key]}
                    </span>
                  </div>
                ))}
                
                {/* Secondary info - collapsible or abbreviated */}
                {highPriorityColumns.slice(2).map(column => (
                  <div key={column.key} className="mobile-table-row">
                    <span className="mobile-table-label text-xs">
                      {column.label}:
                    </span>
                    <span className="mobile-table-value text-xs">
                      {column.render ? column.render(row[column.key], row) : row[column.key]}
                    </span>
                  </div>
                ))}
                
                {/* Action indicator */}
                {onRowClick && (
                  <div className="flex justify-end">
                    <ChevronRight className="w-4 h-4 text-gray-400" />
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
      
      {/* Desktop: Table Layout */}
      <div className="hidden sm:block overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              {allColumns.map(column => (
                <th 
                  key={column.key} 
                  className={cn(
                    'px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider',
                    column.className
                  )}
                >
                  {column.label}
                </th>
              ))}
              {onRowClick && (
                <th className="relative px-6 py-3">
                  <span className="sr-only">Ações</span>
                </th>
              )}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {data.map((row, index) => (
              <tr 
                key={index}
                className={cn(
                  onRowClick && 'cursor-pointer hover:bg-gray-50'
                )}
                onClick={onRowClick ? () => onRowClick(row, index) : undefined}
              >
                {allColumns.map(column => (
                  <td 
                    key={column.key} 
                    className={cn(
                      'px-6 py-4 whitespace-nowrap text-sm text-gray-900',
                      column.className
                    )}
                  >
                    {column.render ? column.render(row[column.key], row) : row[column.key]}
                  </td>
                ))}
                {onRowClick && (
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <ChevronRight className="w-4 h-4 text-gray-400" />
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

interface MobileDataListProps {
  items: Array<{
    id: string | number;
    title: string;
    subtitle?: string;
    description?: string;
    badge?: {
      text: string;
      color: 'blue' | 'green' | 'yellow' | 'red' | 'gray';
    };
    icon?: React.ComponentType<{ className?: string }>;
    actions?: React.ReactNode;
  }>;
  onItemClick?: (item: any, index: number) => void;
  className?: string;
}

export const MobileDataList: React.FC<MobileDataListProps> = ({
  items,
  onItemClick,
  className = ''
}) => {
  const badgeColors = {
    blue: 'bg-blue-100 text-blue-800',
    green: 'bg-green-100 text-green-800',
    yellow: 'bg-yellow-100 text-yellow-800',
    red: 'bg-red-100 text-red-800',
    gray: 'bg-gray-100 text-gray-800'
  };

  return (
    <div className={cn('mobile-table-container', className)}>
      <div className="divide-y divide-gray-200">
        {items.map((item, index) => {
          const Icon = item.icon;
          
          return (
            <div
              key={item.id}
              className={cn(
                'p-4 flex items-center space-x-3',
                onItemClick && 'cursor-pointer hover:bg-gray-50 touch-target'
              )}
              onClick={onItemClick ? () => onItemClick(item, index) : undefined}
            >
              {Icon && (
                <div className="flex-shrink-0">
                  <Icon className="w-8 h-8 text-gray-400" />
                </div>
              )}
              
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {item.title}
                  </p>
                  {item.badge && (
                    <span className={cn(
                      'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium',
                      badgeColors[item.badge.color]
                    )}>
                      {item.badge.text}
                    </span>
                  )}
                </div>
                
                {item.subtitle && (
                  <p className="text-sm text-gray-500 truncate">
                    {item.subtitle}
                  </p>
                )}
                
                {item.description && (
                  <p className="text-xs text-gray-400 mt-1 line-clamp-2">
                    {item.description}
                  </p>
                )}
              </div>
              
              {item.actions && (
                <div className="flex-shrink-0">
                  {item.actions}
                </div>
              )}
              
              {onItemClick && !item.actions && (
                <div className="flex-shrink-0">
                  <ChevronRight className="w-5 h-5 text-gray-400" />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default MobileTable;