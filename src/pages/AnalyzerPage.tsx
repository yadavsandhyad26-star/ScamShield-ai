import React, { useState, useEffect, useRef } from 'react';
import {
  FileText,
  Upload,
  Briefcase,
  Shield,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Lock,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { parseResponseJsonSafely, formatClientFetchError } from '../utils/apiResponse';
import type { AnalysisRecord, AnalysisType, InputMethod, JobDetailsInput } from '../types';

const LOADING_STAGES = [
  'Reading submitted content',
  'Identifying suspicious patterns',
  'Examining recruitment claims',
  'Evaluating potential fraud indicators',
  'Preparing risk assessment',
];

const FICTIONAL_SCAM_SAMPLE = {
  company_name: 'Apex Global Tech Solutions Pvt Ltd',
  recruiter_name: 'Rohan Sharma (HR Desk)',
  recruiter_email: 'hr.apexglobal.recruitment@gmail.com',
  website_url: 'http://apexglobal-careers-india.xyz',
  job_title: 'Software Engineer Intern (Remote)',
  job_location: 'Work From Home',
  salary_or_stipend: 'Rs. 45,000 / month',
  application_source: 'WhatsApp Message',
  content: `CONGRATULATIONS! Your resume has been shortlisted and DIRECTLY SELECTED for the Remote Software Development Internship at Apex Global Tech Solutions (Stipend: Rs. 45,000/month + Performance Bonus).

There is NO technical interview required for batch 2026 students. To confirm your seat and generate your official Offer Letter + Laptop Dispatch Pass, you must pay a refundable Rs. 1,750 Portal & Security Deposit via UPI to 9876543210@ybl within 4 hours.

Also reply urgently on WhatsApp with clear photos of your Aadhaar Card, PAN Card, and share the 6-digit verification OTP when our HR coordinator calls. Seats are strictly limited and will be cancelled if payment is not received today.`,
};

export const AnalyzerPage: React.FC = () => {
  const { navigate, apiFetch, notify, rememberGuestAnalysis } = useApp();

  const [inputMode, setInputMode] = useState<'TEXT' | 'DOCUMENT'>('TEXT');
  const [content, setContent] = useState('');
  const [analysisType, setAnalysisType] = useState<AnalysisType>('AUTOMATIC');
  const [showJobDetails, setShowJobDetails] = useState(false);
  const [jobDetails, setJobDetails] = useState<JobDetailsInput>({
    company_name: '',
    recruiter_name: '',
    recruiter_email: '',
    website_url: '',
    job_title: '',
    job_location: '',
    salary_or_stipend: '',
    application_source: '',
  });

  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [extracting, setExtracting] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [stageIndex, setStageIndex] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sampleLoaded, setSampleLoaded] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!analyzing) {
      setStageIndex(0);
      return;
    }
    const timer = setInterval(() => {
      setStageIndex((prev) => (prev < LOADING_STAGES.length - 1 ? prev + 1 : prev));
    }, 1400);
    return () => clearInterval(timer);
  }, [analyzing]);

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return;
    setErrorMsg(null);

    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (!['pdf', 'txt', 'docx'].includes(ext)) {
      setErrorMsg('Unsupported file type. Please upload a PDF, DOCX, or TXT file.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('File exceeds the 5 MB limit. Please upload a smaller document.');
      return;
    }

    setExtracting(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await apiFetch('/api/extract-document', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not extract readable text from this file.');
        return;
      }
      setUploadedFileName(data.filename);
      setContent(data.extracted_text);
      setSampleLoaded(false);
      notify('success', `Extracted ${data.character_count} characters from ${data.filename}.`);
    } catch {
      setErrorMsg('Failed to process uploaded document.');
    } finally {
      setExtracting(false);
    }
  };

  const loadFictionalSample = () => {
    setInputMode('TEXT');
    setUploadedFileName(null);
    setContent(FICTIONAL_SCAM_SAMPLE.content);
    setJobDetails({
      company_name: FICTIONAL_SCAM_SAMPLE.company_name,
      recruiter_name: FICTIONAL_SCAM_SAMPLE.recruiter_name,
      recruiter_email: FICTIONAL_SCAM_SAMPLE.recruiter_email,
      website_url: FICTIONAL_SCAM_SAMPLE.website_url,
      job_title: FICTIONAL_SCAM_SAMPLE.job_title,
      job_location: FICTIONAL_SCAM_SAMPLE.job_location,
      salary_or_stipend: FICTIONAL_SCAM_SAMPLE.salary_or_stipend,
      application_source: FICTIONAL_SCAM_SAMPLE.application_source,
    });
    setShowJobDetails(true);
    setAnalysisType('INTERNSHIP_SCAM_CHECK');
    setSampleLoaded(true);
    setErrorMsg(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const hasDetails = Object.values(jobDetails).some((v) => typeof v === 'string' && v.trim().length > 0);
    if (content.trim().length < 25 && !hasDetails) {
      setErrorMsg('Please paste at least 25 characters of text, upload a document, or enter structured job details.');
      return;
    }

    const effectiveInputType: InputMethod =
      uploadedFileName && inputMode === 'DOCUMENT' ? 'DOCUMENT' : content.trim() ? 'TEXT' : 'DETAILS';

    setAnalyzing(true);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 45000);
    try {
      const res = await apiFetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          content: content.trim(),
          input_type: effectiveInputType,
          analysis_type: analysisType,
          job_details: jobDetails,
        }),
      });
      const parsed = await parseResponseJsonSafely<{ analysis: AnalysisRecord }>(res);
      if (!parsed.ok || !parsed.data?.analysis) {
        const msg = parsed.errorMessage || 'Analysis failed. Please review your input and try again.';
        setErrorMsg(msg);
        notify('error', msg);
        return;
      }
      rememberGuestAnalysis(parsed.data.analysis);
      notify('success', 'AI risk assessment completed.');
      navigate(`/results/${parsed.data.analysis.id}`);
    } catch (err) {
      const msg = formatClientFetchError(err);
      setErrorMsg(msg);
      notify('error', msg);
    } finally {
      clearTimeout(timeoutId);
      setAnalyzing(false);
    }
  };

  const analysisModes: Array<{ value: AnalysisType; label: string }> = [
    { value: 'AUTOMATIC', label: 'Automatic Analysis' },
    { value: 'INTERNSHIP_SCAM_CHECK', label: 'Internship Scam Check' },
    { value: 'JOB_OFFER_VERIFICATION', label: 'Job Offer Verification' },
    { value: 'RECRUITMENT_EMAIL_ANALYSIS', label: 'Recruitment Email Analysis' },
    { value: 'PAYMENT_SCAM_DETECTION', label: 'Payment Scam Detection' },
    { value: 'PHISHING_DETECTION', label: 'Phishing Detection' },
  ];

  return (
    <div className="max-w-[1040px] mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold font-display text-[#101B32] dark:text-white tracking-tight">
            Analyze a Job Offer
          </h1>
          <p className="text-base text-[#697586] dark:text-slate-300 mt-2 max-w-2xl">
            Paste any suspicious recruitment communication or upload an offer document and let our AI examine it for
            potential fraud indicators.
          </p>
        </div>
        <button
          type="button"
          onClick={loadFictionalSample}
          className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#132038] text-[#4263EB] dark:text-blue-400 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Load Fictional Scam Sample</span>
        </button>
      </div>

      {sampleLoaded && (
        <div className="mb-6 rounded-lg border border-amber-200 dark:border-amber-800/60 bg-amber-50 dark:bg-amber-950/30 px-4 py-3 text-xs text-amber-900 dark:text-amber-200">
          <strong>Fictional Sample Loaded:</strong> This is a clearly labeled fictional internship scam scenario for
          demonstration purposes. Click "Analyze Now" to test the live AI engine.
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="mb-6 rounded-lg border border-rose-200 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-sm text-[#E5484D] dark:text-rose-300 flex items-start gap-2.5"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-[#132038] border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 space-y-7"
      >
        {/* Step 1: Input Method Switcher */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center p-1 bg-[#F7F9FC] dark:bg-[#0B1220] border border-slate-200 dark:border-slate-800 rounded-lg">
              <button
                type="button"
                onClick={() => setInputMode('TEXT')}
                className={`px-3.5 py-2 text-xs font-semibold rounded-md inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                  inputMode === 'TEXT'
                    ? 'bg-white dark:bg-[#15223B] text-[#101B32] dark:text-white shadow-sm'
                    : 'text-[#697586] dark:text-slate-400 hover:text-[#101B32] dark:hover:text-white'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Paste Text</span>
              </button>
              <button
                type="button"
                onClick={() => setInputMode('DOCUMENT')}
                className={`px-3.5 py-2 text-xs font-semibold rounded-md inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                  inputMode === 'DOCUMENT'
                    ? 'bg-white dark:bg-[#15223B] text-[#101B32] dark:text-white shadow-sm'
                    : 'text-[#697586] dark:text-slate-400 hover:text-[#101B32] dark:hover:text-white'
                }`}
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload Document</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowJobDetails((prev) => !prev)}
              className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-[#101B32] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <Briefcase className="w-3.5 h-3.5 text-[#4263EB]" />
              <span>{showJobDetails ? 'Hide Job Details' : 'Add Optional Job Details'}</span>
            </button>
          </div>

          {inputMode === 'DOCUMENT' && (
            <div className="border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-6 text-center bg-[#F7F9FC] dark:bg-[#0B1220] space-y-3">
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx,.txt"
                onChange={(e) => handleFileChange(e.target.files?.[0])}
                className="hidden"
                id="document-upload-input"
              />
              <div className="w-10 h-10 rounded-lg bg-white dark:bg-[#132038] border border-slate-200 dark:border-slate-700 mx-auto flex items-center justify-center text-[#4263EB]">
                {extracting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Upload className="w-5 h-5" />}
              </div>
              <div>
                <p className="text-sm font-semibold text-[#101B32] dark:text-white">
                  {extracting
                    ? 'Extracting readable text...'
                    : uploadedFileName
                      ? `Loaded: ${uploadedFileName}`
                      : 'Upload an offer letter or message document'}
                </p>
                <p className="text-xs text-[#697586] dark:text-slate-400 mt-1">
                  Supported formats: PDF, DOCX, TXT · Maximum 5 MB · Processed in memory only
                </p>
              </div>
              <button
                type="button"
                disabled={extracting}
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2 text-xs font-semibold bg-[#4263EB] hover:bg-[#3651C7] text-white rounded-lg transition-colors"
              >
                {uploadedFileName ? 'Replace Document' : 'Choose File'}
              </button>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="analyzer-content" className="text-sm font-semibold text-[#101B32] dark:text-white">
                {inputMode === 'DOCUMENT' ? 'Extracted Document Text (Editable)' : 'Recruitment Message or Offer Text'}
              </label>
              <span className="text-xs font-mono tabular-nums text-[#697586] dark:text-slate-400">
                {content.length.toLocaleString()} / 25,000 chars
              </span>
            </div>
            <textarea
              id="analyzer-content"
              rows={8}
              value={content}
              onChange={(e) => {
                setContent(e.target.value);
                setSampleLoaded(false);
              }}
              placeholder="Paste a job offer message, internship invite, HR email, WhatsApp chat, LinkedIn message, or offer letter text here..."
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1220] px-4 py-3 text-sm text-[#101B32] dark:text-slate-100 placeholder:text-slate-400 focus:outline-2 focus:outline-[#4263EB] leading-relaxed"
            />
          </div>
        </div>

        {/* Optional Structured Job Details */}
        {showJobDetails && (
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-4">
            <h2 className="text-sm font-semibold font-display text-[#101B32] dark:text-white">
              Optional Job & Recruiter Details
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { key: 'company_name', label: 'Company Name', placeholder: 'e.g. Acme Technologies' },
                { key: 'recruiter_name', label: 'Recruiter Name', placeholder: 'e.g. Priya Verma' },
                { key: 'recruiter_email', label: 'Recruiter Email', placeholder: 'e.g. hr@company.com' },
                { key: 'website_url', label: 'Website URL', placeholder: 'e.g. https://company.com' },
                { key: 'job_title', label: 'Job or Internship Title', placeholder: 'e.g. Data Analyst Intern' },
                { key: 'job_location', label: 'Job Location', placeholder: 'e.g. Bengaluru / Remote' },
                { key: 'salary_or_stipend', label: 'Salary or Stipend', placeholder: 'e.g. Rs. 25,000 / month' },
                { key: 'application_source', label: 'Application Source', placeholder: 'e.g. LinkedIn, WhatsApp, Email' },
              ].map((field) => (
                <div key={field.key}>
                  <label
                    htmlFor={`detail-${field.key}`}
                    className="block text-xs font-medium text-[#697586] dark:text-slate-300 mb-1"
                  >
                    {field.label}
                  </label>
                  <input
                    id={`detail-${field.key}`}
                    type="text"
                    value={jobDetails[field.key as keyof JobDetailsInput] || ''}
                    onChange={(e) =>
                      setJobDetails((prev) => ({
                        ...prev,
                        [field.key]: e.target.value,
                      }))
                    }
                    placeholder={field.placeholder}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1220] px-3 py-2 text-sm text-[#101B32] dark:text-slate-100 placeholder:text-slate-400 focus:outline-2 focus:outline-[#4263EB]"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Analysis Type Selection */}
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <span className="block text-sm font-semibold text-[#101B32] dark:text-white">Analysis Type</span>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {analysisModes.map((mode) => {
              const selected = analysisType === mode.value;
              return (
                <button
                  key={mode.value}
                  type="button"
                  onClick={() => setAnalysisType(mode.value)}
                  className={`px-3.5 py-2.5 rounded-lg border text-left text-xs font-semibold transition-colors flex items-center justify-between gap-2 ${
                    selected
                      ? 'border-[#4263EB] bg-blue-50/70 dark:bg-blue-950/40 text-[#4263EB] dark:text-blue-300'
                      : 'border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1220] text-[#101B32] dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                  }`}
                >
                  <span className="truncate">{mode.label}</span>
                  {selected && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Loading Stage Banner */}
        {analyzing && (
          <div
            aria-live="polite"
            className="rounded-xl border border-blue-200 dark:border-blue-800/60 bg-blue-50/70 dark:bg-blue-950/30 p-4 space-y-2.5"
          >
            <div className="flex items-center gap-2.5 text-sm font-semibold text-[#101B32] dark:text-white">
              <Loader2 className="w-4 h-4 animate-spin text-[#4263EB]" />
              <span>{LOADING_STAGES[stageIndex]}...</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
              {LOADING_STAGES.map((stage, idx) => (
                <div
                  key={stage}
                  className={`text-xs px-2.5 py-1.5 rounded border ${
                    idx <= stageIndex
                      ? 'border-[#4263EB]/40 bg-white dark:bg-[#0E1729] text-[#101B32] dark:text-slate-100 font-medium'
                      : 'border-slate-200 dark:border-slate-800 text-[#697586] dark:text-slate-500'
                  }`}
                >
                  {stage}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Submit Bar */}
        <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="inline-flex items-center gap-2 text-xs text-[#697586] dark:text-slate-400">
            <Lock className="w-3.5 h-3.5 shrink-0" />
            <span>
              Uploaded documents are parsed in memory and not stored permanently. AI outputs are informational indicators.
            </span>
          </p>

          <button
            type="submit"
            disabled={analyzing || extracting}
            className="px-6 py-3 bg-[#4263EB] hover:bg-[#3651C7] disabled:opacity-60 text-white text-sm font-semibold rounded-lg inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <Shield className="w-4 h-4" />
            <span>{analyzing ? 'Analyzing Content...' : 'Analyze Now'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
