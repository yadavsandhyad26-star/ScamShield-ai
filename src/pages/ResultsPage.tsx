import React, { useEffect, useState } from 'react';
import {
  Copy,
  Download,
  Share2,
  BookmarkCheck,
  ArrowLeft,
  AlertTriangle,
  CheckCircle2,
  ShieldAlert,
  Info,
  ExternalLink,
  Loader2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { RiskBadge, RiskGauge, getRiskMeta } from '../components/RiskGauge';
import { downloadAnalysisPdf } from '../utils/pdfExport';
import type { AnalysisRecord, FlagSeverity, SharedAnalysisPublic } from '../types';

function severityStyle(sev: FlagSeverity): string {
  switch (sev) {
    case 'CRITICAL':
      return 'text-[#E5484D] dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800/60';
    case 'HIGH':
      return 'text-orange-700 dark:text-orange-400 bg-orange-50 dark:bg-orange-950/40 border-orange-200 dark:border-orange-800/60';
    case 'MEDIUM':
      return 'text-[#B45309] dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/60';
    default:
      return 'text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700';
  }
}

export const ResultsPage: React.FC<{ reportId?: string; shareId?: string }> = ({ reportId, shareId }) => {
  const { navigate, apiFetch, user, notify, latestGuestAnalyses } = useApp();
  const [analysis, setAnalysis] = useState<AnalysisRecord | null>(null);
  const [sharedData, setSharedData] = useState<SharedAnalysisPublic | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        if (shareId) {
          const res = await fetch(`/api/shared/${encodeURIComponent(shareId)}`);
          const data = await res.json();
          if (!res.ok) {
            if (active) setError(data.error || 'Shared report not found.');
            return;
          }
          if (active) setSharedData(data.shared);
        } else if (reportId) {
          const cached = latestGuestAnalyses.find((a) => a.id === reportId);
          const res = await apiFetch(`/api/analyses/${encodeURIComponent(reportId)}`);
          const data = await res.json();
          if (!res.ok) {
            if (cached && active) {
              setAnalysis(cached);
              return;
            }
            if (active) setError(data.error || 'Unable to load analysis report.');
            return;
          }
          if (active) setAnalysis(data.analysis);
        }
      } catch {
        if (active) setError('Network error while loading report.');
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [reportId, shareId, apiFetch, latestGuestAnalyses]);

  const record = analysis || (sharedData
    ? ({
        ...sharedData,
        id: sharedData.share_id,
        user_id: null,
        input_type: 'TEXT',
        recruiter_email: '',
        website_url: '',
        submitted_content: '',
        verification_notes: {
          extracted_from_message: [],
          independently_checked: [],
          could_not_be_verified: ['Full original text is omitted from public share links for privacy.'],
        },
      } as AnalysisRecord)
    : null);

  const handleCopyReport = async () => {
    if (!record) return;
    const text = [
      `ScamShield AI Risk Report`,
      `Risk Score: ${record.risk_score}/100 (${record.risk_category} RISK)`,
      `Confidence: ${record.confidence_level}`,
      `Company: ${record.company_name || 'Not specified'} | Role: ${record.job_title || 'Not specified'}`,
      ``,
      `Verdict: ${record.ai_verdict}`,
      `Key Warning: ${record.most_important_warning}`,
      ``,
      `Detected Red Flags (${record.detected_flags.length}):`,
      ...record.detected_flags.map((f, i) => `${i + 1}. [${f.severity}] ${f.title}: "${f.evidence}" — ${f.explanation}`),
      ``,
      `Safety Recommendations:`,
      ...record.recommendations.map((r) => `- ${r}`),
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
      notify('success', 'Full report copied to clipboard.');
    } catch {
      notify('error', 'Could not access clipboard.');
    }
  };

  const handleShare = async () => {
    if (!record) return;
    const url = `${window.location.origin}/shared/${record.share_id}`;
    try {
      await navigator.clipboard.writeText(url);
      notify('success', 'Safe share link copied (excludes personal emails and raw submitted text).');
    } catch {
      notify('info', `Share URL: ${url}`);
    }
  };

  const handleSaveToAccount = async () => {
    if (!analysis) return;
    if (!user) {
      notify('info', 'Sign in or create an account to save reports to your permanent history.');
      navigate('/login');
      return;
    }
    setSaving(true);
    try {
      const res = await apiFetch(`/api/analyses/${analysis.id}/claim`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        notify('error', data.error || 'Could not save report.');
        return;
      }
      setAnalysis(data.analysis);
      notify('success', 'Report saved to your private Analysis History.');
    } catch {
      notify('error', 'Network error while saving report.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-16 space-y-6">
        <div className="h-10 w-64 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
        <div className="h-52 bg-slate-200 dark:bg-slate-800 rounded-xl animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="h-48 bg-slate-200 dark:bg-slate-800 rounded-xl animate-pulse" />
          <div className="h-48 bg-slate-200 dark:bg-slate-800 rounded-xl animate-pulse" />
        </div>
      </div>
    );
  }

  if (error || !record) {
    return (
      <div className="max-w-[700px] mx-auto px-4 sm:px-6 py-20 text-center space-y-4">
        <ShieldAlert className="w-12 h-12 text-[#E5484D] mx-auto" />
        <h1 className="text-2xl font-bold font-display text-[#101B32] dark:text-white">Report Unavailable</h1>
        <p className="text-sm text-[#697586] dark:text-slate-300">{error || 'This analysis report could not be loaded.'}</p>
        <button
          type="button"
          onClick={() => navigate('/analyze')}
          className="px-5 py-2.5 bg-[#4263EB] text-white text-sm font-semibold rounded-lg"
        >
          Analyze an Offer
        </button>
      </div>
    );
  }

  const riskMeta = getRiskMeta(record.risk_category);
  const breakdownItems = [
    { label: 'Payment Risk', value: record.category_breakdown.payment_risk },
    { label: 'Identity & Recruiter Risk', value: record.category_breakdown.identity_risk },
    { label: 'Communication Risk', value: record.category_breakdown.communication_risk },
    { label: 'Job Authenticity Risk', value: record.category_breakdown.job_authenticity_risk },
    { label: 'Data Privacy Risk', value: record.category_breakdown.data_privacy_risk },
    { label: 'Link & Website Risk', value: record.category_breakdown.link_risk },
  ];

  return (
    <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-10 space-y-8">
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => navigate(user ? '/dashboard' : '/analyze')}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#697586] dark:text-slate-300 hover:text-[#101B32] dark:hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{user ? 'Back to Dashboard' : 'Back to Analyzer'}</span>
        </button>

        <div className="flex flex-wrap items-center gap-2.5">
          {!shareId && (!analysis?.user_id) && (
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveToAccount}
              className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#132038] text-[#101B32] dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <BookmarkCheck className="w-3.5 h-3.5 text-[#4263EB]" />}
              <span>{user ? 'Save Report' : 'Sign In to Save'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleCopyReport}
            className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#132038] text-[#101B32] dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Copy Report</span>
          </button>
          <button
            type="button"
            onClick={() => downloadAnalysisPdf(record)}
            className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#132038] text-[#101B32] dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download PDF</span>
          </button>
          <button
            type="button"
            onClick={handleShare}
            className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#132038] text-[#101B32] dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Share Safe Report</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/analyze')}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#4263EB] hover:bg-[#3651C7] text-white whitespace-nowrap shrink-0"
          >
            Analyze Another Offer
          </button>
        </div>
      </div>

      {shareId && (
        <div className="rounded-lg border border-blue-200 dark:border-blue-800/60 bg-blue-50/70 dark:bg-blue-950/30 px-4 py-3 text-xs text-[#101B32] dark:text-blue-200">
          You are viewing a privacy-safe shared risk summary. Private account information and original message content
          are omitted.
        </div>
      )}

      {/* A. Overall Risk Assessment */}
      <section className="bg-white dark:bg-[#132038] border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-4 flex flex-col items-center text-center space-y-3 lg:border-r border-slate-200 dark:border-slate-800 lg:pr-6">
            <RiskGauge score={record.risk_score} category={record.risk_category} />
            <RiskBadge category={record.risk_category} />
            <p className="text-xs text-[#697586] dark:text-slate-400">{riskMeta.description}</p>
          </div>

          <div className="lg:col-span-8 space-y-4">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#697586] dark:text-slate-400">
              <span>Mode: {record.analysis_type.replace(/_/g, ' ')}</span>
              <span aria-hidden="true">·</span>
              <span>AI Confidence: {record.confidence_level}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{new Date(record.created_at).toLocaleString()}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{record.detected_flags.length} Red Flags Detected</span>
            </div>

            <div>
              <h1 className="text-2xl font-bold font-display text-[#101B32] dark:text-white">
                {record.company_name || record.job_title
                  ? `${record.job_title || 'Recruitment Offer'}${record.company_name ? ` — ${record.company_name}` : ''}`
                  : 'Recruitment Risk Assessment'}
              </h1>
              <p className="text-sm sm:text-base text-[#101B32] dark:text-slate-200 mt-2 leading-relaxed">
                {record.ai_verdict}
              </p>
            </div>

            <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1220] p-4 flex items-start gap-3">
              <AlertTriangle className={`w-5 h-5 shrink-0 mt-0.5 ${riskMeta.textClass}`} />
              <div>
                <p className="text-xs font-semibold text-[#101B32] dark:text-white">Most Important Warning</p>
                <p className="text-sm text-[#697586] dark:text-slate-300 mt-0.5">{record.most_important_warning}</p>
              </div>
            </div>

            <p className="text-xs text-[#697586] dark:text-slate-400">
              Note: A low score does not guarantee an offer is genuine, and a high score does not independently prove
              criminal fraud. AI confidence reflects clarity of submitted text rather than probability of fraud.
            </p>
          </div>
        </div>
      </section>

      {/* C. Detected Red Flags & E. Category Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold font-display text-[#101B32] dark:text-white">
              Detected Red Flags ({record.detected_flags.length})
            </h2>
          </div>

          {record.detected_flags.length === 0 ? (
            <div className="bg-white dark:bg-[#132038] border border-slate-200 dark:border-slate-800 rounded-xl p-6 text-sm text-[#697586] dark:text-slate-300">
              No major scam indicators were identified in the submitted text. Continue verifying the recruiter and job
              requisition through official company channels before sharing personal information.
            </div>
          ) : (
            <div className="space-y-4">
              {record.detected_flags.map((flag, idx) => (
                <div
                  key={`${flag.title}-${idx}`}
                  className="bg-white dark:bg-[#132038] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-base font-semibold font-display text-[#101B32] dark:text-white">
                      {flag.title}
                    </h3>
                    <span
                      className={`text-xs font-semibold px-2 py-0.5 rounded border whitespace-nowrap ${severityStyle(
                        flag.severity
                      )}`}
                    >
                      {flag.severity}
                    </span>
                  </div>

                  <div className="rounded-lg bg-[#F7F9FC] dark:bg-[#0B1220] border border-slate-200 dark:border-slate-800 px-3.5 py-2.5 text-xs font-mono text-[#101B32] dark:text-slate-200">
                    “{flag.evidence}”
                  </div>

                  <div className="space-y-1 text-sm text-[#697586] dark:text-slate-300">
                    {flag.why_suspicious && (
                      <p>
                        <strong className="text-[#101B32] dark:text-slate-100">Why suspicious:</strong>{' '}
                        {flag.why_suspicious}
                      </p>
                    )}
                    <p>
                      <strong className="text-[#101B32] dark:text-slate-100">Potential risk:</strong> {flag.explanation}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* E. Category-wise Analysis + Positive Indicators */}
        <aside className="lg:col-span-5 space-y-6">
          <div className="bg-white dark:bg-[#132038] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <h2 className="text-lg font-bold font-display text-[#101B32] dark:text-white">Category-Wise Breakdown</h2>
            <div className="space-y-3.5">
              {breakdownItems.map((item) => {
                const barColor =
                  item.value >= 75
                    ? 'bg-[#E5484D]'
                    : item.value >= 50
                      ? 'bg-orange-600'
                      : item.value >= 25
                        ? 'bg-[#E5A000]'
                        : 'bg-[#16A36A]';
                return (
                  <div key={item.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-medium">
                      <span className="text-[#101B32] dark:text-slate-200">{item.label}</span>
                      <span className="font-mono tabular-nums text-[#697586] dark:text-slate-400">
                        {item.value}/100
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${barColor}`}
                        style={{ width: `${item.value}%`, transition: 'width 500ms ease-out' }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white dark:bg-[#132038] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
            <h2 className="text-lg font-bold font-display text-[#101B32] dark:text-white">Positive Indicators</h2>
            {record.positive_indicators.length === 0 ? (
              <p className="text-sm text-[#697586] dark:text-slate-400">
                No verified positive authenticity signals were observed in the submitted content.
              </p>
            ) : (
              <ul className="space-y-2 text-sm text-[#101B32] dark:text-slate-200">
                {record.positive_indicators.map((pos, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#16A36A] shrink-0 mt-0.5" />
                    <span>{pos}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>

      {/* F & G. Safety Recommendations & Verification Transparency */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="bg-white dark:bg-[#132038] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <h2 className="text-lg font-bold font-display text-[#101B32] dark:text-white">Safety Recommendations</h2>
          <ul className="space-y-2.5 text-sm text-[#101B32] dark:text-slate-200">
            {record.recommendations.map((rec, idx) => (
              <li key={idx} className="flex items-start gap-2.5">
                <span className="text-xs font-mono font-semibold text-[#4263EB] mt-0.5">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span>{rec}</span>
              </li>
            ))}
          </ul>

          {record.next_steps.length > 0 && (
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <h3 className="text-sm font-semibold text-[#101B32] dark:text-white">Recommended Next Steps</h3>
              <ul className="space-y-1.5 text-xs text-[#697586] dark:text-slate-300">
                {record.next_steps.map((step, idx) => (
                  <li key={idx}>• {step}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="pt-2">
            <button
              type="button"
              onClick={() => navigate('/report')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E5484D] hover:underline"
            >
              <span>Report this suspicious recruitment attempt</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>

        <section className="bg-white dark:bg-[#132038] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 text-[#4263EB]" />
            <h2 className="text-lg font-bold font-display text-[#101B32] dark:text-white">
              Evidence & Verification Transparency
            </h2>
          </div>

          <div className="space-y-3 text-xs text-[#697586] dark:text-slate-300">
            {record.verification_notes?.extracted_from_message?.length > 0 && (
              <div>
                <p className="font-semibold text-[#101B32] dark:text-slate-100 mb-1">Extracted From Message</p>
                <ul className="space-y-1">
                  {record.verification_notes.extracted_from_message.map((item, i) => (
                    <li key={i}>• {item}</li>
                  ))}
                </ul>
              </div>
            )}

            {record.verification_notes?.independently_checked?.length > 0 && (
              <div>
                <p className="font-semibold text-[#101B32] dark:text-slate-100 mb-1">Technical Domain Checks</p>
                <ul className="space-y-1">
                  {record.verification_notes.independently_checked.map((item, i) => (
                    <li key={i}>• {item}</li>
                  ))}
                </ul>
              </div>
            )}

            <div>
              <p className="font-semibold text-[#101B32] dark:text-slate-100 mb-1">Could Not Be Verified</p>
              <ul className="space-y-1">
                {(record.verification_notes?.could_not_be_verified || record.limitations).map((item, i) => (
                  <li key={i}>• {item}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
