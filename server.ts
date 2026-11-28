import 'dotenv/config';
import crypto from 'node:crypto';
import path from 'node:path';
import express from 'express';
import multer from 'multer';
import mammoth from 'mammoth';
import { extractText } from 'unpdf';
import { createServer as createViteServer } from 'vite';
import { db } from './server/db.ts';
import {
  hashPassword,
  verifyPassword,
  signSessionToken,
  requireAuth,
  optionalAuth,
  type AuthenticatedRequest,
} from './server/auth.ts';
import {
  createRateLimiter,
  sanitizeTextInput,
  inspectSupplyMetadata,
  validateSafeHttpUrl,
} from './server/security.ts';
import { runScamAnalysis, AiServiceError } from './server/ai-analyzer.ts';
import type { AnalysisRecord, AnalysisType, InputMethod, JobDetailsInput } from './src/types.ts';

const PORT = 3000;
const GUEST_ANALYSIS_LIMIT = 5;

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));

// Security headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

const authLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 30, keyPrefix: 'auth' });
const analyzeLimiter = createRateLimiter({ windowMs: 10 * 60 * 1000, max: 25, keyPrefix: 'analyze' });
const uploadLimiter = createRateLimiter({ windowMs: 10 * 60 * 1000, max: 20, keyPrefix: 'upload' });
const submitLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 20, keyPrefix: 'submit' });

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB max
    files: 1,
  },
});

function parseAnalysisRow(row: Record<string, unknown>): AnalysisRecord {
  const safeParse = <T>(raw: unknown, fallback: T): T => {
    if (typeof raw !== 'string') return fallback;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  };

  return {
    id: String(row.id),
    user_id: row.user_id ? String(row.user_id) : null,
    input_type: String(row.input_type) as InputMethod,
    analysis_type: String(row.analysis_type) as AnalysisType,
    company_name: String(row.company_name || ''),
    job_title: String(row.job_title || ''),
    recruiter_email: String(row.recruiter_email || ''),
    website_url: String(row.website_url || ''),
    submitted_content: String(row.submitted_content || ''),
    risk_score: Number(row.risk_score || 0),
    risk_category: String(row.risk_category) as AnalysisRecord['risk_category'],
    confidence_level: String(row.confidence_level) as AnalysisRecord['confidence_level'],
    ai_verdict: String(row.ai_verdict || ''),
    summary: String(row.summary || ''),
    most_important_warning: String(row.most_important_warning || ''),
    detected_flags: safeParse(row.detected_flags, []),
    positive_indicators: safeParse(row.positive_indicators, []),
    category_breakdown: safeParse(row.category_breakdown, {
      payment_risk: 0,
      identity_risk: 0,
      communication_risk: 0,
      job_authenticity_risk: 0,
      data_privacy_risk: 0,
      link_risk: 0,
    }),
    recommendations: safeParse(row.recommendations, []),
    next_steps: safeParse(row.next_steps, []),
    limitations: safeParse(row.limitations, []),
    verification_notes: safeParse(row.verification_notes, {
      extracted_from_message: [],
      independently_checked: [],
      could_not_be_verified: [],
    }),
    share_id: String(row.share_id),
    created_at: String(row.created_at),
  };
}

function getOrCreateUserSettings(userId: string) {
  const existing = db
    .prepare('SELECT theme, notification_preferences FROM user_settings WHERE user_id = ?')
    .get(userId) as { theme: string; notification_preferences: string } | undefined;

  if (existing) {
    return {
      theme: existing.theme === 'dark' ? 'dark' : 'light',
      notification_preferences: JSON.parse(existing.notification_preferences),
    };
  }

  const defaultPrefs = {
    high_risk_alerts: true,
    awareness_digest: true,
    report_updates: true,
  };
  const now = new Date().toISOString();
  db.prepare(
    'INSERT INTO user_settings (id, user_id, theme, notification_preferences, created_at) VALUES (?, ?, ?, ?, ?)'
  ).run(crypto.randomUUID(), userId, 'light', JSON.stringify(defaultPrefs), now);

  return { theme: 'light' as const, notification_preferences: defaultPrefs };
}

