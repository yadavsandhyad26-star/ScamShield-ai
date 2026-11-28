import React, { useEffect, useState } from 'react';
import { Search, BookOpen, CheckCircle2, XCircle, X, ShieldCheck } from 'lucide-react';
import type { AwarenessArticle } from '../types';

const FAQ_ITEMS = [
  {
    q: 'How accurate is ScamShield AI risk scoring?',
    a: 'ScamShield AI evaluates submitted text against known recruitment fraud patterns including advance-fee demands, free webmail impersonation, premature KYC requests, and pressure tactics. While highly effective at catching common scam signals, no automated score guarantees authenticity or proves legal guilt.',
  },
  {
    q: 'Does a Low Risk score mean the job offer is 100% legitimate?',
    a: 'No. A Low Risk score means no obvious scam indicators were present in the text you submitted. Sophisticated impersonators can write clean messages, so always verify the company domain, recruiter identity, and job requisition on the employer’s official careers site.',
  },
  {
    q: 'What happens to the offer letters and messages I upload?',
    a: 'Uploaded PDF, DOCX, and TXT files are parsed in server memory solely to extract text for analysis and are not stored as permanent files on disk. Signed-in users can delete saved analysis records from their History at any time.',
  },
  {
    q: 'Why do scammers target college students and fresh graduates in India?',
    a: 'Urgency around mandatory college internships, campus placements, and off-campus entry-level hiring makes fresh graduates receptive to fast-track offers, refundable security deposits, and fake certification programs.',
  },
];

