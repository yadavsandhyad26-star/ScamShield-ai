import React, { useState } from 'react';
import { ShieldCheck, Send, CheckCircle2, AlertCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const AboutPage: React.FC = () => {
  const { navigate } = useApp();

  return (
    <div className="max-w-[920px] mx-auto px-4 sm:px-6 py-12 space-y-10">
      <div className="space-y-3">
        <p className="text-xs font-semibold text-[#4263EB] dark:text-blue-400">About ScamShield AI</p>
        <h1 className="text-3xl sm:text-4xl font-bold font-display text-[#101B32] dark:text-white tracking-tight">
          Your Career Deserves a Safe Start.
        </h1>
        <p className="text-base text-[#697586] dark:text-slate-300 leading-relaxed">
          ScamShield AI is built to help college students, fresh graduates, internship seekers, freelancers, and
          working professionals spot recruitment fraud before losing money, sensitive documents, or peace of mind.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-[#132038] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-2.5">
          <h2 className="text-lg font-bold font-display text-[#101B32] dark:text-white">Why We Built This</h2>
          <p className="text-sm text-[#697586] dark:text-slate-300 leading-relaxed">
            Across India and global remote job markets, scammers routinely impersonate recognized employers, send forged
            internship offer letters, and demand refundable deposits or Aadhaar/PAN details prior to interviews. We
            combine transparent AI pattern analysis with clear education so candidates can pause and verify.
          </p>
        </div>

        <div className="bg-white dark:bg-[#132038] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-2.5">
          <h2 className="text-lg font-bold font-display text-[#101B32] dark:text-white">Honest & Transparent AI</h2>
          <p className="text-sm text-[#697586] dark:text-slate-300 leading-relaxed">
            ScamShield AI explains every risk score using quoted evidence from your submitted text and clearly separates
            what was technically checked (such as domain or webmail signals) from what could not be verified. We never
            claim legal certainty or fake external verification.
          </p>
        </div>
      </div>

      <div className="bg-[#101B32] dark:bg-[#152442] text-white rounded-xl p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-xl font-bold font-display">Have a suspicious offer right now?</h2>
          <p className="text-sm text-slate-300">Run a free risk check before replying or making any payment.</p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/analyze')}
          className="px-5 py-2.5 bg-[#4263EB] hover:bg-[#5372F0] text-white text-sm font-semibold rounded-lg whitespace-nowrap shrink-0"
        >
          Open AI Analyzer
        </button>
      </div>
    </div>
  );
};

export const ContactPage: React.FC = () => {
  const { notify } = useApp();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, subject, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not send message.');
        return;
      }
      setSent(true);
      notify('success', 'Inquiry submitted successfully.');
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch {
      setError('Network error while sending message.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[960px] mx-auto px-4 sm:px-6 py-12 space-y-10">
      <div>
        <h1 className="text-3xl font-bold font-display text-[#101B32] dark:text-white tracking-tight">
          Contact & Help Center
        </h1>
        <p className="text-base text-[#697586] dark:text-slate-300 mt-2">
          Questions about a risk report, privacy, or feedback on ScamShield AI? Send us a message below.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 bg-white dark:bg-[#132038] border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8">
          {sent ? (
            <div className="text-center py-8 space-y-3">
              <CheckCircle2 className="w-10 h-10 text-[#16A36A] mx-auto" />
              <h2 className="text-lg font-bold font-display text-[#101B32] dark:text-white">Message Received</h2>
              <p className="text-sm text-[#697586] dark:text-slate-300">
                Thank you for reaching out. Your inquiry has been logged securely for review.
              </p>
              <button
                type="button"
                onClick={() => setSent(false)}
                className="px-4 py-2 text-xs font-semibold bg-[#4263EB] text-white rounded-lg"
              >
                Send Another Inquiry
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-3.5 py-2.5 text-xs text-[#E5484D] flex items-start gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="ct-name" className="block text-xs font-semibold text-[#101B32] dark:text-slate-200 mb-1">
                    Name *
                  </label>
                  <input
                    id="ct-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1220] px-3.5 py-2.5 text-sm text-[#101B32] dark:text-white"
                  />
                </div>
                <div>
                  <label htmlFor="ct-email" className="block text-xs font-semibold text-[#101B32] dark:text-slate-200 mb-1">
                    Email *
                  </label>
                  <input
                    id="ct-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1220] px-3.5 py-2.5 text-sm text-[#101B32] dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="ct-subject" className="block text-xs font-semibold text-[#101B32] dark:text-slate-200 mb-1">
                  Subject *
                </label>
                <input
                  id="ct-subject"
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1220] px-3.5 py-2.5 text-sm text-[#101B32] dark:text-white"
                />
              </div>

              <div>
                <label htmlFor="ct-msg" className="block text-xs font-semibold text-[#101B32] dark:text-slate-200 mb-1">
                  Message *
                </label>
                <textarea
                  id="ct-msg"
                  rows={5}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1220] px-3.5 py-2.5 text-sm text-[#101B32] dark:text-white"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2.5 bg-[#4263EB] hover:bg-[#3651C7] text-white text-sm font-semibold rounded-lg inline-flex items-center gap-2"
              >
                <Send className="w-4 h-4" />
                <span>{submitting ? 'Sending...' : 'Submit Inquiry'}</span>
              </button>
            </form>
          )}
        </div>

        <aside className="lg:col-span-5 space-y-4">
          <div className="bg-white dark:bg-[#132038] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <h2 className="text-lg font-bold font-display text-[#101B32] dark:text-white">Support FAQ</h2>
            <div className="space-y-4 text-sm">
              <div>
                <p className="font-semibold text-[#101B32] dark:text-white">Can ScamShield AI freeze a scammer’s bank account?</p>
                <p className="text-xs text-[#697586] dark:text-slate-300 mt-1 leading-relaxed">
                  No. ScamShield AI is a risk detection and awareness tool. If you transferred funds or shared banking
                  credentials, contact your bank immediately and file an official complaint with your national cybercrime
                  authority (such as cybercrime.gov.in or helpline 1930 in India).
                </p>
              </div>
              <div>
                <p className="font-semibold text-[#101B32] dark:text-white">How do I delete my saved reports?</p>
                <p className="text-xs text-[#697586] dark:text-slate-300 mt-1 leading-relaxed">
                  Sign in, open Analysis History, and click Delete on any individual report, or remove your entire
                  account from Profile & Settings.
                </p>
              </div>
              <div>
                <p className="font-semibold text-[#101B32] dark:text-white">Why did my PDF upload fail?</p>
                <p className="text-xs text-[#697586] dark:text-slate-300 mt-1 leading-relaxed">
                  Uploads must be PDF, DOCX, or TXT under 5 MB. Image-only scanned PDFs cannot be parsed as text—copy
                  and paste the message text directly instead.
                </p>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};

export const PrivacyPolicyPage: React.FC = () => (
  <div className="max-w-[820px] mx-auto px-4 sm:px-6 py-12 space-y-6">
    <div className="flex items-center gap-2 text-[#4263EB]">
      <ShieldCheck className="w-5 h-5" />
      <span className="text-xs font-semibold">Privacy & Data Handling</span>
    </div>
    <h1 className="text-3xl font-bold font-display text-[#101B32] dark:text-white">Privacy Policy</h1>
    <div className="bg-white dark:bg-[#132038] border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 space-y-5 text-sm text-[#697586] dark:text-slate-300 leading-relaxed">
      <section className="space-y-1.5">
        <h2 className="text-base font-bold font-display text-[#101B32] dark:text-white">1. How Submitted Content Is Processed</h2>
        <p>
          Messages, offer text, and job details submitted to ScamShield AI are sent securely over server-side APIs to
          perform automated fraud indicator analysis. Submitted content is treated strictly as untrusted data and is
          never published publicly.
        </p>
      </section>
      <section className="space-y-1.5">
        <h2 className="text-base font-bold font-display text-[#101B32] dark:text-white">2. Uploaded Documents</h2>
        <p>
          Uploaded PDF, DOCX, and TXT files are processed strictly in temporary server memory to extract readable text.
          We do not store uploaded binary document files permanently on disk.
        </p>
      </section>
      <section className="space-y-1.5">
        <h2 className="text-base font-bold font-display text-[#101B32] dark:text-white">3. Account Data & Deletion Rights</h2>
        <p>
          Passwords are hashed using salted cryptographic scrypt digests and never stored in plaintext. Signed-in users
          have full control to delete individual analysis reports from Analysis History or permanently delete their
          account and all associated records from Profile & Settings.
        </p>
      </section>
      <section className="space-y-1.5">
        <h2 className="text-base font-bold font-display text-[#101B32] dark:text-white">4. Anonymous Scam Reports & Shared Links</h2>
        <p>
          Reports submitted anonymously do not store your user identifier. Safe report share links omit your account
          details, recruiter email fields, and original raw message text.
        </p>
      </section>
    </div>
  </div>
);

export const TermsPage: React.FC = () => (
  <div className="max-w-[820px] mx-auto px-4 sm:px-6 py-12 space-y-6">
    <h1 className="text-3xl font-bold font-display text-[#101B32] dark:text-white">Terms and Conditions</h1>
    <div className="bg-white dark:bg-[#132038] border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 space-y-5 text-sm text-[#697586] dark:text-slate-300 leading-relaxed">
      <section className="space-y-1.5">
        <h2 className="text-base font-bold font-display text-[#101B32] dark:text-white">1. Informational Purpose Only</h2>
        <p>
          ScamShield AI provides automated risk assessments and educational guidance to help users evaluate recruitment
          messages. A low risk score does not guarantee an offer is authentic, and a high risk score does not
          constitute legal proof of criminal activity.
        </p>
      </section>
      <section className="space-y-1.5">
        <h2 className="text-base font-bold font-display text-[#101B32] dark:text-white">2. User Verification Responsibility</h2>
        <p>
          Users remain responsible for independently verifying employers, domains, contracts, and HR contacts before
          accepting employment, paying fees, or sharing personal identification documents.
        </p>
      </section>
      <section className="space-y-1.5">
        <h2 className="text-base font-bold font-display text-[#101B32] dark:text-white">3. Acceptable Use & Reporting</h2>
        <p>
          You agree not to upload malicious payloads, attempt prompt injection attacks, or submit knowingly false
          defamatory scam reports. Scam reports are retained strictly for internal review and are not publicly listed
          without verification.
        </p>
      </section>
    </div>
  </div>
);