// ---------------- AUTH ROUTES ----------------

app.post('/api/auth/register', authLimiter, (req, res) => {
  try {
    const fullName = sanitizeTextInput(req.body?.full_name, 120);
    const email = sanitizeTextInput(req.body?.email, 254).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!fullName || fullName.length < 2) {
      return res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' });
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Please provide a valid email address.' });
    }
    if (password.length < 8 || password.length > 128) {
      return res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
    }

    const existing = db.prepare('SELECT id FROM profiles WHERE email = ?').get(email);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const userId = crypto.randomUUID();
    const now = new Date().toISOString();
    const passwordHash = hashPassword(password);

    db.prepare(
      'INSERT INTO profiles (id, full_name, email, password_hash, email_verified, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(userId, fullName, email, passwordHash, 1, now);

    const settings = getOrCreateUserSettings(userId);
    const token = signSessionToken(userId, email);

    return res.status(201).json({
      token,
      user: {
        id: userId,
        full_name: fullName,
        email,
        email_verified: true,
        created_at: now,
      },
      settings,
    });
  } catch (err) {
    console.error('Registration error:', err);
    return res.status(500).json({ error: 'Unable to complete registration. Please try again.' });
  }
});

app.post('/api/auth/login', authLimiter, (req, res) => {
  try {
    const email = sanitizeTextInput(req.body?.email, 254).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = db
      .prepare('SELECT id, full_name, email, password_hash, email_verified, created_at FROM profiles WHERE email = ?')
      .get(email) as
      | {
          id: string;
          full_name: string;
          email: string;
          password_hash: string;
          email_verified: number;
          created_at: string;
        }
      | undefined;

    if (!user || !verifyPassword(password, user.password_hash)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const settings = getOrCreateUserSettings(user.id);
    const token = signSessionToken(user.id, user.email);

    return res.json({
      token,
      user: {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        email_verified: Boolean(user.email_verified),
        created_at: user.created_at,
      },
      settings,
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Unable to sign in right now.' });
  }
});

app.post('/api/auth/forgot-password', authLimiter, (req, res) => {
  try {
    const email = sanitizeTextInput(req.body?.email, 254).toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }

    const user = db.prepare('SELECT id FROM profiles WHERE email = ?').get(email) as { id: string } | undefined;
    if (user) {
      const rawToken = crypto.randomBytes(16).toString('hex');
      const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
      const expires = Date.now() + 15 * 60 * 1000;
      db.prepare('UPDATE profiles SET reset_token_hash = ?, reset_token_expires = ? WHERE id = ?').run(
        tokenHash,
        expires,
        user.id
      );
    }

    return res.json({
      message:
        'If an account exists for that email address, password reset instructions have been queued. You can also update your password anytime from Account Settings while signed in.',
    });
  } catch (err) {
    console.error('Forgot password error:', err);
    return res.status(500).json({ error: 'Failed to process password reset request.' });
  }
});

app.post('/api/auth/reset-password', authLimiter, (req, res) => {
  try {
    const email = sanitizeTextInput(req.body?.email, 254).toLowerCase();
    const token = sanitizeTextInput(req.body?.token, 128);
    const newPassword = typeof req.body?.new_password === 'string' ? req.body.new_password : '';

    if (!email || !token || newPassword.length < 8) {
      return res.status(400).json({ error: 'Valid email, reset code, and new password (8+ chars) are required.' });
    }

    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const user = db
      .prepare('SELECT id, reset_token_hash, reset_token_expires FROM profiles WHERE email = ?')
      .get(email) as { id: string; reset_token_hash: string | null; reset_token_expires: number | null } | undefined;

    if (
      !user ||
      !user.reset_token_hash ||
      !user.reset_token_expires ||
      user.reset_token_expires < Date.now() ||
      !crypto.timingSafeEqual(Buffer.from(tokenHash), Buffer.from(user.reset_token_hash))
    ) {
      return res.status(400).json({ error: 'Invalid or expired password reset code.' });
    }

    const newHash = hashPassword(newPassword);
    db.prepare(
      'UPDATE profiles SET password_hash = ?, reset_token_hash = NULL, reset_token_expires = NULL WHERE id = ?'
    ).run(newHash, user.id);

    return res.json({ message: 'Password updated successfully. You can now sign in.' });
  } catch (err) {
    console.error('Reset password error:', err);
    return res.status(500).json({ error: 'Unable to reset password.' });
  }
});

app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
  const user = req.authUser!;
  const settings = getOrCreateUserSettings(user.id);
  return res.json({ user, settings });
});

