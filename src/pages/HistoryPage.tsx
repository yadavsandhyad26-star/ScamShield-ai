import React, { useEffect, useState, useCallback } from 'react';
import { Search, Download, Trash2, ArrowUpRight, Lock, History } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { RiskBadge } from '../components/RiskGauge';
import { downloadAnalysisPdf } from '../utils/pdfExport';
import type { AnalysisRecord } from '../types';

export const HistoryPage: React.FC = () => {
  const { user, apiFetch, navigate, notify } = useApp();
  const [analyses, setAnalyses] = useState<AnalysisRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('newest');

  const fetchHistory = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('q', search.trim());
      if (riskFilter !== 'ALL') params.set('risk', riskFilter);
      params.set('sort', sortBy);

      const res = await apiFetch(`/api/analyses?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setAnalyses(data.analyses || []);
      }
    } finally {
      setLoading(false);
    }
  }, [user, search, riskFilter, sortBy, apiFetch]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const handleDelete = async (id: string) => {
    try {
      const res = await apiFetch(`/api/analyses/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        notify('error', 'Failed to delete report.');
        return;
      }
      setAnalyses((prev) => prev.filter((item) => item.id !== id));
      notify('success', 'Report permanently deleted.');
    } catch {
      notify('error', 'Network error while deleting report.');
    }
  };

  if (!user) {
    return (
      <div className="max-w-[680px] mx-auto px-4 sm:px-6 py-20 text-center space-y-4">
        <Lock className="w-10 h-10 text-[#4263EB] mx-auto" />
        <h1 className="text-2xl font-bold font-display text-[#101B32] dark:text-white">
          Sign in to view Analysis History
        </h1>
        <p className="text-sm text-[#697586] dark:text-slate-300">
          Saved assessments are privately tied to your account.
        </p>
        <button
          type="button"
          onClick={() => navigate('/login')}
          className="px-5 py-2.5 bg-[#4263EB] text-white text-sm font-semibold rounded-lg"
        >
          Login
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold font-display text-[#101B32] dark:text-white tracking-tight">
            Analysis History
          </h1>
          <p className="text-sm text-[#697586] dark:text-slate-300 mt-1">
            Search, download, review, or remove any offer assessment stored in your private account.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/analyze')}
          className="px-4 py-2.5 bg-[#4263EB] hover:bg-[#3651C7] text-white text-sm font-semibold rounded-lg whitespace-nowrap shrink-0"
        >
          Analyze New Offer
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-[#132038] border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by company, job title, or verdict..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1220] text-[#101B32] dark:text-white focus:outline-2 focus:outline-[#4263EB]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter by risk level"
            value={riskFilter}
            onChange={(e) => setRiskFilter(e.target.value)}
            className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1220] text-[#101B32] dark:text-white"
          >
            <option value="ALL">All Risk Levels</option>
            <option value="LOW">Low Risk</option>
            <option value="MODERATE">Moderate Risk</option>
            <option value="HIGH">High Risk</option>
            <option value="CRITICAL">Critical Risk</option>
          </select>

          <select
            aria-label="Sort reports"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1220] text-[#101B32] dark:text-white"
          >
            <option value="newest">Date: Newest First</option>
            <option value="oldest">Date: Oldest First</option>
            <option value="highest_risk">Risk: High to Low</option>
            <option value="lowest_risk">Risk: Low to High</option>
          </select>
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
          ))}
        </div>
      ) : analyses.length === 0 ? (
        <div className="bg-white dark:bg-[#132038] border border-slate-200 dark:border-slate-800 rounded-xl p-12 text-center space-y-3">
          <History className="w-10 h-10 text-[#4263EB] mx-auto" />
          <h2 className="text-lg font-bold font-display text-[#101B32] dark:text-white">No reports found</h2>
          <p className="text-sm text-[#697586] dark:text-slate-300 max-w-md mx-auto">
            {search || riskFilter !== 'ALL'
              ? 'Try clearing your search or risk level filters.'
              : 'Your completed offer checks will be archived privately here.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {analyses.map((item) => (
            <div
              key={item.id}
              className="bg-white dark:bg-[#132038] border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="text-base font-semibold font-display text-[#101B32] dark:text-white truncate">
                    {item.job_title || item.company_name || 'Submitted Recruitment Message'}
                  </h2>
                  <RiskBadge category={item.risk_category} score={item.risk_score} />
                </div>
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#697586] dark:text-slate-400">
                  {item.company_name && <span>{item.company_name}</span>}
                  {item.company_name && <span aria-hidden="true">·</span>}
                  <span className="font-mono tabular-nums">{new Date(item.created_at).toLocaleString()}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{item.detected_flags.length} Red Flags</span>
                </div>
                <p className="text-sm text-[#697586] dark:text-slate-300 line-clamp-2">{item.ai_verdict}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => navigate(`/results/${item.id}`)}
                  className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#4263EB] hover:bg-[#3651C7] text-white inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <span>Open Report</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => downloadAnalysisPdf(item)}
                  aria-label="Download PDF"
                  className="px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-[#101B32] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(item.id)}
                  aria-label="Delete report"
                  className="px-3 py-2 text-xs font-semibold rounded-lg border border-rose-200 dark:border-rose-900/60 text-[#E5484D] hover:bg-rose-50 dark:hover:bg-rose-950/30 inline-flex items-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
