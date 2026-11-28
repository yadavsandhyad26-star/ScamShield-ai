import React, { useEffect, useState } from 'react';
import {
  Plus,
  Search,
  ShieldAlert,
  FileSearch,
  OctagonAlert,
  Clock,
  ArrowUpRight,
  Lock,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { RiskBadge } from '../components/RiskGauge';
import type { AnalysisRecord } from '../types';

interface StatsResponse {
  total_analyses: number;
  high_risk_offers: number;
  critical_warnings: number;
  distribution: { LOW: number; MODERATE: number; HIGH: number; CRITICAL: number };
  trends: Array<{ date: string; count: number; avg_score: number }>;
  top_patterns: Array<{ category: string; count: number }>;
}

export const DashboardPage: React.FC = () => {
  const { user, apiFetch, navigate } = useApp();
  const [analyses, setAnalyses] = useState<AnalysisRecord[]>([]);
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('newest');

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    let active = true;
    const loadDashboard = async () => {
      setLoading(true);
      try {
        const [listRes, statsRes] = await Promise.all([apiFetch('/api/analyses'), apiFetch('/api/analyses/stats')]);
        if (listRes.ok && statsRes.ok) {
          const listJson = await listRes.json();
          const statsJson = await statsRes.json();
          if (active) {
            setAnalyses(listJson.analyses || []);
            setStats(statsJson);
          }
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    loadDashboard();
    return () => {
      active = false;
    };
  }, [user, apiFetch]);

  if (!user) {
    return (
      <div className="max-w-[680px] mx-auto px-4 sm:px-6 py-20 text-center space-y-5">
        <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-[#4263EB] mx-auto flex items-center justify-center">
          <Lock className="w-6 h-6" />
        </div>
        <h1 className="text-2xl font-bold font-display text-[#101B32] dark:text-white">
          Sign in to access your Dashboard
        </h1>
        <p className="text-sm text-[#697586] dark:text-slate-300">
          Your saved job offer assessments, risk trends, and personal history are private to your account.
        </p>
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="px-5 py-2.5 bg-[#4263EB] text-white text-sm font-semibold rounded-lg"
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => navigate('/signup')}
            className="px-5 py-2.5 border border-slate-200 dark:border-slate-700 text-sm font-semibold rounded-lg text-[#101B32] dark:text-white"
          >
            Create Account
          </button>
        </div>
      </div>
    );
  }

  const recent7Days = analyses.filter((a) => {
    const diff = Date.now() - new Date(a.created_at).getTime();
    return diff <= 7 * 24 * 60 * 60 * 1000;
  }).length;

  const filtered = analyses
    .filter((a) => {
      if (riskFilter !== 'ALL' && a.risk_category !== riskFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          a.company_name.toLowerCase().includes(q) ||
          a.job_title.toLowerCase().includes(q) ||
          a.ai_verdict.toLowerCase().includes(q)
        );
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'oldest') return a.created_at.localeCompare(b.created_at);
      if (sortBy === 'highest_risk') return b.risk_score - a.risk_score;
      if (sortBy === 'lowest_risk') return a.risk_score - b.risk_score;
      return b.created_at.localeCompare(a.created_at);
    });

  const dist = stats?.distribution || { LOW: 0, MODERATE: 0, HIGH: 0, CRITICAL: 0 };
  const totalDist = Math.max(1, dist.LOW + dist.MODERATE + dist.HIGH + dist.CRITICAL);

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold font-display text-[#101B32] dark:text-white tracking-tight">
            Welcome back, {user.full_name.split(' ')[0]}!
          </h1>
          <p className="text-sm text-[#697586] dark:text-slate-300 mt-1">
            Review your recent offer risk checks, scam patterns, and saved reports.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/analyze')}
          className="px-5 py-2.5 bg-[#4263EB] hover:bg-[#3651C7] text-white text-sm font-semibold rounded-lg inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Analyze New Offer</span>
        </button>
      </div>

      {/* Summary Cards */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              label: 'Total Analyses',
              value: stats?.total_analyses ?? 0,
              icon: FileSearch,
              color: 'text-[#4263EB]',
            },
            {
              label: 'High-Risk Offers',
              value: stats?.high_risk_offers ?? 0,
              icon: ShieldAlert,
              color: 'text-orange-600 dark:text-orange-400',
            },
            {
              label: 'Critical Warnings',
              value: stats?.critical_warnings ?? 0,
              icon: OctagonAlert,
              color: 'text-[#E5484D]',
            },
            {
              label: 'Recent (7 Days)',
              value: recent7Days,
              icon: Clock,
              color: 'text-[#7950F2]',
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                className="bg-white dark:bg-[#132038] border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex items-start justify-between"
              >
                <div>
                  <p className="text-xs font-medium text-[#697586] dark:text-slate-400">{card.label}</p>
                  <p className="text-3xl font-bold font-display tabular-nums text-[#101B32] dark:text-white mt-1.5">
                    {card.value}
                  </p>
                </div>
                <Icon className={`w-5 h-5 ${card.color}`} />
              </div>
            );
          })}
        </div>
      )}

      {/* Empty State for New Accounts */}
      {!loading && analyses.length === 0 ? (
        <div className="bg-white dark:bg-[#132038] border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-4">
          <FileSearch className="w-10 h-10 text-[#4263EB] mx-auto" />
          <div className="space-y-1 max-w-md mx-auto">
            <h2 className="text-lg font-bold font-display text-[#101B32] dark:text-white">No saved analyses yet</h2>
            <p className="text-sm text-[#697586] dark:text-slate-300">
              Analyze your first job offer, internship invite, or recruiter email to see real risk distributions and
              scam trends here.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/analyze')}
            className="px-5 py-2.5 bg-[#4263EB] hover:bg-[#3651C7] text-white text-sm font-semibold rounded-lg"
          >
            Analyze First Offer
          </button>
        </div>
      ) : (
        !loading && (
          <>
            {/* Interactive Statistics */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <section className="lg:col-span-5 bg-white dark:bg-[#132038] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
                <h2 className="text-base font-bold font-display text-[#101B32] dark:text-white">
                  Risk Category Distribution
                </h2>
                <div className="space-y-3">
                  {[
                    { label: 'Low Risk (0–24)', count: dist.LOW, bar: 'bg-[#16A36A]' },
                    { label: 'Moderate Risk (25–49)', count: dist.MODERATE, bar: 'bg-[#E5A000]' },
                    { label: 'High Risk (50–74)', count: dist.HIGH, bar: 'bg-orange-600' },
                    { label: 'Critical Risk (75–100)', count: dist.CRITICAL, bar: 'bg-[#E5484D]' },
                  ].map((row) => (
                    <div key={row.label} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[#101B32] dark:text-slate-200 font-medium">{row.label}</span>
                        <span className="font-mono tabular-nums text-[#697586] dark:text-slate-400">{row.count}</span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${row.bar}`}
                          style={{ width: `${Math.round((row.count / totalDist) * 100)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="lg:col-span-4 bg-white dark:bg-[#132038] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
                <h2 className="text-base font-bold font-display text-[#101B32] dark:text-white">
                  Average Risk Score Over Time
                </h2>
                {stats && stats.trends.length > 0 ? (
                  <div className="flex items-end gap-2 h-36 pt-4">
                    {stats.trends.map((pt) => (
                      <div key={pt.date} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                        <span className="text-[10px] font-mono tabular-nums text-[#697586] dark:text-slate-400">
                          {pt.avg_score}
                        </span>
                        <div
                          className="w-full max-w-[28px] rounded-t bg-[#4263EB]"
                          style={{ height: `${Math.max(8, pt.avg_score)}%` }}
                          title={`${pt.date}: avg score ${pt.avg_score} (${pt.count} scans)`}
                        />
                        <span className="text-[10px] font-mono tabular-nums text-[#697586] dark:text-slate-400">
                          {pt.date.slice(5)}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#697586] dark:text-slate-400">Not enough dated analyses yet.</p>
                )}
              </section>

              <section className="lg:col-span-3 bg-white dark:bg-[#132038] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
                <h2 className="text-base font-bold font-display text-[#101B32] dark:text-white">
                  Top Detected Patterns
                </h2>
                {stats && stats.top_patterns.length > 0 ? (
                  <ul className="space-y-2.5 text-xs">
                    {stats.top_patterns.slice(0, 5).map((p) => (
                      <li key={p.category} className="flex items-center justify-between gap-2">
                        <span className="text-[#101B32] dark:text-slate-200 truncate">
                          {p.category.replace(/_/g, ' ')}
                        </span>
                        <span className="font-mono tabular-nums font-semibold text-[#4263EB]">{p.count}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-[#697586] dark:text-slate-400">No patterns flagged yet.</p>
                )}
              </section>
            </div>

            {/* Recent Analyses Table */}
            <section className="bg-white dark:bg-[#132038] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
                <h2 className="text-lg font-bold font-display text-[#101B32] dark:text-white">Recent Analyses</h2>
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search company or title..."
                      className="pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1220] text-[#101B32] dark:text-white focus:outline-2 focus:outline-[#4263EB]"
                    />
                  </div>
                  <select
                    aria-label="Filter by risk category"
                    value={riskFilter}
                    onChange={(e) => setRiskFilter(e.target.value)}
                    className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1220] text-[#101B32] dark:text-white"
                  >
                    <option value="ALL">All Risk Levels</option>
                    <option value="LOW">Low Risk</option>
                    <option value="MODERATE">Moderate Risk</option>
                    <option value="HIGH">High Risk</option>
                    <option value="CRITICAL">Critical Risk</option>
                  </select>
                  <select
                    aria-label="Sort analyses"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1220] text-[#101B32] dark:text-white"
                  >
                    <option value="newest">Newest First</option>
                    <option value="oldest">Oldest First</option>
                    <option value="highest_risk">Highest Risk</option>
                    <option value="lowest_risk">Lowest Risk</option>
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#F7F9FC] dark:bg-[#0B1220] text-xs font-semibold text-[#697586] dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="px-5 py-3">Offer or Company</th>
                      <th className="px-5 py-3">Date</th>
                      <th className="px-5 py-3 text-right">Risk Score</th>
                      <th className="px-5 py-3">Risk Category</th>
                      <th className="px-5 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {filtered.slice(0, 10).map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="px-5 py-3.5">
                          <p className="font-medium text-[#101B32] dark:text-white">
                            {item.job_title || item.company_name || 'Submitted Offer'}
                          </p>
                          {item.company_name && item.job_title && (
                            <p className="text-xs text-[#697586] dark:text-slate-400">{item.company_name}</p>
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-xs font-mono tabular-nums text-[#697586] dark:text-slate-400 whitespace-nowrap">
                          {new Date(item.created_at).toLocaleDateString()}
                        </td>
                        <td className="px-5 py-3.5 text-right font-mono tabular-nums font-semibold text-[#101B32] dark:text-white">
                          {item.risk_score}/100
                        </td>
                        <td className="px-5 py-3.5">
                          <RiskBadge category={item.risk_category} />
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => navigate(`/results/${item.id}`)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#4263EB] dark:text-blue-400 hover:underline whitespace-nowrap"
                          >
                            <span>View Report</span>
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                    {filtered.length === 0 && (
                      <tr>
                        <td colSpan={5} className="px-5 py-8 text-center text-sm text-[#697586] dark:text-slate-400">
                          No analyses match your current filter.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )
      )}
    </div>
  );
};