app.patch('/api/auth/profile', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const user = req.authUser!;
    const fullName = sanitizeTextInput(req.body?.full_name, 120);
    const currentPassword = typeof req.body?.current_password === 'string' ? req.body.current_password : '';
    const newPassword = typeof req.body?.new_password === 'string' ? req.body.new_password : '';

    if (fullName && fullName.length >= 2) {
      db.prepare('UPDATE profiles SET full_name = ? WHERE id = ?').run(fullName, user.id);
    }

    if (newPassword) {
      if (newPassword.length < 8 || newPassword.length > 128) {
        return res.status(400).json({ error: 'New password must be between 8 and 128 characters.' });
      }
      const row = db.prepare('SELECT password_hash FROM profiles WHERE id = ?').get(user.id) as {
        password_hash: string;
      };
      if (!currentPassword || !verifyPassword(currentPassword, row.password_hash)) {
        return res.status(400).json({ error: 'Current password is incorrect.' });
      }
      db.prepare('UPDATE profiles SET password_hash = ? WHERE id = ?').run(hashPassword(newPassword), user.id);
    }

    const updated = db
      .prepare('SELECT id, full_name, email, email_verified, created_at FROM profiles WHERE id = ?')
      .get(user.id) as { id: string; full_name: string; email: string; email_verified: number; created_at: string };

    return res.json({
      user: {
        id: updated.id,
        full_name: updated.full_name,
        email: updated.email,
        email_verified: Boolean(updated.email_verified),
        created_at: updated.created_at,
      },
    });
  } catch (err) {
    console.error('Update profile error:', err);
    return res.status(500).json({ error: 'Unable to update profile.' });
  }
});

app.patch('/api/auth/settings', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const user = req.authUser!;
    const current = getOrCreateUserSettings(user.id);
    const theme = req.body?.theme === 'dark' ? 'dark' : req.body?.theme === 'light' ? 'light' : current.theme;

    const rawPrefs = req.body?.notification_preferences;
    const prefs = {
      high_risk_alerts:
        typeof rawPrefs?.high_risk_alerts === 'boolean'
          ? rawPrefs.high_risk_alerts
          : current.notification_preferences.high_risk_alerts,
      awareness_digest:
        typeof rawPrefs?.awareness_digest === 'boolean'
          ? rawPrefs.awareness_digest
          : current.notification_preferences.awareness_digest,
      report_updates:
        typeof rawPrefs?.report_updates === 'boolean'
          ? rawPrefs.report_updates
          : current.notification_preferences.report_updates,
    };

    db.prepare('UPDATE user_settings SET theme = ?, notification_preferences = ? WHERE user_id = ?').run(
      theme,
      JSON.stringify(prefs),
      user.id
    );

    return res.json({ settings: { theme, notification_preferences: prefs } });
  } catch (err) {
    console.error('Update settings error:', err);
    return res.status(500).json({ error: 'Unable to update preferences.' });
  }
});

app.delete('/api/auth/account', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const user = req.authUser!;
    db.prepare('DELETE FROM profiles WHERE id = ?').run(user.id);
    return res.json({ message: 'Account and saved analysis records deleted.' });
  } catch (err) {
    console.error('Account deletion error:', err);
    return res.status(500).json({ error: 'Unable to delete account.' });
  }
});

// ---------------- DOCUMENT EXTRACTION ROUTE ----------------

