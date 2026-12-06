import type { IncidentRecord } from '../types/emergency';

export function formatIncidentPlainText(record: IncidentRecord): string {
  const a = record.analysis;
  const lines: string[] = [
    `LIFEBridge AI — STRUCTURED INCIDENT REPORT`,
    `============================================================`,
    `Incident ID: ${record.incident_id}`,
    `Record Type: ${record.source === 'demo_simulation' ? 'DEMO SIMULATION (Not a real emergency)' : 'AI-Assisted Analysis'}`,
    `Category: ${a.category.replace('_', ' ').toUpperCase()}`,
    `Priority / Urgency: ${a.urgency.toUpperCase()}`,
    `Status: ${record.status.toUpperCase()}`,
    `Generated: ${new Date(record.createdAtIso).toLocaleString()}`,
    `Location Provided: ${a.location.address || 'Not provided'}`,
    a.location.latitude !== null && a.location.longitude !== null
      ? `Coordinates: ${a.location.latitude}, ${a.location.longitude}`
      : `Coordinates: Not verified / not provided`,
    `People Affected: ${a.people_affected !== null ? a.people_affected : 'Unknown'}`,
    ``,
    `RESPONDER BRIEFING`,
    `------------------`,
    a.responder_briefing,
    ``,
    `INCIDENT SUMMARY`,
    `----------------`,
    a.summary,
    ``,
    `WHY THIS PRIORITY WAS ASSIGNED`,
    `------------------------------`,
    ...(a.urgency_reasons.length > 0 ? a.urgency_reasons.map((r) => `• ${r}`) : ['• No additional reasons listed']),
    ``,
    `EXTRACTED CONFIRMED FACTS`,
    `-------------------------`,
    ...(a.extracted_facts.length > 0 ? a.extracted_facts.map((f) => `• ${f}`) : ['• None extracted']),
    ``,
    `UNCERTAIN INFORMATION`,
    `---------------------`,
    ...(a.uncertain_information.length > 0 ? a.uncertain_information.map((u) => `• ${u}`) : ['• None flagged']),
    ``,
    `MISSING INFORMATION`,
    `-------------------`,
    ...(a.missing_information.length > 0 ? a.missing_information.map((m) => `• ${m}`) : ['• None flagged']),
    ``,
    `RECOMMENDED IMMEDIATE ACTIONS`,
    `-----------------------------`,
    ...(a.recommended_actions.length > 0 ? a.recommended_actions.map((act, i) => `${i + 1}. ${act}`) : ['1. Contact local emergency services (112 in India).']),
    ``,
    `NOTICE`,
    `------`,
    record.aiDisclaimer,
  ];
  return lines.join('\n');
}

export async function downloadIncidentPdf(record: IncidentRecord): Promise<void> {
  // jsPDF is heavy (~350KB); load it on demand so it stays out of the main bundle.
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const a = record.analysis;
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 44;
  const contentWidth = pageWidth - margin * 2;
  let y = 52;

  const ensureSpace = (needed = 36) => {
    if (y + needed > pageHeight - 48) {
      doc.addPage();
      y = 48;
    }
  };

  const addHeading = (title: string) => {
    ensureSpace(32);
    y += 10;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text(title, margin, y);
    y += 6;
    doc.setDrawColor(203, 213, 225);
    doc.line(margin, y, pageWidth - margin, y);
    y += 14;
  };

  const addParagraph = (text: string, size = 10, color: [number, number, number] = [51, 65, 85]) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(size);
    doc.setTextColor(...color);
    const wrapped = doc.splitTextToSize(text, contentWidth);
    for (const line of wrapped) {
      ensureSpace(16);
      doc.text(line, margin, y);
      y += 14;
    }
  };

  const addList = (items: string[], emptyText: string) => {
    if (!items || items.length === 0) {
      addParagraph(`• ${emptyText}`, 10, [100, 116, 139]);
      return;
    }
    for (const item of items) {
      const wrapped = doc.splitTextToSize(`• ${item}`, contentWidth - 8);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(51, 65, 85);
      for (const line of wrapped) {
        ensureSpace(16);
        doc.text(line, margin + 4, y);
        y += 14;
      }
    }
  };

  // Header band
  doc.setFillColor(7, 17, 31);
  doc.rect(0, 0, pageWidth, 88, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(34, 211, 238);
  doc.text('LIFEBridge AI', margin, 36);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(226, 232, 240);
  doc.text('Structured Emergency Intelligence Report (AI-Assisted Preliminary Briefing)', margin, 54);
  doc.text(
    `Incident ID: ${record.incident_id}  |  Priority: ${a.urgency.toUpperCase()}  |  Category: ${a.category.replace('_', ' ').toUpperCase()}`,
    margin,
    72
  );

  y = 112;

  if (record.source === 'demo_simulation') {
    doc.setFillColor(255, 237, 213);
    doc.rect(margin, y - 12, contentWidth, 24, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(154, 52, 18);
    doc.text('DEMONSTRATION RECORD — Simulated scenario for evaluation only, not a real emergency.', margin + 8, y + 3);
    y += 26;
  }

  addHeading('1. Responder Briefing & Metadata');
  addParagraph(
    `Created: ${new Date(record.createdAtIso).toLocaleString()}  |  Status: ${record.status.toUpperCase()}  |  People Affected: ${a.people_affected !== null ? a.people_affected : 'Unknown'}`,
    9.5,
    [71, 85, 105]
  );
  addParagraph(`Location Provided: ${a.location.address || 'Not provided'}`, 10, [15, 23, 42]);
  y += 4;
  addParagraph(a.responder_briefing, 10.5, [15, 23, 42]);

  addHeading('2. Incident Summary');
  addParagraph(a.summary);

  addHeading('3. Priority Rationale & Risk Indicators');
  addList([...a.urgency_reasons, ...a.risk_indicators], 'No specific risk indicators extracted.');

  addHeading('4. Extracted Confirmed Facts');
  addList(a.extracted_facts, 'No confirmed facts extracted.');

  addHeading('5. Uncertain & Missing Information');
  addList(
    [
      ...a.uncertain_information.map((u) => `[Uncertain] ${u}`),
      ...a.missing_information.map((m) => `[Missing] ${m}`),
    ],
    'No uncertainties or missing details flagged.'
  );

  addHeading('6. Recommended Immediate Actions');
  addList(a.recommended_actions, 'Contact local emergency dispatch immediately.');

  addHeading('7. AI Safety & Verification Notice');
  addParagraph(record.aiDisclaimer, 9, [100, 116, 139]);

  doc.save(`LIFEBridge-Report-${record.incident_id}.pdf`);
}
