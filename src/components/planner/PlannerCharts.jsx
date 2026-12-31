import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3 } from 'lucide-react';
import { formatMonthLabel } from './plannerUtils';

const STATUS_COLORS = {
  Completed: '#8ef51e',
  'In Progress': '#00d4ff',
  'Not Started': '#64748b',
  'On Hold': '#fbbf24',
};

const tooltipStyle = {
  background: '#0a101c',
  border: '1px solid rgba(56, 189, 248, 0.3)',
  borderRadius: '10px',
  color: '#f8fafc',
  fontSize: '0.8rem',
};

export default function PlannerCharts({ summary, tasks, goals }) {
  const monthly = summary?.monthlySummary || [];
  const byCategory = (summary?.byCategory || []).slice(0, 8);

  const statusData = [
    { name: 'Completed', value: tasks.filter((t) => t.Status === 'Completed').length },
    { name: 'In Progress', value: tasks.filter((t) => t.Status === 'In Progress').length },
    { name: 'Not Started', value: tasks.filter((t) => t.Status === 'Not Started').length },
    { name: 'On Hold', value: tasks.filter((t) => t.Status === 'On Hold').length },
  ].filter((d) => d.value > 0);

  const goalData = goals.slice(0, 8).map((g) => ({
    name: g.Goal_Title.length > 20 ? `${g.Goal_Title.slice(0, 20)}…` : g.Goal_Title,
    progress: Number(g.Progress || 0),
  }));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="planner-charts-grid">
        <section className="planner-panel">
          <div className="planner-panel__header">
            <h2 className="planner-panel__title">
              <BarChart3 size={17} />
              Monthly Productivity Breakdown
            </h2>
          </div>
          {monthly.length === 0 ? (
            <div className="planner-empty">Add tasks with due dates to see monthly trends.</div>
          ) : (
            <div className="planner-chart-box">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthly}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                  <XAxis dataKey="Month" stroke="#9aa7b8" fontSize={12} />
                  <YAxis stroke="#9aa7b8" fontSize={12} allowDecimals={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend />
                  <Bar dataKey="Completed" fill="#8ef51e" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="In_Progress" name="In Progress" fill="#00d4ff" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Pending" fill="#2b8cff" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Overdue" fill="#f87171" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="planner-panel">
          <div className="planner-panel__header">
            <h2 className="planner-panel__title">Monthly Completion % Trend</h2>
          </div>
          {monthly.length === 0 ? (
            <div className="planner-empty">No monthly completion data yet.</div>
          ) : (
            <div className="planner-chart-box">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={monthly}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                  <XAxis dataKey="Month" stroke="#9aa7b8" fontSize={12} />
                  <YAxis stroke="#9aa7b8" fontSize={12} domain={[0, 100]} unit="%" />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Line
                    type="monotone"
                    dataKey="Completion_Percentage"
                    name="Completion %"
                    stroke="#2b8cff"
                    strokeWidth={3}
                    dot={{ r: 4, fill: '#8ef51e' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="planner-panel">
          <div className="planner-panel__header">
            <h2 className="planner-panel__title">Task Status Distribution</h2>
          </div>
          {statusData.length === 0 ? (
            <div className="planner-empty">No tasks available yet.</div>
          ) : (
            <div className="planner-chart-box">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={58}
                    outerRadius={95}
                    paddingAngle={4}
                  >
                    {statusData.map((entry) => (
                      <Cell
                        key={entry.name}
                        fill={STATUS_COLORS[entry.name] || '#2b8cff'}
                      />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="planner-panel">
          <div className="planner-panel__header">
            <h2 className="planner-panel__title">Tasks by Category</h2>
          </div>
          {byCategory.length === 0 ? (
            <div className="planner-empty">No category breakdown yet.</div>
          ) : (
            <div className="planner-chart-box">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={byCategory} layout="vertical" margin={{ left: 24 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                  <XAxis type="number" stroke="#9aa7b8" fontSize={12} allowDecimals={false} />
                  <YAxis
                    type="category"
                    dataKey="category"
                    width={130}
                    stroke="#9aa7b8"
                    fontSize={11}
                  />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="completed" name="Completed" stackId="a" fill="#8ef51e" />
                  <Bar dataKey="inProgress" name="In Progress" stackId="a" fill="#00d4ff" />
                  <Bar dataKey="pending" name="Pending" stackId="a" fill="#2b8cff" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>

      {goalData.length > 0 && (
        <section className="planner-panel">
          <div className="planner-panel__header">
            <h2 className="planner-panel__title">Goal Progress Visualization</h2>
          </div>
          <div className="planner-chart-box" style={{ height: 240 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={goalData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="name" stroke="#9aa7b8" fontSize={11} />
                <YAxis stroke="#9aa7b8" fontSize={12} domain={[0, 100]} unit="%" />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="progress" name="Progress %" fill="#2b8cff" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      <section className="planner-panel">
        <div className="planner-panel__header">
          <h2 className="planner-panel__title">Monthly_Summary Worksheet View</h2>
        </div>
        {monthly.length === 0 ? (
          <div className="planner-empty">No monthly summary rows calculated yet.</div>
        ) : (
          <div className="planner-table-wrap">
            <table className="planner-table">
              <thead>
                <tr>
                  <th>Month</th>
                  <th>Total Tasks</th>
                  <th>Completed</th>
                  <th>Pending</th>
                  <th>In Progress</th>
                  <th>Overdue</th>
                  <th>Completion %</th>
                </tr>
              </thead>
              <tbody>
                {monthly.map((m) => (
                  <tr key={m.Month}>
                    <td style={{ fontWeight: 600 }}>{formatMonthLabel(m.Month)}</td>
                    <td style={{ fontFamily: 'var(--font-mono)' }}>{m.Total_Tasks}</td>
                    <td style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent-2)' }}>
                      {m.Completed}
                    </td>
                    <td style={{ fontFamily: 'var(--font-mono)' }}>{m.Pending}</td>
                    <td style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent-3)' }}>
                      {m.In_Progress}
                    </td>
                    <td style={{ fontFamily: 'var(--font-mono)', color: m.Overdue > 0 ? '#f87171' : undefined }}>
                      {m.Overdue}
                    </td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
                      {m.Completion_Percentage}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
