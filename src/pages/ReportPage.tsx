import React, { useState } from 'react';
import { Flag, CheckCircle2, Lock, AlertCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';

const SCAM_CATEGORIES = [
  'Registration / Application Fee Scam',
  'Fake Internship Offer',
  'Fake Offer Letter / Impersonation',
  'Work-From-Home / Telegram Task Scam',
  'OTP / Banking / Identity Theft Attempt',
  'Fake HR Email / Phishing Link',
  'Training / Certification Fee Trap',
  'Other Recruitment Fraud',
];

export const ReportPage: React.FC = () => {
  const { apiFetch, notify, user } = useApp();
  const [companyName, setCompanyName] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [recruiterContact, setRecruiterContact] = useState('');
  const [scamCategory, setScamCategory] = useState(SCAM_CATEGORIES[0]);
  const [description, setDescription] = useState('');
  const [evidence, setEvidence] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!consentAccepted) {
      setErrorMsg('Please confirm the privacy and moderation consent notice before submitting.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company_name: companyName,
          job_title: jobTitle,
          website_url: websiteUrl,
          recruiter_contact: recruiterContact,
          scam_category: scamCategory,
          description,
          evidence,
          is_anonymous: isAnonymous,
          consent_accepted: consentAccepted,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not submit scam report.');
        return;
      }
      setSubmittedId(data.report.id);
      notify('success', 'Scam report submitted securely for moderation review.');
      setCompanyName('');
      setJobTitle('');
      setWebsiteUrl('');
      setRecruiterContact('');
      setDescription('');
      setEvidence('');
    } catch {
      setErrorMsg('Network error while submitting report.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedId) {
    return (
      <div className="max-w-[700px] mx-auto px-4 sm:px-6 py-16">
        <div className="bg-white dark:bg-[#132038] border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center space-y-4">
          <CheckCircle2 className="w-12 h-12 text-[#16A36A] mx-auto" />
          <h1 className="text-2xl font-bold font-display text-[#101B32] dark:text-white">
            Report Submitted Securely
          </h1>
          <p className="text-sm text-[#697586] dark:text-slate-300 leading-relaxed">
            Your report (<span className="font-mono text-xs">{submittedId.slice(0, 8)}</span>) has been queued for
            moderation review. Unverified accusations are never published publicly.
          </p>
          <button
            type="button"
            onClick={() => setSubmittedId(null)}
            className="px-5 py-2.5 bg-[#4263EB] text-white text-sm font-semibold rounded-lg"
          >
            Submit Another Report
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[820px] mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div>
        <h1 className="text-3xl font-bold font-display text-[#101B32] dark:text-white tracking-tight">
          Report a Recruitment Scam
        </h1>
        <p className="text-base text-[#697586] dark:text-slate-300 mt-2">
          Help document suspicious job postings and fraudulent recruiters. Reports are stored privately for moderation
          review and never published as unverified public accusations.
        </p>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-sm text-[#E5484D] dark:text-rose-300 flex items-start gap-2.5"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-[#132038] border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 space-y-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="rep-company" className="block text-xs font-semibold text-[#101B32] dark:text-slate-200 mb-1.5">
              Company or Sender Name *
            </label>
            <input
              id="rep-company"
              type="text"
              required
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="e.g. Acme Tech Careers"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1220] px-3.5 py-2.5 text-sm text-[#101B32] dark:text-white focus:outline-2 focus:outline-[#4263EB]"
            />
          </div>
          <div>
            <label htmlFor="rep-title" className="block text-xs font-semibold text-[#101B32] dark:text-slate-200 mb-1.5">
              Job or Internship Title *
            </label>
            <input
              id="rep-title"
              type="text"
              required
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              placeholder="e.g. Remote Data Entry / Web Intern"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1220] px-3.5 py-2.5 text-sm text-[#101B32] dark:text-white focus:outline-2 focus:outline-[#4263EB]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="rep-url" className="block text-xs font-semibold text-[#101B32] dark:text-slate-200 mb-1.5">
              Website or URL (Optional)
            </label>
            <input
              id="rep-url"
              type="text"
              value={websiteUrl}
              onChange={(e) => setWebsiteUrl(e.target.value)}
              placeholder="https://example-careers.com"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1220] px-3.5 py-2.5 text-sm text-[#101B32] dark:text-white focus:outline-2 focus:outline-[#4263EB]"
            />
          </div>
          <div>
            <label htmlFor="rep-contact" className="block text-xs font-semibold text-[#101B32] dark:text-slate-200 mb-1.5">
              Recruiter Contact Info (Optional)
            </label>
            <input
              id="rep-contact"
              type="text"
              value={recruiterContact}
              onChange={(e) => setRecruiterContact(e.target.value)}
              placeholder="Email or handle used"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1220] px-3.5 py-2.5 text-sm text-[#101B32] dark:text-white focus:outline-2 focus:outline-[#4263EB]"
            />
          </div>
        </div>

        <div>
          <label htmlFor="rep-category" className="block text-xs font-semibold text-[#101B32] dark:text-slate-200 mb-1.5">
            Scam Category *
          </label>
          <select
            id="rep-category"
            value={scamCategory}
            onChange={(e) => setScamCategory(e.target.value)}
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1220] px-3.5 py-2.5 text-sm text-[#101B32] dark:text-white focus:outline-2 focus:outline-[#4263EB]"
          >
            {SCAM_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="rep-desc" className="block text-xs font-semibold text-[#101B32] dark:text-slate-200 mb-1.5">
            Description of What Happened *
          </label>
          <textarea
            id="rep-desc"
            required
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe how you were contacted, what was promised, and what red flags or payment requests occurred..."
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1220] px-3.5 py-2.5 text-sm text-[#101B32] dark:text-white focus:outline-2 focus:outline-[#4263EB]"
          />
        </div>

        <div>
          <label htmlFor="rep-evidence" className="block text-xs font-semibold text-[#101B32] dark:text-slate-200 mb-1.5">
            Copied Message or Evidence Text (Optional)
          </label>
          <textarea
            id="rep-evidence"
            rows={3}
            value={evidence}
            onChange={(e) => setEvidence(e.target.value)}
            placeholder="Paste relevant snippets from the offer email or chat..."
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1220] px-3.5 py-2.5 text-sm text-[#101B32] dark:text-white focus:outline-2 focus:outline-[#4263EB]"
          />
        </div>

        <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
          {user && (
            <label className="flex items-start gap-2.5 text-xs text-[#101B32] dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={isAnonymous}
                onChange={(e) => setIsAnonymous(e.target.checked)}
                className="mt-0.5 rounded border-slate-300 text-[#4263EB]"
              />
              <span>Submit anonymously (do not link my account ID to this report record).</span>
            </label>
          )}

          <label className="flex items-start gap-2.5 text-xs text-[#697586] dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={consentAccepted}
              onChange={(e) => setConsentAccepted(e.target.checked)}
              className="mt-0.5 rounded border-slate-300 text-[#4263EB]"
            />
            <span>
              I confirm this submission is truthful to the best of my knowledge and consent to ScamShield AI storing this
              report securely for internal moderation review without public disclosure.
            </span>
          </label>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
          <p className="inline-flex items-center gap-1.5 text-xs text-[#697586] dark:text-slate-400">
            <Lock className="w-3.5 h-3.5" />
            <span>For financial loss, also report immediately to cybercrime.gov.in or helpline 1930.</span>
          </p>
          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-3 bg-[#4263EB] hover:bg-[#3651C7] disabled:opacity-60 text-white text-sm font-semibold rounded-lg inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
          >
            <Flag className="w-4 h-4" />
            <span>{submitting ? 'Submitting...' : 'Submit Report'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
