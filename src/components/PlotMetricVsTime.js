import { useState } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

export default function PlotMetricVsTime({ data, metricField = 'view_count' }) {
  const [enlarged, setEnlarged] = useState(false);

  if (!data?.length) return null;

  const chartData = data.map((d) => ({
    ...d,
    label: d.name,
    displayValue: typeof d.value === 'number' ? d.value.toLocaleString() : d.value,
    xLabel: d.dateStr || d.name,
  }));

  const handleDownload = () => {
    const svg = document.querySelector('.plot-metric-vs-time svg');
    if (svg) {
      const svgData = new XMLSerializer().serializeToString(svg);
      const blob = new Blob([svgData], { type: 'image/svg+xml' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.download = `metric_vs_time_${metricField}.svg`;
      link.href = url;
      link.click();
      URL.revokeObjectURL(url);
    }
  };

  const ChartContent = ({ enlarged = false }) => (
    <ResponsiveContainer width="100%" height={enlarged ? 480 : 300}>
      <LineChart data={chartData} margin={{ top: 8, right: 16, left: 0, bottom: enlarged ? 40 : 64 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" vertical={false} />
        <XAxis
          dataKey={enlarged ? 'xLabel' : 'name'}
          tick={{ fill: 'rgba(255,255,255,0.6)', fontSize: enlarged ? 13 : 10 }}
          angle={-45}
          textAnchor="end"
          interval={enlarged ? 'preserveStartEnd' : 0}
        />
        <YAxis
          tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 11 }}
          axisLine={false}
          tickLine={false}
          width={55}
          tickFormatter={(v) => (v >= 1e6 ? `${(v / 1e6).toFixed(1)}M` : v >= 1e3 ? `${(v / 1e3).toFixed(1)}K` : v)}
        />
        <Tooltip
          contentStyle={{
            background: 'rgba(15, 15, 35, 0.92)',
            border: '1px solid rgba(255,255,255,0.12)',
            borderRadius: 10,
          }}
          formatter={(value) => [typeof value === 'number' ? value.toLocaleString() : value, metricField]}
        />
        <Line
          type="monotone"
          dataKey="value"
          stroke="#818cf8"
          strokeWidth={2}
          dot={{ fill: '#818cf8', r: 3 }}
          activeDot={{ r: 5 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );

  return (
    <div className={`plot-metric-vs-time ${enlarged ? 'enlarged' : ''}`}>
      <p className="plot-label">
        {metricField.replace(/_/g, ' ')} vs Time
      </p>
      <div className="plot-click-wrap" onClick={() => setEnlarged(true)} role="button" tabIndex={0}>
        <ChartContent />
      </div>
      {enlarged && (
        <div className="plot-modal" onClick={() => setEnlarged(false)}>
          <div className="plot-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="plot-modal-header">
              <span>{metricField.replace(/_/g, ' ')} vs Time</span>
              <button onClick={handleDownload} className="plot-download-btn">Download</button>
              <button onClick={() => setEnlarged(false)} className="plot-close-btn">×</button>
            </div>
            <div className="plot-modal-body">
              <ChartContent enlarged />
            </div>
          </div>
        </div>
      )}
      {!enlarged && (
        <button className="plot-enlarge-hint" onClick={() => setEnlarged(true)}>
          Click to enlarge
        </button>
      )}
    </div>
  );
}
