import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { SmartIntake } from '../components/SmartIntake';
import { makeAnalysis } from './fixtures';

const fetchMock = vi.fn();

function renderIntake(overrides: Partial<Parameters<typeof SmartIntake>[0]> = {}) {
  const onAnalysisComplete = vi.fn();
  const onRunBuiltInDemo = vi.fn();
  const utils = render(
    <SmartIntake
      region="IN"
      geminiConfigured={true}
      onAnalysisComplete={onAnalysisComplete}
      onRunBuiltInDemo={onRunBuiltInDemo}
      {...overrides}
    />
  );
  return { onAnalysisComplete, onRunBuiltInDemo, ...utils };
}

async function fillValidTextSubmission() {
  fireEvent.change(screen.getByLabelText('Emergency narrative'), {
    target: { value: 'A man collapsed near the market and is not breathing.' },
  });
  fireEvent.click(screen.getByRole('checkbox'));
}

describe('SmartIntake', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
    fetchMock.mockReset();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders all four intake modes and the 112 safety banner', () => {
    renderIntake();
    for (const label of ['Text Description', 'Voice Input', 'Upload Image', 'Upload Document']) {
      expect(screen.getAllByText(label).length).toBeGreaterThan(0);
    }
    expect(screen.getByText(/Life-threatening\? Call/)).toBeInTheDocument();
    expect(screen.getByText('112')).toBeInTheDocument();
  });

  it('shows demo-mode guidance when Gemini is not configured', () => {
    renderIntake({ geminiConfigured: false });
    expect(screen.getByText(/Gemini API Key Not Configured/)).toBeInTheDocument();
  });

  it('blocks submission with no inputs', async () => {
    renderIntake();
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: /Analyze Emergency with Gemini/ }));
    expect(
      await screen.findByText(/Provide a description or attach/)
    ).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('requires privacy consent before submitting', async () => {
    renderIntake();
    fireEvent.change(screen.getByLabelText('Emergency narrative'), {
      target: { value: 'Fire in the building.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Analyze Emergency with Gemini/ }));
    expect(
      await screen.findByText(/Confirm the safety & processing consent/)
    ).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('submits text intake and builds a live_ai incident record', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ analysis: makeAnalysis() }),
    });
    const { onAnalysisComplete } = renderIntake();
    await fillValidTextSubmission();
    fireEvent.click(screen.getByRole('button', { name: /Analyze Emergency with Gemini/ }));

    await waitFor(() => expect(onAnalysisComplete).toHaveBeenCalledTimes(1));
    const record = onAnalysisComplete.mock.calls[0][0];
    expect(record.source).toBe('live_ai');
    expect(record.incident_id).toBe('LB-TEST-001');
    expect(record.inputModalities).toEqual(['text']);
    expect(record.status).toBe('active');
    expect(record.aiDisclaimer).toBeTruthy();

    const [, init] = fetchMock.mock.calls[0];
    expect(init.method).toBe('POST');
    expect(init.body).toBeInstanceOf(FormData);
    expect((init.body as FormData).get('regionHint')).toBe('IN');
  });

  it('surfaces server error messages on API failure', async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 503,
      json: async () => ({
        error: 'Gemini API key is not configured on the server.',
        code: 'GEMINI_NOT_CONFIGURED',
      }),
    });
    renderIntake();
    await fillValidTextSubmission();
    fireEvent.click(screen.getByRole('button', { name: /Analyze Emergency with Gemini/ }));

    expect(
      await screen.findByText(/Gemini API key is not configured/)
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Inspect Built-in Meerut Demo Simulation/ })
    ).toBeInTheDocument();
  });

  it('handles network failure with a user-friendly message', async () => {
    fetchMock.mockRejectedValue(new Error('fetch failed'));
    renderIntake();
    await fillValidTextSubmission();
    fireEvent.click(screen.getByRole('button', { name: /Analyze Emergency with Gemini/ }));

    expect(
      await screen.findByText(/Network error\. Please check your internet connection/)
    ).toBeInTheDocument();
  });

  it('rejects unsupported document uploads client-side', () => {
    const { container } = renderIntake();
    const docInput = container.querySelector<HTMLInputElement>(
      'input[accept*=".pdf"]'
    );
    expect(docInput).not.toBeNull();
    const badFile = new File(['MZ'], 'malware.exe', { type: 'application/x-msdownload' });
    fireEvent.change(docInput!, { target: { files: [badFile] } });
    expect(screen.getByText(/Unsupported file "malware\.exe"/)).toBeInTheDocument();
  });

  it('rejects oversized image uploads client-side', () => {
    const { container } = renderIntake();
    const imgInput = container.querySelector<HTMLInputElement>(
      'input[accept*="image/jpeg"]'
    );
    expect(imgInput).not.toBeNull();
    const bigFile = new File([new Uint8Array(13 * 1024 * 1024)], 'big.png', {
      type: 'image/png',
    });
    fireEvent.change(imgInput!, { target: { files: [bigFile] } });
    expect(screen.getByText(/Image exceeds 12 MB limit/)).toBeInTheDocument();
  });

  it('rejects non-audio files in the audio uploader', () => {
    const { container } = renderIntake();
    const audioInput = container.querySelector<HTMLInputElement>(
      'input[accept="audio/*"]'
    );
    expect(audioInput).not.toBeNull();
    const badFile = new File(['x'], 'notes.txt', { type: 'text/plain' });
    fireEvent.change(audioInput!, { target: { files: [badFile] } });
    expect(screen.getByText(/Unsupported audio file/)).toBeInTheDocument();
  });
});
