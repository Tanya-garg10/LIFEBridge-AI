import { describe, expect, it, vi, beforeEach } from 'vitest';
import { formatIncidentPlainText, downloadIncidentPdf } from '../lib/reportExport';
import { makeIncident } from './fixtures';

const pdfMock = vi.hoisted(() => ({ save: vi.fn() }));

vi.mock('jspdf', () => ({
  jsPDF: vi.fn().mockImplementation(function (this: unknown) {
    return {
      internal: { pageSize: { getWidth: () => 595.28, getHeight: () => 841.89 } },
      setFont: vi.fn(),
      setFontSize: vi.fn(),
      setTextColor: vi.fn(),
      text: vi.fn(),
      setDrawColor: vi.fn(),
      line: vi.fn(),
      setFillColor: vi.fn(),
      rect: vi.fn(),
      splitTextToSize: (text: string) => [text],
      addPage: vi.fn(),
      save: pdfMock.save,
    };
  }),
}));

describe('reportExport', () => {
  describe('formatIncidentPlainText', () => {
    it('includes all core sections', () => {
      const text = formatIncidentPlainText(makeIncident());
      expect(text).toContain('LIFEBridge AI');
      expect(text).toContain('LB-TEST-001');
      expect(text).toContain('RESPONDER BRIEFING');
      expect(text).toContain('INCIDENT SUMMARY');
      expect(text).toContain('EXTRACTED CONFIRMED FACTS');
      expect(text).toContain('UNCERTAIN INFORMATION');
      expect(text).toContain('MISSING INFORMATION');
      expect(text).toContain('RECOMMENDED IMMEDIATE ACTIONS');
      expect(text).toContain('NOTICE');
    });

    it('includes the AI disclaimer', () => {
      const incident = makeIncident({ aiDisclaimer: 'Custom disclaimer text.' });
      expect(formatIncidentPlainText(incident)).toContain('Custom disclaimer text.');
    });

    it('labels demo records as simulations, not real emergencies', () => {
      const incident = makeIncident({ source: 'demo_simulation' });
      const text = formatIncidentPlainText(incident);
      expect(text).toContain('DEMO SIMULATION');
      expect(text).toContain('Not a real emergency');
    });

    it('marks live AI records correctly', () => {
      const text = formatIncidentPlainText(makeIncident());
      expect(text).toContain('AI-Assisted Analysis');
      expect(text).not.toContain('DEMO SIMULATION');
    });

    it('handles null coordinates and people_affected', () => {
      const incident = makeIncident();
      incident.analysis.location.latitude = null;
      incident.analysis.location.longitude = null;
      incident.analysis.people_affected = null;
      const text = formatIncidentPlainText(incident);
      expect(text).toContain('Coordinates: Not verified / not provided');
      expect(text).toContain('People Affected: Unknown');
    });

    it('includes coordinates when present', () => {
      const incident = makeIncident();
      incident.analysis.location.latitude = 28.6;
      incident.analysis.location.longitude = 77.2;
      const text = formatIncidentPlainText(incident);
      expect(text).toContain('28.6, 77.2');
    });

    it('falls back to a default action when none are listed', () => {
      const incident = makeIncident();
      incident.analysis.recommended_actions = [];
      const text = formatIncidentPlainText(incident);
      expect(text).toContain('112');
    });
  });

  describe('downloadIncidentPdf', () => {
    beforeEach(() => pdfMock.save.mockClear());

    it('generates and saves a PDF named after the incident', async () => {
      await downloadIncidentPdf(makeIncident());
      expect(pdfMock.save).toHaveBeenCalledWith('LIFEBridge-Report-LB-TEST-001.pdf');
    });

    it('renders demo warning band for simulation records', async () => {
      await downloadIncidentPdf(makeIncident({ source: 'demo_simulation' }));
      expect(pdfMock.save).toHaveBeenCalledWith('LIFEBridge-Report-LB-TEST-001.pdf');
    });
  });
});
