export interface DashboardMonthMetric {
  _id: string;
  label: string;
  orders: number;
  revenue: number;
  applications: number;
  approvals: number;
  listings: number;
}

export type DashboardMetricKey = "orders" | "revenue" | "applications" | "approvals" | "listings";

export interface DashboardChartSeries {
  key: DashboardMetricKey;
  label: string;
  formatValue?: (value: number) => string;
}

export function isDashboardChartEmpty(rows: DashboardMonthMetric[], series: DashboardChartSeries[]): boolean {
  return rows.length === 0 || rows.every((row) => series.every(({ key }) => row[key] === 0));
}

export function DashboardMonthlyChart({
  title,
  rows,
  series,
}: {
  title: string;
  rows: DashboardMonthMetric[];
  series: DashboardChartSeries[];
}) {
  if (isDashboardChartEmpty(rows, series)) {
    return (
      <div className="dashboard-chart-empty">
        <p>No activity in this period yet.</p>
      </div>
    );
  }

  const maximums = new Map(series.map(({ key }) => [
    key,
    Math.max(...rows.map((row) => row[key])),
  ]));

  return (
    <div aria-label={title} className="dashboard-chart" role="img">
      <div aria-hidden="true" className="dashboard-chart-legend">
        {series.map((item) => <span className={`dashboard-chart-legend-${item.key}`} key={item.key}>{item.label}</span>)}
      </div>
      <div aria-hidden="true" className="dashboard-chart-columns">
        {rows.map((row) => (
          <div className="dashboard-chart-column" key={row._id} title={`${row.label}: ${series.map(({ key, label, formatValue }) => `${label} ${formatValue?.(row[key]) ?? row[key]}`).join(", ")}`}>
            <div className="dashboard-chart-bars">
              {series.map(({ key }) => {
                const value = row[key];
                const maximum = maximums.get(key) ?? 0;
                const height = value === 0 || maximum === 0 ? 0 : Math.max(4, (value / maximum) * 100);
                return <span className={`dashboard-chart-bar dashboard-chart-bar-${key}`} key={key} style={{ height: `${height}%` }} />;
              })}
            </div>
            <small>{row.label}</small>
          </div>
        ))}
      </div>
      <span className="sr-only">
        {rows.map((row) => `${row.label}: ${series.map(({ key, label, formatValue }) => `${label} ${formatValue?.(row[key]) ?? row[key]}`).join(", ")}`).join(". ")}
      </span>
    </div>
  );
}