app.post('/api/extract-document', uploadLimiter, (req, res) => {
  upload.single('file')(req, res, async (uploadErr: unknown) => {
    if (uploadErr) {
      if (uploadErr instanceof multer.MulterError && uploadErr.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ error: 'File exceeds the 5 MB upload limit.' });
      }
      return res.status(400).json({ error: 'File upload failed. Please upload a valid PDF, DOCX, or TXT file.' });
    }

    const file = req.file;
    if (!file) {
      return res.status(400).json({ error: 'No file provided.' });
    }

    const ext = path.extname(file.originalname || '').toLowerCase();
    const allowedExts = new Set(['.pdf', '.docx', '.txt']);
    if (!allowedExts.has(ext)) {
      return res.status(400).json({ error: 'Unsupported file type. Only PDF, DOCX, and TXT files are allowed.' });
    }

    try {
      let extracted = '';
      if (ext === '.txt') {
        extracted = file.buffer.toString('utf8');
      } else if (ext === '.docx') {
        const result = await mammoth.extractRawText({ buffer: file.buffer });
        extracted = result.value || '';
      } else if (ext === '.pdf') {
        const result = await extractText(new Uint8Array(file.buffer), { mergePages: true });
        extracted = Array.isArray(result.text) ? result.text.join('\n') : String(result.text || '');
      }

      const cleaned = sanitizeTextInput(extracted, 25000);
      if (!cleaned || cleaned.length < 20) {
        return res.status(422).json({
          error:
            'Could not extract readable text from this document. Scanned image-only PDFs are not readable; please paste the message text directly.',
        });
      }

      return res.json({
        filename: path.basename(file.originalname || 'document'),
        extracted_text: cleaned,
        character_count: cleaned.length,
      });
    } catch (err) {
      console.error('Document extraction error:', err);
      return res.status(422).json({
        error: 'Unable to read this document. Ensure it is not password-protected or corrupted.',
      });
    }
  });
});

// ---------------- AI ANALYSIS ROUTES ----------------

const VALID_ANALYSIS_TYPES = new Set<AnalysisType>([
  'AUTOMATIC',
  'INTERNSHIP_SCAM_CHECK',
  'JOB_OFFER_VERIFICATION',
  'RECRUITMENT_EMAIL_ANALYSIS',
  'PAYMENT_SCAM_DETECTION',
  'PHISHING_DETECTION',
]);

