import React, { useRef, useEffect, useCallback } from 'react';
// Importações específicas do ECharts para reduzir o tamanho do bundle
import * as echarts from 'echarts/core';
import {
  BarSeriesOption,
  BarChart,
  LineSeriesOption,
  LineChart
} from 'echarts/charts';
import {
  TitleComponentOption,
  GridComponentOption,
  TooltipComponentOption,
  LegendComponentOption,
  GridComponent,
  TooltipComponent,
  TitleComponent,
  LegendComponent,
  ToolboxComponent,
  DataZoomComponent
} from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';

// Registrar os componentes necessários
echarts.use([
  BarChart,
  LineChart,
  GridComponent,
  TooltipComponent,
  TitleComponent,
  LegendComponent,
  ToolboxComponent,
  DataZoomComponent,
  CanvasRenderer
]);

// Tipo para as opções do ECharts
type ECOption = echarts.ComposeOption<
  | BarSeriesOption
  | LineSeriesOption
  | TitleComponentOption
  | GridComponentOption
  | TooltipComponentOption
  | LegendComponentOption
>;

// This module will be lazy-loaded only when charts are needed
const EChartsModule = ({ 
  options, 
  style, 
  className,
  onChartReady
}: { 
  options: ECOption; 
  style?: React.CSSProperties; 
  className?: string;
  onChartReady?: (instance: echarts.ECharts) => void;
}) => {
  const chartRef = useRef<HTMLDivElement>(null);
  const chartInstance = useRef<echarts.ECharts | null>(null);
  const prevOptions = useRef<string>("");
  const callbackCalled = useRef<boolean>(false);
  
  // Versão estável do callback
  const stableCallback = useCallback((chart: echarts.ECharts) => {
    if (onChartReady && !callbackCalled.current) {
      onChartReady(chart);
      callbackCalled.current = true;
    }
  }, [onChartReady]);
  
  // Inicialização do gráfico - executada apenas uma vez
  useEffect(() => {
    // Verificar se o elemento DOM existe
    if (!chartRef.current) return;
    
    // Função para lidar com redimensionamento
    const handleResize = () => {
      if (chartInstance.current) {
        chartInstance.current.resize();
      }
    };
    
    // Inicializar o gráfico
    const chart = echarts.init(chartRef.current);
    chartInstance.current = chart;
    
    // Definir as opções iniciais
    chart.setOption(options as any);
    
    // Chamar o callback se fornecido
    if (onChartReady) {
      onChartReady(chart);
    }
    
    // Adicionar listener de redimensionamento
    window.addEventListener('resize', handleResize);
    
    // Limpeza na desmontagem
    return () => {
      window.removeEventListener('resize', handleResize);
      if (chartInstance.current) {
        chartInstance.current.dispose();
        chartInstance.current = null;
      }
    };
  }, []); // Executado apenas uma vez na montagem
  
  // Atualização das opções - separado da inicialização
  useEffect(() => {
    if (chartInstance.current) {
      // Atualizar opções quando elas mudarem
      chartInstance.current.setOption(options as any, true);
    }
  }, [JSON.stringify(options)]); // Dependência baseada na string JSON das opções

  return (
    <div 
      ref={chartRef} 
      style={{ width: '100%', height: '100%', ...style }} 
      className={className}
    />
  );
};

export default EChartsModule;
