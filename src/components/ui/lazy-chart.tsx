import React, { Suspense } from 'react';
import * as ChartComponents from './chart';

// Create a wrapper component that will be lazy loaded
const ChartWrapper = (props: React.ComponentProps<typeof ChartComponents.ChartContainer>) => {
  return <ChartComponents.ChartContainer {...props} />;
};

// Lazy load the chart component
const LazyChart = React.lazy(() => 
  Promise.resolve({ default: ChartWrapper })
);

// Create a loading placeholder with the same aspect ratio as the chart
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

// Export a wrapper component that handles the lazy loading
export const LazyChartContainer = (props: React.ComponentProps<typeof LazyChart>) => {
  return (
    <Suspense fallback={<ChartLoadingPlaceholder />}>
      <LazyChart {...props} />
    </Suspense>
  );
};

// Re-export all the components from the chart module
export { LazyChart as Chart };
export * from './chart';