app.post('/api/analyze', analyzeLimiter, optionalAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const user = req.authUser;
    const guestSessionId = sanitizeTextInput(req.headers['x-guest-session'], 64);

    if (!user) {
      if (!guestSessionId || guestSessionId.length < 8) {
        return res.status(400).json({ error: 'Missing guest session identifier.' });
      }
      const row = db
        .prepare('SELECT COUNT(*) as cnt FROM analyses WHERE guest_session_id = ?')
        .get(guestSessionId) as { cnt: number };
      if (row && row.cnt >= GUEST_ANALYSIS_LIMIT) {
        return res.status(403).json({
          error: `Guest preview limit (${GUEST_ANALYSIS_LIMIT} analyses) reached. Create a free account to continue analyzing offers and saving your history.`,
          code: 'GUEST_LIMIT_REACHED',
        });
      }
    }

    const rawContent = sanitizeTextInput(req.body?.content, 25000);
    const inputTypeRaw = sanitizeTextInput(req.body?.input_type, 20).toUpperCase();
    const inputType: InputMethod =
      inputTypeRaw === 'DOCUMENT' ? 'DOCUMENT' : inputTypeRaw === 'DETAILS' ? 'DETAILS' : 'TEXT';

    const analysisTypeRaw = sanitizeTextInput(req.body?.analysis_type, 40).toUpperCase() as AnalysisType;
    const analysisType: AnalysisType = VALID_ANALYSIS_TYPES.has(analysisTypeRaw) ? analysisTypeRaw : 'AUTOMATIC';

    const detailsIn = (req.body?.job_details && typeof req.body.job_details === 'object' ? req.body.job_details : {}) as Record<string, unknown>;
    const jobDetails: JobDetailsInput = {
      company_name: sanitizeTextInput(detailsIn.company_name, 160),
      recruiter_name: sanitizeTextInput(detailsIn.recruiter_name, 160),
      recruiter_email: sanitizeTextInput(detailsIn.recruiter_email, 254),
      website_url: sanitizeTextInput(detailsIn.website_url, 500),
      job_title: sanitizeTextInput(detailsIn.job_title, 160),
      job_location: sanitizeTextInput(detailsIn.job_location, 160),
      salary_or_stipend: sanitizeTextInput(detailsIn.salary_or_stipend, 160),
      application_source: sanitizeTextInput(detailsIn.application_source, 160),
    };

    const combinedText = [
      rawContent,
      jobDetails.company_name ? `Company: ${jobDetails.company_name}` : '',
      jobDetails.job_title ? `Role: ${jobDetails.job_title}` : '',
      jobDetails.recruiter_email ? `Recruiter Email: ${jobDetails.recruiter_email}` : '',
      jobDetails.salary_or_stipend ? `Compensation: ${jobDetails.salary_or_stipend}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    if (combinedText.trim().length < 25) {
      return res.status(400).json({
        error: 'Please provide at least 25 characters of recruitment message text or job details to analyze.',
      });
    }

    const verification = await inspectSupplyMetadata({
      recruiterEmail: jobDetails.recruiter_email,
      websiteUrl: jobDetails.website_url,
      companyName: jobDetails.company_name,
    });

    const { aiResult, verificationNotes } = await runScamAnalysis({
      submittedContent: rawContent || combinedText,
      analysisType,
      jobDetails,
      verification,
    });

    const id = crypto.randomUUID();
    const shareId = crypto.randomBytes(8).toString('hex');
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO analyses (
        id, user_id, guest_session_id, input_type, analysis_type,
        company_name, job_title, recruiter_email, website_url, submitted_content,
        risk_score, risk_category, confidence_level, ai_verdict, summary, most_important_warning,
        detected_flags, positive_indicators, category_breakdown, recommendations, next_steps, limitations, verification_notes,
        share_id, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      user ? user.id : null,
      user ? null : guestSessionId,
      inputType,
      analysisType,
      jobDetails.company_name || '',
      jobDetails.job_title || '',
      jobDetails.recruiter_email || '',
      jobDetails.website_url || '',
      rawContent || combinedText,
      aiResult.risk_score,
      aiResult.risk_category,
      aiResult.confidence_level,
      aiResult.verdict,
      aiResult.summary,
      aiResult.most_important_warning,
      JSON.stringify(aiResult.detected_flags),
      JSON.stringify(aiResult.positive_indicators),
      JSON.stringify(aiResult.category_breakdown),
      JSON.stringify(aiResult.recommendations),
      JSON.stringify(aiResult.next_steps),
      JSON.stringify(aiResult.limitations),
      JSON.stringify(verificationNotes),
      shareId,
      now
    );

    const savedRow = db.prepare('SELECT * FROM analyses WHERE id = ?').get(id) as Record<string, unknown>;
    return res.status(201).json({ analysis: parseAnalysisRow(savedRow) });
  } catch (err: unknown) {
    if (err instanceof AiServiceError) {
      console.error(`Analyze endpoint AiServiceError [${err.statusCode} ${err.code}]:`, err.message);
      return res.status(err.statusCode).json({
        error: err.message,
        code: err.code,
      });
    }
    const message = err instanceof Error ? err.message : 'Unexpected analysis error.';
    console.error('Analyze endpoint error:', message);
    return res.status(502).json({
      error: 'Unable to complete AI analysis right now. Please try again shortly.',
      code: 'AI_UPSTREAM_ERROR',
    });
  }
});

app.get('/api/analyses/stats', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.authUser!.id;
    const rows = db
      .prepare('SELECT risk_score, risk_category, detected_flags, created_at FROM analyses WHERE user_id = ? ORDER BY created_at ASC')
      .all(userId) as Array<{ risk_score: number; risk_category: string; detected_flags: string; created_at: string }>;

    const distribution = { LOW: 0, MODERATE: 0, HIGH: 0, CRITICAL: 0 };
    const patternCounts: Record<string, number> = {};
    const trendByDate: Record<string, { date: string; count: number; totalScore: number }> = {};

    let highRiskCount = 0;
    let criticalCount = 0;

    for (const r of rows) {
      if (r.risk_category === 'LOW') distribution.LOW += 1;
      else if (r.risk_category === 'MODERATE') distribution.MODERATE += 1;
      else if (r.risk_category === 'HIGH') {
        distribution.HIGH += 1;
        highRiskCount += 1;
      } else if (r.risk_category === 'CRITICAL') {
        distribution.CRITICAL += 1;
        criticalCount += 1;
      }

      const day = r.created_at.slice(0, 10);
      if (!trendByDate[day]) {
        trendByDate[day] = { date: day, count: 0, totalScore: 0 };
      }
      trendByDate[day].count += 1;
      trendByDate[day].totalScore += Number(r.risk_score || 0);

      try {
        const flags = JSON.parse(r.detected_flags) as Array<{ category?: string; title?: string }>;
        for (const f of flags) {
          const cat = f.category || 'OTHER';
          patternCounts[cat] = (patternCounts[cat] || 0) + 1;
        }
      } catch {
        // ignore parse errors
      }
    }

    const trends = Object.values(trendByDate)
      .slice(-14)
      .map((item) => ({
        date: item.date,
        count: item.count,
        avg_score: Math.round(item.totalScore / item.count),
      }));

    const topPatterns = Object.entries(patternCounts)
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count);

    return res.json({
      total_analyses: rows.length,
      high_risk_offers: highRiskCount + criticalCount,
      critical_warnings: criticalCount,
      distribution,
      trends,
      top_patterns: topPatterns,
    });
  } catch (err) {
    console.error('Stats error:', err);
    return res.status(500).json({ error: 'Unable to load dashboard statistics.' });
  }
});

app.get('/api/analyses', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.authUser!.id;
    const search = sanitizeTextInput(req.query.q, 120).toLowerCase();
    const riskFilter = sanitizeTextInput(req.query.risk, 20).toUpperCase();
    const sort = sanitizeTextInput(req.query.sort, 20);

    let rows = db
      .prepare('SELECT * FROM analyses WHERE user_id = ? ORDER BY created_at DESC')
      .all(userId) as Array<Record<string, unknown>>;

    let parsed = rows.map(parseAnalysisRow);

    if (search) {
      parsed = parsed.filter(
        (a) =>
          a.company_name.toLowerCase().includes(search) ||
          a.job_title.toLowerCase().includes(search) ||
          a.ai_verdict.toLowerCase().includes(search) ||
          a.submitted_content.toLowerCase().includes(search)
      );
    }

    if (riskFilter && riskFilter !== 'ALL') {
      parsed = parsed.filter((a) => a.risk_category === riskFilter);
    }

    if (sort === 'oldest') {
      parsed.sort((a, b) => a.created_at.localeCompare(b.created_at));
    } else if (sort === 'highest_risk') {
      parsed.sort((a, b) => b.risk_score - a.risk_score);
    } else if (sort === 'lowest_risk') {
      parsed.sort((a, b) => a.risk_score - b.risk_score);
    }

    return res.json({ analyses: parsed });
  } catch (err) {
    console.error('List analyses error:', err);
    return res.status(500).json({ error: 'Unable to fetch analysis history.' });
  }
});

app.get('/api/analyses/:id', optionalAuth, (req: AuthenticatedRequest, res) => {
  try {
    const id = sanitizeTextInput(req.params.id, 64);
    const guestSessionId = sanitizeTextInput(req.headers['x-guest-session'], 64);
    const row = db.prepare('SELECT * FROM analyses WHERE id = ?').get(id) as Record<string, unknown> | undefined;

    if (!row) {
      return res.status(404).json({ error: 'Analysis report not found.' });
    }

    const ownerId = row.user_id ? String(row.user_id) : null;
    const rowGuestId = row.guest_session_id ? String(row.guest_session_id) : null;

    if (ownerId) {
      if (!req.authUser || req.authUser.id !== ownerId) {
        return res.status(403).json({ error: 'You do not have permission to view this private report.' });
      }
    } else if (!rowGuestId || rowGuestId !== guestSessionId) {
      return res.status(403).json({ error: 'Sign in or use the original session to view this report.' });
    }

    return res.json({ analysis: parseAnalysisRow(row) });
  } catch (err) {
    console.error('Get analysis error:', err);
    return res.status(500).json({ error: 'Unable to load analysis report.' });
  }
});

app.post('/api/analyses/:id/claim', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const id = sanitizeTextInput(req.params.id, 64);
    const guestSessionId = sanitizeTextInput(req.headers['x-guest-session'], 64);
    const row = db
      .prepare('SELECT id, user_id, guest_session_id FROM analyses WHERE id = ?')
      .get(id) as { id: string; user_id: string | null; guest_session_id: string | null } | undefined;

    if (!row) {
      return res.status(404).json({ error: 'Report not found.' });
    }
    if (row.user_id && row.user_id !== req.authUser!.id) {
      return res.status(403).json({ error: 'Report belongs to another account.' });
    }
    if (!row.user_id) {
      if (!guestSessionId || row.guest_session_id !== guestSessionId) {
        return res.status(403).json({ error: 'Unable to claim report from a different session.' });
      }
      db.prepare('UPDATE analyses SET user_id = ?, guest_session_id = NULL WHERE id = ?').run(req.authUser!.id, id);
    }

    const updated = db.prepare('SELECT * FROM analyses WHERE id = ?').get(id) as Record<string, unknown>;
    return res.json({ analysis: parseAnalysisRow(updated) });
  } catch (err) {
    console.error('Claim analysis error:', err);
    return res.status(500).json({ error: 'Unable to save report to your account.' });
  }
});

app.delete('/api/analyses/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const id = sanitizeTextInput(req.params.id, 64);
    const result = db.prepare('DELETE FROM analyses WHERE id = ? AND user_id = ?').run(id, req.authUser!.id);
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Report not found or unauthorized.' });
    }
    return res.json({ message: 'Analysis report deleted.' });
  } catch (err) {
    console.error('Delete analysis error:', err);
    return res.status(500).json({ error: 'Unable to delete analysis report.' });
  }
});

// Public safe shared view (never leaks user_id, recruiter_email, or raw submitted_content)
app.get('/api/shared/:shareId', (req, res) => {
  try {
    const shareId = sanitizeTextInput(req.params.shareId, 64);
    const row = db.prepare('SELECT * FROM analyses WHERE share_id = ?').get(shareId) as
      | Record<string, unknown>
      | undefined;
    if (!row) {
      return res.status(404).json({ error: 'Shared report not found.' });
    }
    const parsed = parseAnalysisRow(row);
    return res.json({
      shared: {
        share_id: parsed.share_id,
        analysis_type: parsed.analysis_type,
        company_name: parsed.company_name || 'Unspecified Organization',
        job_title: parsed.job_title || 'Unspecified Role',
        risk_score: parsed.risk_score,
        risk_category: parsed.risk_category,
        confidence_level: parsed.confidence_level,
        ai_verdict: parsed.ai_verdict,
        summary: parsed.summary,
        most_important_warning: parsed.most_important_warning,
        detected_flags: parsed.detected_flags,
        positive_indicators: parsed.positive_indicators,
        category_breakdown: parsed.category_breakdown,
        recommendations: parsed.recommendations,
        next_steps: parsed.next_steps,
        limitations: parsed.limitations,
        created_at: parsed.created_at,
      },
    });
  } catch (err) {
    console.error('Shared report error:', err);
    return res.status(500).json({ error: 'Unable to load shared report.' });
  }
});

// ---------------- SCAM REPORTING ROUTE ----------------

app.post('/api/reports', submitLimiter, optionalAuth, (req: AuthenticatedRequest, res) => {
  try {
    const companyName = sanitizeTextInput(req.body?.company_name, 160);
    const jobTitle = sanitizeTextInput(req.body?.job_title, 160);
    const websiteUrl = sanitizeTextInput(req.body?.website_url, 500);
    const recruiterContact = sanitizeTextInput(req.body?.recruiter_contact, 200);
    const scamCategory = sanitizeTextInput(req.body?.scam_category, 100);
    const description = sanitizeTextInput(req.body?.description, 5000);
    const evidence = sanitizeTextInput(req.body?.evidence, 5000);
    const isAnonymous = Boolean(req.body?.is_anonymous);
    const consentAccepted = Boolean(req.body?.consent_accepted);

    if (!consentAccepted) {
      return res.status(400).json({ error: 'Please accept the privacy and moderation notice before submitting.' });
    }
    if (!companyName || companyName.length < 2) {
      return res.status(400).json({ error: 'Please enter the company or sender name.' });
    }
    if (!jobTitle || jobTitle.length < 2) {
      return res.status(400).json({ error: 'Please enter the job or internship title.' });
    }
    if (!scamCategory) {
      return res.status(400).json({ error: 'Please select a scam category.' });
    }
    if (!description || description.length < 20) {
      return res.status(400).json({ error: 'Please provide at least 20 characters describing what happened.' });
    }

    if (websiteUrl) {
      const urlCheck = validateSafeHttpUrl(websiteUrl);
      if (!urlCheck.valid) {
        return res.status(400).json({ error: `Website URL rejected: ${urlCheck.reason}` });
      }
    }

    const reportId = crypto.randomUUID();
    const now = new Date().toISOString();
    const storedUserId = isAnonymous || !req.authUser ? null : req.authUser.id;

    db.prepare(`
      INSERT INTO scam_reports (
        id, user_id, is_anonymous, company_name, job_title, website_url, recruiter_contact, scam_category, description, evidence, moderation_status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      reportId,
      storedUserId,
      isAnonymous ? 1 : 0,
      companyName,
      jobTitle,
      websiteUrl,
      recruiterContact,
      scamCategory,
      description,
      evidence,
      'PENDING_REVIEW',
      now
    );

    return res.status(201).json({
      report: {
        id: reportId,
        moderation_status: 'PENDING_REVIEW',
        is_anonymous: isAnonymous,
        created_at: now,
      },
      message:
        'Thank you. Your report has been stored securely for moderation review and will not be published publicly without verification.',
    });
  } catch (err) {
    console.error('Report submission error:', err);
    return res.status(500).json({ error: 'Unable to submit report right now.' });
  }
});

