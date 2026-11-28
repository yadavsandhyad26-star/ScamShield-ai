import React, { useState } from 'react';
import {
  ShieldCheck,
  ArrowRight,
  Lock,
  FileSearch,
  AlertTriangle,
  BadgeIndianRupee,
  UserX,
  MailWarning,
  ShieldAlert,
  History,
  CheckCircle2,
  ChevronRight,
  Loader2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { RiskGauge, RiskBadge } from '../components/RiskGauge';
import { parseResponseJsonSafely, formatClientFetchError } from '../utils/apiResponse';
import type { AnalysisRecord } from '../types';

export const LandingPage: React.FC = () => {
  const { navigate, apiFetch, notify, rememberGuestAnalysis } = useApp();
  const [quickText, setQuickText] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [imgError, setImgError] = useState(false);

  const handleQuickAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickText.trim();
    if (trimmed.length < 25) {
      notify('error', 'Please paste at least 25 characters of the job offer or message to analyze.');
      return;
    }

    setAnalyzing(true);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 45000);
    try {
      const res = await apiFetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          content: trimmed,
          input_type: 'TEXT',
          analysis_type: 'AUTOMATIC',
          job_details: {},
        }),
      });
      const parsed = await parseResponseJsonSafely<{ analysis: AnalysisRecord }>(res);
      if (!parsed.ok || !parsed.data?.analysis) {
        notify('error', parsed.errorMessage || 'Unable to complete analysis.');
        if (parsed.code === 'GUEST_LIMIT_REACHED') {
          navigate('/signup');
        }
        return;
      }
      rememberGuestAnalysis(parsed.data.analysis);
      notify('success', 'Risk assessment completed.');
      navigate(`/results/${parsed.data.analysis.id}`);
    } catch (err) {
      notify('error', formatClientFetchError(err));
    } finally {
      clearTimeout(timeoutId);
      setAnalyzing(false);
    }
  };

  const features = [
    {
      title: 'AI-Powered Scam Detection',
      desc: 'Examines offer letters, WhatsApp texts, and emails across financial, behavioral, and linguistic fraud dimensions.',
      icon: FileSearch,
      wide: true,
    },
    {
      title: 'Transparent Risk Score (0–100)',
      desc: 'Deterministic Low, Moderate, High, and Critical risk tiers weighted by indicator severity.',
      icon: ShieldAlert,
      wide: false,
    },
    {
      title: 'Payment Scam Detection',
      desc: 'Flags registration charges, security deposits, training fees, and personal UPI collection demands.',
      icon: BadgeIndianRupee,
      wide: false,
    },
    {
      title: 'Recruiter Red Flag Detection',
      desc: 'Detects free webmail spoofing, lookalike domains, and off-platform Telegram or WhatsApp coercion.',
      icon: UserX,
      wide: false,
    },
    {
      title: 'Phishing & Data Theft Detection',
      desc: 'Catches premature requests for Aadhaar, PAN, OTPs, banking credentials, or suspicious URLs.',
      icon: MailWarning,
      wide: false,
    },
    {
      title: 'Suspicious Pattern Identification',
      desc: 'Highlights exact quoted phrases from the message alongside clear explanations of why each claim poses a risk.',
      icon: AlertTriangle,
      wide: true,
    },
    {
      title: 'Analysis History & PDF Export',
      desc: 'Save past assessments privately to your dashboard and export structured PDF reports for reference.',
      icon: History,
      wide: false,
    },
    {
      title: 'Actionable Safety Recommendations',
      desc: 'Receive tailored verification checklists and immediate protective steps for every analyzed message.',
      icon: CheckCircle2,
      wide: false,
    },
  ];

  const scamVectors = [
    'Fake internship opportunities',
    'Registration fee scams',
    'Fake placement offers',
    'Fraudulent HR representatives',
    'Work-from-home task scams',
    'Forged PDF offer letters',
    'Aadhaar & PAN identity theft',
    'Training & certification fee traps',
  ];

  const preventionTips = [
    {
      title: 'Never pay to get hired',
      body: 'Legitimate companies fund their own hiring, laptops, and onboarding checks. Treat any registration or security deposit request as a red flag.',
    },
    {
      title: 'Inspect the sender domain carefully',
      body: 'Enterprise recruiters write from official corporate domains. Be cautious of @gmail.com senders or lookalike domains using extra hyphens.',
    },
    {
      title: 'Protect Aadhaar, PAN, and OTPs',
      body: 'Formal tax and KYC documents belong strictly to post-offer onboarding—never pre-interview WhatsApp chats or unverified forms.',
    },
    {
      title: 'Verify directly on official career portals',
      body: 'Navigate manually to the employer’s official careers page rather than relying on links inside unsolicited messages.',
    },
  ];

  return (
    <div>
      {/* Hero Section */}
      <section className="bg-white dark:bg-[#0E1729] border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
              <div className="space-y-5">
                <p className="text-sm font-semibold text-[#4263EB] dark:text-blue-400 tracking-wide">
                  ScamShield AI · Your Career Deserves a Safe Start
                </p>
                <h1 className="text-4xl sm:text-5xl font-bold font-display tracking-tight text-[#101B32] dark:text-white leading-[1.12] text-balance max-w-2xl">
                  That Dream Job Could Be a Scam. Check Before You Trust.
                </h1>
                <p className="text-base sm:text-lg text-[#697586] dark:text-slate-300 leading-relaxed max-w-xl">
                  Analyze suspicious job offers, internship messages, and recruiter communications with AI. Identify
                  red flags, understand your risk, and protect your career.
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => navigate('/analyze')}
                    className="px-6 py-3 bg-[#4263EB] hover:bg-[#3651C7] text-white text-sm font-semibold rounded-lg inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>Analyze a Message</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/#how-it-works')}
                    className="px-6 py-3 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-[#101B32] dark:text-slate-100 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    Learn How It Works
                  </button>
                </div>
              </div>

              {/* Quick Analysis Card */}
              <form
                onSubmit={handleQuickAnalyze}
                className="bg-[#F7F9FC] dark:bg-[#132038] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3"
              >
                <div className="flex items-center justify-between gap-4">
                  <label
                    htmlFor="quick-scan-input"
                    className="text-sm font-semibold text-[#101B32] dark:text-white"
                  >
                    Quick Offer Check
                  </label>
                  <span className="text-xs text-[#697586] dark:text-slate-400">
                    Paste email, WhatsApp, or LinkedIn text
                  </span>
                </div>
                <textarea
                  id="quick-scan-input"
                  rows={4}
                  value={quickText}
                  onChange={(e) => setQuickText(e.target.value)}
                  placeholder="Paste a suspicious job offer, internship message, or recruiter email here..."
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1220] px-3.5 py-2.5 text-sm text-[#101B32] dark:text-slate-100 placeholder:text-slate-400 focus:outline-2 focus:outline-[#4263EB] resize-y"
                />
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="inline-flex items-center gap-1.5 text-xs text-[#697586] dark:text-slate-400">
                    <Lock className="w-3.5 h-3.5 shrink-0" />
                    <span>Submitted text is treated as untrusted data and never published publicly.</span>
                  </p>
                  <button
                    type="submit"
                    disabled={analyzing}
                    className="px-5 py-2.5 bg-[#101B32] dark:bg-[#4263EB] hover:bg-[#1E2E52] dark:hover:bg-[#3651C7] disabled:opacity-60 text-white text-sm font-semibold rounded-lg inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
                  >
                    {analyzing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Analyzing...</span>
                      </>
                    ) : (
                      <span>Analyze Now</span>
                    )}
                  </button>
                </div>
              </form>
            </div>

            {/* Hero Visual */}
            <div className="lg:col-span-5 flex">
              <div className="w-full rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-[#101B32] flex flex-col">
                {!imgError ? (
                  <img
                    src="/src/assets/images/hero_security_shield_1795531128651.jpg"
                    alt="ScamShield AI cybersecurity shield inspecting employment documents"
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                    className="w-full h-64 lg:h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-64 lg:h-full flex flex-col items-center justify-center p-8 text-center text-white bg-gradient-to-br from-[#101B32] to-[#1D2E54]">
                    <ShieldCheck className="w-16 h-16 text-[#4263EB] mb-4" />
                    <p className="text-base font-semibold">Employment Fraud Protection</p>
                    <p className="text-xs text-slate-300 mt-1 max-w-xs">
                      Multi-dimensional inspection of job offers, recruiter domains, and payment demands.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 1: How It Works */}
      <section id="how-it-works" className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16">
        <div className="max-w-2xl mb-10">
          <h2 className="text-2xl sm:text-3xl font-bold font-display text-[#101B32] dark:text-white tracking-tight">
            How It Works
          </h2>
          <p className="text-base text-[#697586] dark:text-slate-300 mt-2">
            Inspect any recruitment communication in three structured steps before sending money or identity documents.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              step: '01. Submit',
              title: 'Share the offer or message',
              body: 'Paste a WhatsApp text, HR email, LinkedIn message, or upload a PDF or DOCX offer letter up to 5 MB.',
            },
            {
              step: '02. Analyze',
              title: 'Multi-factor AI inspection',
              body: 'Our AI checks payment requests, recruiter email domains, urgency cues, privacy risks, and unrealistic promises.',
            },
            {
              step: '03. Protect',
              title: 'Act on clear evidence',
              body: 'Receive a 0–100 risk score, highlighted suspicious phrases, verification gaps, and a downloadable PDF report.',
            },
          ].map((item) => (
            <div
              key={item.step}
              className="bg-white dark:bg-[#132038] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-2.5"
            >
              <p className="text-xs font-semibold font-mono text-[#4263EB] dark:text-blue-400">{item.step}</p>
              <h3 className="text-lg font-semibold font-display text-[#101B32] dark:text-white">{item.title}</h3>
              <p className="text-sm text-[#697586] dark:text-slate-300 leading-relaxed">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Section 2: Key Features (Asymmetric Bento) */}
      <section id="features" className="bg-white dark:bg-[#0E1729] border-y border-slate-200 dark:border-slate-800">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16">
          <div className="max-w-2xl mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold font-display text-[#101B32] dark:text-white tracking-tight">
              Comprehensive Fraud Detection Capabilities
            </h2>
            <p className="text-base text-[#697586] dark:text-slate-300 mt-2">
              Designed specifically for college students, fresh graduates, freelancers, and experienced job seekers.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {features.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className={`${
                    feat.wide ? 'lg:col-span-2' : 'lg:col-span-1'
                  } bg-[#F7F9FC] dark:bg-[#132038] border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between gap-4`}
                >
                  <div className="w-9 h-9 rounded-lg bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 inline-flex items-center justify-center text-[#4263EB] dark:text-blue-400">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold font-display text-[#101B32] dark:text-white">
                      {feat.title}
                    </h3>
                    <p className="text-sm text-[#697586] dark:text-slate-300 mt-1.5 leading-relaxed">{feat.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 3: Why ScamShield AI? */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-4">
            <h2 className="text-2xl sm:text-3xl font-bold font-display text-[#101B32] dark:text-white tracking-tight">
              Why ScamShield AI?
            </h2>
            <p className="text-base text-[#697586] dark:text-slate-300 leading-relaxed">
              Every hiring season, students and job seekers across India and worldwide encounter sophisticated schemes
              disguised as career breakthroughs. Identifying subtle warning signs early prevents financial loss and
              identity theft.
            </p>
            <button
              type="button"
              onClick={() => navigate('/learn')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#4263EB] dark:text-blue-400 hover:underline pt-1"
            >
              <span>Explore the Scam Awareness Hub</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {scamVectors.map((vector, idx) => (
              <div
                key={vector}
                className="bg-white dark:bg-[#132038] border border-slate-200 dark:border-slate-800 rounded-lg px-4 py-3.5 flex items-center gap-3"
              >
                <span className="text-xs font-mono font-semibold text-[#7950F2] dark:text-violet-400 tabular-nums">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span className="text-sm font-medium text-[#101B32] dark:text-slate-100">{vector}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 4: Risk Assessment Preview (Clearly labeled Demonstration) */}
      <section className="bg-white dark:bg-[#0E1729] border-y border-slate-200 dark:border-slate-800">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-semibold tracking-wide text-[#7950F2] dark:text-violet-400 mb-1.5">
                Interactive Demonstration Preview · Illustrative Example Only
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold font-display text-[#101B32] dark:text-white tracking-tight">
                See What an Analysis Report Looks Like
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/analyze')}
              className="px-4 py-2.5 text-sm font-semibold bg-[#4263EB] hover:bg-[#3651C7] text-white rounded-lg inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors"
            >
              <span>Test Your Own Offer</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="bg-[#F7F9FC] dark:bg-[#132038] border border-slate-200 dark:border-slate-800 rounded-xl p-6 lg:p-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-4 flex flex-col items-center text-center space-y-3 pb-6 lg:pb-0 lg:border-r border-slate-200 dark:border-slate-700/80">
                <RiskGauge score={86} category="CRITICAL" size={156} />
                <RiskBadge category="CRITICAL" />
                <p className="text-xs text-[#697586] dark:text-slate-400 max-w-xs">
                  Demonstration preview of a fictional advance-fee internship offer—not a real verified investigation.
                </p>
              </div>

              <div className="lg:col-span-8 space-y-5">
                <div>
                  <h3 className="text-base font-semibold font-display text-[#101B32] dark:text-white">
                    Sample AI Verdict
                  </h3>
                  <p className="text-sm text-[#697586] dark:text-slate-300 mt-1 leading-relaxed">
                    This illustrative internship message contains severe recruitment fraud indicators: an upfront
                    refundable portal deposit via personal UPI, guaranteed selection without an interview, and a 4-hour
                    payment deadline.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-2">
                    <p className="text-xs font-semibold text-[#E5484D] dark:text-rose-400">Detected Red Flags (Sample)</p>
                    <ul className="text-xs text-[#101B32] dark:text-slate-200 space-y-1.5">
                      <li>• Critical: Advance Rs. 1,500 UPI registration deposit</li>
                      <li>• High: Direct selection promised with zero interview</li>
                      <li>• High: Sender uses free @gmail.com HR address</li>
                    </ul>
                  </div>

                  <div className="bg-white dark:bg-[#0B1220] border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-2">
                    <p className="text-xs font-semibold text-[#16A36A] dark:text-emerald-400">
                      Safety Recommendations (Sample)
                    </p>
                    <ul className="text-xs text-[#101B32] dark:text-slate-200 space-y-1.5">
                      <li>• Do not transfer money or scan payment QR codes</li>
                      <li>• Verify openings directly on the official careers portal</li>
                      <li>• Preserve chat screenshots before blocking the sender</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 5: Awareness Tips */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold font-display text-[#101B32] dark:text-white tracking-tight">
              Essential Scam Prevention Tips
            </h2>
            <p className="text-base text-[#697586] dark:text-slate-300 mt-1.5">
              Practical rules to keep in mind during campus placements and off-campus job searches.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/learn')}
            className="text-sm font-semibold text-[#4263EB] dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
          >
            Read all 10 guides →
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {preventionTips.map((tip) => (
            <div
              key={tip.title}
              className="bg-white dark:bg-[#132038] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2"
            >
              <h3 className="text-sm font-semibold font-display text-[#101B32] dark:text-white">{tip.title}</h3>
              <p className="text-xs text-[#697586] dark:text-slate-300 leading-relaxed">{tip.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Section 6: Final CTA */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 pb-20">
        <div className="bg-[#101B32] dark:bg-[#152442] text-white rounded-2xl p-8 sm:p-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <h2 className="text-2xl sm:text-3xl font-bold font-display tracking-tight text-balance">
              Don't Let a Fake Opportunity Cost You Your Future.
            </h2>
            <p className="text-sm sm:text-base text-slate-300">
              Run an instant AI check on any job email, internship invite, or PDF offer letter before taking the next step.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/analyze')}
            className="px-6 py-3.5 bg-[#4263EB] hover:bg-[#5372F0] text-white text-sm font-semibold rounded-lg inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <span>Check an Offer for Free</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>
    </div>
  );
};