export const LearnPage: React.FC = () => {
  const [articles, setArticles] = useState<AwarenessArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [activeArticle, setActiveArticle] = useState<AwarenessArticle | null>(null);
  const [selectedQuizOption, setSelectedQuizOption] = useState<number | null>(null);
  const [imgErr1, setImgErr1] = useState(false);
  const [imgErr2, setImgErr2] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/awareness')
      .then((res) => res.json())
      .then((data) => {
        if (active) setArticles(data.articles || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const categories = ['All', ...Array.from(new Set(articles.map((a) => a.category)))];

  const filtered = articles.filter((a) => {
    if (category !== 'All' && a.category !== category) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        a.title.toLowerCase().includes(q) ||
        a.summary.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const openArticle = (article: AwarenessArticle) => {
    setActiveArticle(article);
    setSelectedQuizOption(null);
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 space-y-12">
      {/* Header & Featured Visuals */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-6 space-y-4">
          <p className="text-xs font-semibold text-[#4263EB] dark:text-blue-400 tracking-wide">
            Education & Prevention
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold font-display text-[#101B32] dark:text-white tracking-tight">
            Scam Awareness Hub
          </h1>
          <p className="text-base text-[#697586] dark:text-slate-300 leading-relaxed">
            Practical guides, realistic examples, warning signs, and quick quizzes designed for college students,
            internship seekers, and working professionals.
          </p>

          <div className="relative max-w-md pt-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 translate-y-[-10%]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search guides (e.g. Aadhaar, WhatsApp, UPI, offer letter)..."
              className="w-full pl-10 pr-4 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#132038] text-[#101B32] dark:text-white focus:outline-2 focus:outline-[#4263EB]"
            />
          </div>
        </div>

        <div className="lg:col-span-6 grid grid-cols-2 gap-4">
          <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-[#101B32] aspect-[4/3]">
            {!imgErr1 ? (
              <img
                src="/src/assets/images/awareness_phishing_guide_1795531128960.jpg"
                alt="Phishing email verification guide illustration"
                referrerPolicy="no-referrer"
                onError={() => setImgErr1(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center p-4 text-center text-white text-xs">
                Email & Message Inspection
              </div>
            )}
          </div>
          <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-[#132038] aspect-[4/3]">
            {!imgErr2 ? (
              <img
                src="/src/assets/images/awareness_offer_audit_1795531129237.jpg"
                alt="Offer letter audit inspection illustration"
                referrerPolicy="no-referrer"
                onError={() => setImgErr2(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center p-4 text-center text-xs">
                Offer Letter Audit
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-white dark:bg-[#132038] border border-slate-200 dark:border-slate-800 rounded-lg w-fit">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              category === cat
                ? 'bg-[#4263EB] text-white'
                : 'text-[#697586] dark:text-slate-300 hover:text-[#101B32] dark:hover:text-white'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Articles Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-52 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white dark:bg-[#132038] border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center text-sm text-[#697586] dark:text-slate-300">
          No articles match your search.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((article) => (
            <article
              key={article.id}
              className="bg-white dark:bg-[#132038] border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between gap-4 hover:border-[#4263EB]/60 transition-colors"
            >
              <div className="space-y-2.5">
                <div className="flex items-center gap-2 text-xs text-[#697586] dark:text-slate-400">
                  <span className="font-medium text-[#4263EB] dark:text-blue-400">{article.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{article.read_time}</span>
                </div>
                <h2 className="text-lg font-bold font-display text-[#101B32] dark:text-white leading-snug">
                  {article.title}
                </h2>
                <p className="text-sm text-[#697586] dark:text-slate-300 leading-relaxed">{article.summary}</p>
              </div>

              <button
                type="button"
                onClick={() => openArticle(article)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4263EB] dark:text-blue-400 hover:underline w-fit"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Read Guide & Take Quiz</span>
              </button>
            </article>
          ))}
        </div>
      )}

      {/* FAQ Section */}
      <section id="faq" className="pt-6 border-t border-slate-200 dark:border-slate-800 space-y-6">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-bold font-display text-[#101B32] dark:text-white">
            Frequently Asked Questions
          </h2>
          <p className="text-sm text-[#697586] dark:text-slate-300 mt-1">
            Answers about recruitment scams, risk score interpretation, AI accuracy, and privacy.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {FAQ_ITEMS.map((item) => (
            <div
              key={item.q}
              className="bg-white dark:bg-[#132038] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-2"
            >
              <h3 className="text-base font-semibold font-display text-[#101B32] dark:text-white">{item.q}</h3>
              <p className="text-sm text-[#697586] dark:text-slate-300 leading-relaxed">{item.a}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Article Reader & Quiz Modal */}
      {activeArticle && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="article-modal-title"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="bg-white dark:bg-[#132038] border border-slate-200 dark:border-slate-800 rounded-2xl max-w-2xl w-full max-h-[88vh] overflow-y-auto p-6 sm:p-8 space-y-6">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs text-[#4263EB] dark:text-blue-400 font-semibold">
                  {activeArticle.category} · {activeArticle.read_time}
                </p>
                <h2
                  id="article-modal-title"
                  className="text-xl sm:text-2xl font-bold font-display text-[#101B32] dark:text-white"
                >
                  {activeArticle.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveArticle(null)}
                aria-label="Close guide"
                className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 inline-flex items-center justify-center text-[#697586] hover:text-[#101B32] dark:hover:text-white shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-sm text-[#101B32] dark:text-slate-200 leading-relaxed">
              {activeArticle.content.map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>

            <div className="rounded-lg bg-[#F7F9FC] dark:bg-[#0B1220] border border-slate-200 dark:border-slate-800 p-4 text-xs text-[#697586] dark:text-slate-300">
              {activeArticle.example_scam}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-[#E5484D]">Warning Signs</h3>
                <ul className="space-y-1.5 text-xs text-[#697586] dark:text-slate-300">
                  {activeArticle.warning_signs.map((w, i) => (
                    <li key={i}>• {w}</li>
                  ))}
                </ul>
              </div>
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-[#16A36A]">Prevention Tips</h3>
                <ul className="space-y-1.5 text-xs text-[#697586] dark:text-slate-300">
                  {activeArticle.prevention_tips.map((p, i) => (
                    <li key={i}>• {p}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Interactive Quiz */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#4263EB]" />
                <h3 className="text-sm font-bold font-display text-[#101B32] dark:text-white">Quick Knowledge Check</h3>
              </div>
              <p className="text-sm font-medium text-[#101B32] dark:text-slate-100">{activeArticle.quiz.question}</p>
              <div className="space-y-2">
                {activeArticle.quiz.options.map((opt, idx) => {
                  const chosen = selectedQuizOption === idx;
                  const isCorrect = idx === activeArticle.quiz.correct_index;
                  let style =
                    'border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1220] text-[#101B32] dark:text-slate-200';
                  if (selectedQuizOption !== null) {
                    if (isCorrect) {
                      style =
                        'border-[#16A36A] bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200';
                    } else if (chosen) {
                      style = 'border-[#E5484D] bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200';
                    }
                  }
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setSelectedQuizOption(idx)}
                      className={`w-full text-left px-3.5 py-2.5 rounded-lg border text-xs font-medium flex items-center justify-between gap-2 transition-colors ${style}`}
                    >
                      <span>{opt}</span>
                      {selectedQuizOption !== null && isCorrect && (
                        <CheckCircle2 className="w-4 h-4 text-[#16A36A] shrink-0" />
                      )}
                      {selectedQuizOption !== null && chosen && !isCorrect && (
                        <XCircle className="w-4 h-4 text-[#E5484D] shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {selectedQuizOption !== null && (
                <p className="text-xs text-[#697586] dark:text-slate-300 bg-[#F7F9FC] dark:bg-[#0B1220] rounded-lg p-3 border border-slate-200 dark:border-slate-800">
                  {activeArticle.quiz.explanation}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