// ---------------- AWARENESS HUB ROUTE ----------------

app.get('/api/awareness', (_req, res) => {
  try {
    const rows = db.prepare('SELECT * FROM awareness_articles ORDER BY id ASC').all() as Array<
      Record<string, unknown>
    >;
    const articles = rows.map((r) => ({
      id: String(r.id),
      slug: String(r.slug),
      title: String(r.title),
      category: String(r.category),
      read_time: String(r.read_time),
      summary: String(r.summary),
      content: JSON.parse(String(r.content)),
      example_scam: String(r.example_scam),
      warning_signs: JSON.parse(String(r.warning_signs)),
      prevention_tips: JSON.parse(String(r.prevention_tips)),
      quiz: JSON.parse(String(r.quiz)),
      created_at: String(r.created_at),
    }));
    return res.json({ articles });
  } catch (err) {
    console.error('Awareness fetch error:', err);
    return res.status(500).json({ error: 'Unable to load awareness articles.' });
  }
});

// ---------------- CONTACT ROUTE ----------------

app.post('/api/contact', submitLimiter, (req, res) => {
  try {
    const name = sanitizeTextInput(req.body?.name, 120);
    const email = sanitizeTextInput(req.body?.email, 254).toLowerCase();
    const subject = sanitizeTextInput(req.body?.subject, 200);
    const message = sanitizeTextInput(req.body?.message, 4000);

    if (!name || name.length < 2) {
      return res.status(400).json({ error: 'Please enter your name.' });
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (!subject || subject.length < 3) {
      return res.status(400).json({ error: 'Please enter a subject.' });
    }
    if (!message || message.length < 15) {
      return res.status(400).json({ error: 'Please enter a message of at least 15 characters.' });
    }

    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    db.prepare(
      'INSERT INTO contact_messages (id, name, email, subject, message, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(id, name, email, subject, message, now);

    return res.status(201).json({
      id,
      message: 'Your inquiry has been received. Our safety team will review it shortly.',
    });
  } catch (err) {
    console.error('Contact submission error:', err);
    return res.status(500).json({ error: 'Unable to submit contact inquiry.' });
  }
});

// ---------------- VITE / STATIC SERVING ----------------

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ScamShield AI server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
