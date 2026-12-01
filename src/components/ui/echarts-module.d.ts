import * as echarts from 'echarts/core';
import { BarSeriesOption, LineSeriesOption } from 'echarts/charts';
import {
  TitleComponentOption,
  GridComponentOption,
  TooltipComponentOption,
  LegendComponentOption
} from 'echarts/components';
import { CSSProperties } from 'react';

declare module './echarts-module' {
  type ECOption = echarts.ComposeOption<
    | BarSeriesOption
    | LineSeriesOption
    | TitleComponentOption
    | GridComponentOption
    | TooltipComponentOption
    | LegendComponentOption
  >;

  interface EChartsModuleProps {
    options: ECOption;
    style?: CSSProperties;
    className?: string;
    onChartReady?: (instance: echarts.ECharts) => void;
  }

  const EChartsModule: React.FC<EChartsModuleProps>;
  export default EChartsModule;
}
