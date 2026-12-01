import React, { Suspense, lazy } from 'react';

// Lazy load ECharts
// Usando dynamic import com chunk naming para melhorar o carregamento em produção
const EChartsModule = lazy(() => import(/* webpackChunkName: "echarts-module" */ './echarts-module').then(module => {
  // Garantir que o módulo seja carregado corretamente
  return { default: module.default };
}));

// Loading placeholder for charts
const ChartLoadingPlaceholder = () => (
  <div className="flex aspect-video w-full items-center justify-center rounded-md border border-dashed bg-muted/20 p-4">
    <div className="flex flex-col items-center gap-2 text-xs text-muted-foreground">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-4 w-4 animate-spin"
      >
        <path d="M21 12a9 9 0 1 1-6.219-8.56" />
      </svg>
      <span>Carregando gráfico...</span>
    </div>
  </div>
);

// Chart component that uses lazy loading
const LazyEChartComponent = ({ 
  options, 
  style, 
  className, 
  onChartReady 
}: { 
  options: any; 
  style?: React.CSSProperties; 
  className?: string;
  onChartReady?: (instance: any) => void;
}) => {
  return (
    <Suspense fallback={<ChartLoadingPlaceholder />}>
      <EChartsModule 
        options={options} 
        style={style} 
        className={className}
        onChartReady={onChartReady}
      />
    </Suspense>
  );
};

// Exportar componente memoizado para evitar re-renderizações desnecessárias
export const LazyEChart = React.memo(LazyEChartComponent);
