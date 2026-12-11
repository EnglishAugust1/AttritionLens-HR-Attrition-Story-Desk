import React from 'react';
import Chart, { ChartConfiguration, ChartType } from 'chart.js/auto';

interface ChartCanvasProps<T extends ChartType> {
  config: ChartConfiguration<T>;
  ariaLabel: string;
  heightClass?: string;
}

export function ChartCanvas<T extends ChartType>({
  config,
  ariaLabel,
  heightClass = 'h-64',
}: ChartCanvasProps<T>) {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const chartRef = React.useRef<Chart<T> | null>(null);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (chartRef.current) {
      chartRef.current.destroy();
      chartRef.current = null;
    }

    chartRef.current = new Chart(canvas, config);

    return () => {
      if (chartRef.current) {
        chartRef.current.destroy();
        chartRef.current = null;
      }
    };
  }, [config]);

  return (
    <div className={`relative w-full ${heightClass}`}>
      <canvas ref={canvasRef} aria-label={ariaLabel} role="img" />
    </div>
  );
}
