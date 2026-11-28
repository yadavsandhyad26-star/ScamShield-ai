import { jsPDF } from 'jspdf';
import type { AnalysisRecord } from '../types';

export function downloadAnalysisPdf(analysis: AnalysisRecord): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 44;
  const maxWidth = pageWidth - margin * 2;
  let y = 52;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 50) {
      doc.addPage();
      y = 50;
    }
  };

  const writeWrapped = (text: string, fontSize: number, color: [number, number, number], bold = false) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(fontSize);
    doc.setTextColor(color[0], color[1], color[2]);
    const lines = doc.splitTextToSize(text, maxWidth) as string[];
    const lineHeight = fontSize * 1.4;
    for (const line of lines) {
      ensureSpace(lineHeight);
      doc.text(line, margin, y);
      y += lineHeight;
    }
  };

  // Header bar
  doc.setFillColor(16, 27, 50);
  doc.rect(0, 0, pageWidth, 84, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(255, 255, 255);
  doc.text('ScamShield AI — Risk Assessment Report', margin, 38);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(200, 212, 235);
  doc.text(`Generated: ${new Date(analysis.created_at).toLocaleString()}   |   Report ID: ${analysis.id.slice(0, 8)}`, margin, 60);

  y = 112;

  // Risk summary box
  doc.setDrawColor(218, 224, 235);
  doc.setFillColor(247, 249, 252);
  doc.roundedRect(margin, y, maxWidth, 72, 6, 6, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  const scoreColor: [number, number, number] =
    analysis.risk_score >= 75
      ? [229, 72, 77]
      : analysis.risk_score >= 50
        ? [217, 119, 6]
        : analysis.risk_score >= 25
          ? [202, 138, 4]
          : [22, 163, 106];
  doc.setTextColor(scoreColor[0], scoreColor[1], scoreColor[2]);
  doc.text(`${analysis.risk_score} / 100`, margin + 16, y + 34);

  doc.setFontSize(12);
  doc.text(`${analysis.risk_category} RISK`, margin + 16, y + 54);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(51, 65, 85);
  doc.text(`Company: ${analysis.company_name || 'Not specified'}`, margin + 165, y + 26);
  doc.text(`Role: ${analysis.job_title || 'Not specified'}`, margin + 165, y + 42);
  doc.text(`Analysis Mode: ${analysis.analysis_type.replace(/_/g, ' ')}   |   Confidence: ${analysis.confidence_level}`, margin + 165, y + 58);

  y += 96;

  // AI Verdict
  writeWrapped('AI Verdict', 13, [16, 27, 50], true);
  y += 4;
  writeWrapped(analysis.ai_verdict, 10.5, [45, 55, 72]);
  y += 10;

  if (analysis.most_important_warning) {
    writeWrapped(`Key Warning: ${analysis.most_important_warning}`, 10.5, [185, 28, 28], true);
    y += 12;
  }

  // Category Breakdown
  writeWrapped('Category Risk Breakdown (0 - 100)', 13, [16, 27, 50], true);
  y += 6;
  const categories = [
    ['Payment Risk', analysis.category_breakdown.payment_risk],
    ['Identity & Recruiter Risk', analysis.category_breakdown.identity_risk],
    ['Communication Risk', analysis.category_breakdown.communication_risk],
    ['Job Authenticity Risk', analysis.category_breakdown.job_authenticity_risk],
    ['Data Privacy Risk', analysis.category_breakdown.data_privacy_risk],
    ['Link & Website Risk', analysis.category_breakdown.link_risk],
  ] as const;

  for (const [label, val] of categories) {
    ensureSpace(18);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(51, 65, 85);
    doc.text(`${label}: ${val}/100`, margin + 8, y);
    y += 16;
  }
  y += 8;

  // Detected Red Flags
  writeWrapped(`Detected Red Flags (${analysis.detected_flags.length})`, 13, [16, 27, 50], true);
  y += 6;
  if (analysis.detected_flags.length === 0) {
    writeWrapped('No major fraud indicators were detected in the submitted text.', 10, [71, 85, 105]);
  } else {
    analysis.detected_flags.forEach((flag, idx) => {
      ensureSpace(54);
      writeWrapped(`${idx + 1}. [${flag.severity}] ${flag.title}`, 11, [16, 27, 50], true);
      writeWrapped(`Phrase: "${flag.evidence}"`, 9.5, [100, 116, 139]);
      writeWrapped(`Risk: ${flag.explanation || flag.why_suspicious}`, 10, [51, 65, 85]);
      y += 6;
    });
  }
  y += 8;

  // Recommendations
  writeWrapped('Safety Recommendations', 13, [16, 27, 50], true);
  y += 6;
  analysis.recommendations.forEach((rec) => {
    writeWrapped(`• ${rec}`, 10, [30, 41, 59]);
    y += 2;
  });

  if (analysis.positive_indicators.length > 0) {
    y += 8;
    writeWrapped('Positive Indicators Observed', 13, [16, 27, 50], true);
    y += 6;
    analysis.positive_indicators.forEach((item) => {
      writeWrapped(`• ${item}`, 10, [22, 101, 52]);
      y += 2;
    });
  }

  y += 10;
  writeWrapped('Important Notice & Limitations', 11, [100, 116, 139], true);
  y += 3;
  writeWrapped(
    'A low risk score does not guarantee an offer is genuine, and a high risk score does not independently prove criminal fraud. Always verify employers via official corporate channels.',
    9,
    [100, 116, 139]
  );

  const safeSlug = (analysis.company_name || 'offer-assessment').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  doc.save(`scamshield-report-${safeSlug}.pdf`);
}
