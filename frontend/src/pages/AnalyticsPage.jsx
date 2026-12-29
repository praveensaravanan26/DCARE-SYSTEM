import React, { useState, useEffect } from 'react';
import { api } from '../api/client';
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
  Title
} from 'chart.js';
import { Doughnut, Bar } from 'react-chartjs-2';
import { useTheme } from '../context/ThemeContext';
import { AnimatedCounter, SkeletonDashboard } from '../components/LoadingStates';
import { formatEnumLabel } from '../utils/dateFormat';

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, Title);

export const AnalyticsPage = () => {
  const { isLight } = useTheme();
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const chartTextColor = isLight ? '#57534A' : '#A39E94';
  const chartGridColor = isLight ? 'rgba(31, 30, 27, 0.07)' : 'rgba(241, 238, 232, 0.08)';

  useEffect(() => {
    loadAnalytics();
  }, []);

  const loadAnalytics = async () => {
    setLoading(true);
    try {
      const data = await api.getAnalytics();
      setAnalytics(data);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <SkeletonDashboard />;

  const riskDist = analytics?.riskLevelDistribution || { LOW: 0, MEDIUM: 0, HIGH: 0, CRITICAL: 0 };
  const statusDist = analytics?.statusDistribution || {};
  const metrics = analytics?.modelMetrics || {};
  const xgbMetrics = metrics.xgboost || { accuracy: 0, precision: 0, recall: 0, f1: 0, roc_auc: 0 };

  const modelRows = [
    { key: 'logistic_regression', label: 'Logistic Regression', role: 'Baseline' },
    { key: 'svm_rbf', label: 'SVM (RBF)', role: 'Baseline' },
    { key: 'random_forest', label: 'Random Forest', role: '30% Ensemble' },
    { key: 'xgboost', label: 'XGBoost', role: '70% Primary + SHAP' },
    { key: 'isolation_forest', label: 'Isolation Forest', role: 'Anomaly Signal' }
  ].filter((m) => metrics[m.key]);

  const riskChartData = {
    labels: ['Low', 'Medium', 'High', 'Critical'],
    datasets: [
      {
        data: [riskDist.LOW || 0, riskDist.MEDIUM || 0, riskDist.HIGH || 0, riskDist.CRITICAL || 0],
        backgroundColor: ['#147A48', '#D97706', '#C15F3F', '#BE123C'],
        borderWidth: 0
      }
    ]
  };

  const statusChartData = {
    labels: Object.keys(statusDist).map((s) => formatEnumLabel(s)),
    datasets: [
      {
        label: 'Claims',
        data: Object.values(statusDist),
        backgroundColor: isLight ? '#09090B' : '#E4E4E7',
        borderRadius: 5
      }
    ]
  };

  return (
    <div className="page-wrapper">
      <header className="yrp-header">
        <div>
          <h1 className="yrp-header__title">Analytics &amp; Models</h1>
          <p className="yrp-header__sub">Claim volumes, risk breakdown, and verified model benchmarks.</p>
        </div>
      </header>

      <section className="yrp-kpis">
        <div className="yrp-kpi yrp-kpi--accent">
          <span className="yrp-kpi__label">Total Claim Volume</span>
          <strong className="yrp-kpi__value">
            <AnimatedCounter value={analytics?.totalClaimedVolume || 0} prefix="₹" decimals={0} />
          </strong>
        </div>
        <div className="yrp-kpi">
          <span className="yrp-kpi__label">Average Risk Score</span>
          <strong className="yrp-kpi__value">
            <AnimatedCounter value={analytics?.averageRiskScore || 0} decimals={1} suffix=" / 100" />
          </strong>
        </div>
        <div className="yrp-kpi">
          <span className="yrp-kpi__label">XGBoost ROC-AUC</span>
          <strong className="yrp-kpi__value">
            <AnimatedCounter value={xgbMetrics.roc_auc || 0} decimals={4} />
          </strong>
        </div>
        <div className="yrp-kpi">
          <span className="yrp-kpi__label">XGBoost F1-Score</span>
          <strong className="yrp-kpi__value" style={{ color: 'var(--success-text)' }}>
            <AnimatedCounter value={xgbMetrics.f1 || 0} decimals={4} />
          </strong>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="dcare-card">
          <h2 className="font-heading font-semibold text-[15px] mb-4">Risk Distribution</h2>
          <div className="w-60 h-60 mx-auto">
            <Doughnut
              data={riskChartData}
              options={{
                plugins: {
                  legend: { position: 'bottom', labels: { color: chartTextColor, font: { size: 12 } } }
                }
              }}
            />
          </div>
        </div>

        <div className="dcare-card">
          <h2 className="font-heading font-semibold text-[15px] mb-4">Claims by Status</h2>
          <div className="h-60">
            <Bar
              data={statusChartData}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                  x: { ticks: { color: chartTextColor, font: { size: 11 } }, grid: { color: chartGridColor } },
                  y: { ticks: { color: chartTextColor, stepSize: 1 }, grid: { color: chartGridColor } }
                },
                plugins: { legend: { display: false } }
              }}
            />
          </div>
        </div>
      </div>

      <div className="dcare-card p-0 overflow-hidden">
        <div className="px-5 py-3.5 border-b flex justify-between items-center" style={{ borderColor: 'var(--border-subtle)' }}>
          <h2 className="font-heading font-semibold text-[15px]">Model Benchmarks (6,000 Claims, 5-Fold CV)</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="dcare-table">
            <thead>
              <tr>
                <th>Model</th>
                <th>Role</th>
                <th className="text-right">Accuracy</th>
                <th className="text-right">Precision</th>
                <th className="text-right">Recall</th>
                <th className="text-right">F1</th>
                <th className="text-right">Test AUC</th>
                <th className="text-right">CV AUC</th>
              </tr>
            </thead>
            <tbody>
              {modelRows.map((row) => {
                const m = metrics[row.key];
                return (
                  <tr key={row.key}>
                    <td className="font-semibold">{row.label}</td>
                    <td style={{ color: 'var(--text-muted)' }}>{row.role}</td>
                    <td className="text-right tabular-nums">{(Number(m.accuracy || 0) * 100).toFixed(2)}%</td>
                    <td className="text-right tabular-nums">{(Number(m.precision || 0) * 100).toFixed(2)}%</td>
                    <td className="text-right tabular-nums">{(Number(m.recall || 0) * 100).toFixed(2)}%</td>
                    <td className="text-right tabular-nums font-semibold" style={{ color: 'var(--success-text)' }}>{Number(m.f1 || 0).toFixed(4)}</td>
                    <td className="text-right tabular-nums font-semibold">{Number(m.roc_auc || 0).toFixed(4)}</td>
                    <td className="text-right tabular-nums" style={{ color: 'var(--text-muted)' }}>
                      {m.cv_roc_auc_mean ? Number(m.cv_roc_auc_mean).toFixed(4) : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
