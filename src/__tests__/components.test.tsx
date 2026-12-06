import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { BrandLogo } from '../components/BrandLogo';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { ToastProvider, useToast } from '../components/ToastProvider';
import { RiskAndActionView } from '../components/RiskAndActionView';
import { IncidentReportView } from '../components/IncidentReportView';
import { IncidentHistory } from '../components/IncidentHistory';
import { makeAnalysis, makeIncident } from './fixtures';

function ToastTrigger() {
  const { pushToast } = useToast();
  return (
    <button
      type="button"
      onClick={() =>
        pushToast({ tone: 'success', title: 'Test Toast', description: 'hello' })
      }
    >
      push
    </button>
  );
}

function Bomb(): React.ReactElement {
  throw new Error('render exploded');
}

describe('BrandLogo', () => {
  it('renders full brand text by default', () => {
    render(<BrandLogo />);
    expect(screen.getByText('LIFEBridge')).toBeInTheDocument();
    expect(screen.getByText('AI')).toBeInTheDocument();
  });

  it('renders compact text when compact', () => {
    render(<BrandLogo compact />);
    expect(screen.getByText('LIFEBridge')).toBeInTheDocument();
    expect(screen.queryByText('AI')).not.toBeInTheDocument();
  });

  it('renders icon only when iconOnly', () => {
    const { container } = render(<BrandLogo iconOnly />);
    expect(container.querySelector('svg')).toBeInTheDocument();
    expect(screen.queryByText('LIFEBridge')).not.toBeInTheDocument();
  });

  it('marks the svg decorative for assistive tech', () => {
    const { container } = render(<BrandLogo />);
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });
});

describe('ErrorBoundary', () => {
  it('renders children when there is no error', () => {
    render(
      <ErrorBoundary>
        <div>healthy child</div>
      </ErrorBoundary>
    );
    expect(screen.getByText('healthy child')).toBeInTheDocument();
  });

  it('catches render errors and shows recovery UI with emergency notice', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <ErrorBoundary>
        <Bomb />
      </ErrorBoundary>
    );
    expect(screen.getByText('Application Safeguard Notice')).toBeInTheDocument();
    expect(screen.getByText(/call your local emergency number/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /recover workspace/i })).toBeInTheDocument();
    spy.mockRestore();
  });

  it('resets error state when recovery is clicked', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    let shouldThrow = true;
    function MaybeBomb() {
      if (shouldThrow) throw new Error('boom');
      return <div>recovered content</div>;
    }
    render(
      <ErrorBoundary>
        <MaybeBomb />
      </ErrorBoundary>
    );
    shouldThrow = false;
    fireEvent.click(screen.getByRole('button', { name: /recover workspace/i }));
    expect(screen.getByText('recovered content')).toBeInTheDocument();
    spy.mockRestore();
  });
});

describe('ToastProvider', () => {
  it('renders pushed toasts and dismisses them', async () => {
    render(
      <ToastProvider>
        <ToastTrigger />
      </ToastProvider>
    );
    fireEvent.click(screen.getByText('push'));
    expect(await screen.findByText('Test Toast')).toBeInTheDocument();
    expect(screen.getByText('hello')).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText('Dismiss notification'));
    await waitFor(() =>
      expect(screen.queryByText('Test Toast')).not.toBeInTheDocument()
    );
  });

});

describe('RiskAndActionView safety messaging', () => {
  const criticalIncident = makeIncident({
    analysis: makeAnalysis({
      urgency: 'critical',
      is_life_threatening_suspected: true,
      recommended_actions: ['Call 112 immediately', 'Do not move the person'],
    }),
  });

  it('shows incident id, urgency and recommended actions', () => {
    render(
      <RiskAndActionView incident={criticalIncident} onNavigate={() => {}} />
    );
    expect(screen.getByText('LB-TEST-001')).toBeInTheDocument();
    expect(screen.getByText(/Call 112 immediately/)).toBeInTheDocument();
  });

  it('labels demo records as simulations', () => {
    render(
      <RiskAndActionView
        incident={makeIncident({ source: 'demo_simulation' })}
        onNavigate={() => {}}
      />
    );
    expect(screen.getByText(/Demo Simulation/)).toBeInTheDocument();
    expect(screen.getByText(/Not a real emergency/)).toBeInTheDocument();
  });

  it('does not claim to dispatch emergency services', () => {
    const { container } = render(
      <RiskAndActionView incident={criticalIncident} onNavigate={() => {}} />
    );
    const text = container.textContent || '';
    expect(text).not.toMatch(/we (have )?(contacted|dispatched|alerted) (emergency|services|authorities)/i);
    expect(text).not.toMatch(/ambulance is on (its|the) way/i);
  });

  it('shows empty state when no incident is selected', () => {
    render(<RiskAndActionView incident={null} onNavigate={() => {}} />);
    expect(screen.getByText('No Incident Selected')).toBeInTheDocument();
  });
});

describe('IncidentReportView', () => {
  it('renders the structured report with disclaimer and export actions', () => {
    render(
      <IncidentReportView
        incident={makeIncident()}
        onStatusChange={() => {}}
        onNavigate={() => {}}
      />
    );
    expect(screen.getByText('Structured Incident Report')).toBeInTheDocument();
    expect(screen.getByText(/AI-Generated Information Notice/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Copy Report/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Download PDF/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Print/ })).toBeInTheDocument();
  });

  it('labels demo records as simulations in the export bar', () => {
    render(
      <IncidentReportView
        incident={makeIncident({ source: 'demo_simulation' })}
        onStatusChange={() => {}}
        onNavigate={() => {}}
      />
    );
    expect(screen.getByText(/Demo Simulation \(Not a real emergency\)/)).toBeInTheDocument();
  });

  it('shows empty state when no incident is selected', () => {
    render(
      <IncidentReportView incident={null} onStatusChange={() => {}} onNavigate={() => {}} />
    );
    expect(screen.getByText('No Incident Report Selected')).toBeInTheDocument();
  });
});

describe('IncidentHistory filtering', () => {
  it('filters incidents by search query', () => {
    const incidents = [
      makeIncident({ id: 'a', incident_id: 'LB-AAA', analysis: makeAnalysis({ summary: 'fire at warehouse' }) }),
      makeIncident({ id: 'b', incident_id: 'LB-BBB', analysis: makeAnalysis({ summary: 'medical collapse' }) }),
    ];
    render(
      <IncidentHistory
        incidents={incidents}
        onSelectIncident={() => {}}
        onStatusChange={() => {}}
        onNavigate={() => {}}
      />
    );
    const search = screen.getByLabelText(/search/i);
    fireEvent.change(search, { target: { value: 'warehouse' } });
    expect(screen.getByText('LB-AAA')).toBeInTheDocument();
    expect(screen.queryByText('LB-BBB')).not.toBeInTheDocument();
  });
});
