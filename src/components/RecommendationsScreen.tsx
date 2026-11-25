import React, { useState } from 'react';
import { Check, ShieldAlert, X } from 'lucide-react';
import { Currency, Recommendation, RecommendationStatus } from '../types/finops';
import { formatMoney } from '../utils/formatters';

interface RecommendationsScreenProps {
  recommendations: Recommendation[];
  currency: Currency;
  fxRate: number;
  onUpdateStatus: (id: string, status: RecommendationStatus) => void;
}

export function RecommendationsScreen({
  recommendations,
  currency,
  fxRate,
  onUpdateStatus,
}: RecommendationsScreenProps) {
  const [filter, setFilter] = useState<'all' | RecommendationStatus>('all');
  const [inspectedId, setInspectedId] = useState<string>(recommendations[0]?.id ?? '');

  const filtered = recommendations.filter(
    (r) => filter === 'all' || r.status === filter
  );
  const inspected =
    filtered.find((r) => r.id === inspectedId) ?? filtered[0] ?? null;

  const confidenceColor = (conf: Recommendation['confidence']) => {
    if (conf === 'High') return 'text-[#22C55E]';
    if (conf === 'Medium') return 'text-[#F59E0B]';
    return 'text-slate-400';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <p className="text-xs text-slate-400">
            Evidence-Backed Optimization · Data Window, Confidence & Risk Notes Required
          </p>
          <h2 className="font-display text-2xl font-semibold text-white">
            Recommendations
          </h2>
        </div>

        <div className="flex flex-wrap items-center rounded-lg border border-white/15 bg-[#120E24]/80 p-0.5">
          {(['all', 'Actionable', 'Insufficient Data', 'Applied', 'Dismissed'] as const).map(
            (st) => (
              <button
                key={st}
                type="button"
                onClick={() => setFilter(st)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  filter === st
                    ? 'bg-[#7C3AED] text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {st === 'all' ? 'All' : st}
              </button>
            )
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-7 space-y-3">
          {filtered.length === 0 ? (
            <div className="glass-surface rounded-2xl p-8 text-center text-xs text-slate-400">
              No recommendations in "{filter}" state.
            </div>
          ) : (
            filtered.map((rec) => {
              const isSelected = inspected?.id === rec.id;
              return (
                <div
                  key={rec.id}
                  onClick={() => setInspectedId(rec.id)}
                  className={`glass-surface glass-surface-interactive cursor-pointer rounded-2xl p-5 ${
                    isSelected ? 'border-[#A78BFA]/50 bg-[#7C3AED]/10' : ''
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-slate-400">
                      {rec.category} · {rec.dataWindow}
                    </span>
                    <span className={`font-semibold ${confidenceColor(rec.confidence)}`}>
                      Confidence: {rec.confidence}
                    </span>
                  </div>

                  <h3 className="mt-2 font-display text-base font-semibold text-white">
                    {rec.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-400">{rec.targetResource}</p>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
                    {rec.status === 'Insufficient Data' ? (
                      <span className="text-xs font-medium text-[#F59E0B]">
                        Withholding estimate until 72h baseline completes
                      </span>
                    ) : (
                      <span className="font-mono text-sm font-semibold text-[#22C55E] tabular-nums">
                        Est. Saving: {formatMoney(rec.estimatedMonthlySavingUsd, currency, fxRate, 0)}/mo
                      </span>
                    )}

                    <span className="text-xs font-medium text-slate-300">
                      Status: {rec.status}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Evidence Drawer */}
        <div className="lg:col-span-5">
          {inspected && (
            <div className="glass-surface rounded-2xl p-5 space-y-4">
              <div className="border-b border-white/10 pb-3">
                <p className="text-xs text-slate-400">
                  Evidence Audit · {inspected.dataWindow}
                </p>
                <h3 className="mt-1 font-display text-base font-semibold text-white">
                  {inspected.title}
                </h3>
              </div>

              <p className="text-sm leading-relaxed text-slate-200">
                {inspected.evidenceSummary}
              </p>

              <div className="grid grid-cols-2 gap-3 border-y border-white/10 py-3">
                {inspected.evidenceMetrics.map((m) => (
                  <div key={m.label}>
                    <div className="text-xs text-slate-400">{m.label}</div>
                    <div className="font-mono text-sm font-medium text-white tabular-nums">
                      {m.value}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-start gap-2 text-xs text-slate-300">
                <ShieldAlert className="h-4 w-4 shrink-0 text-[#F59E0B] mt-0.5" />
                <div>
                  <span className="font-semibold text-white">Risk Note: </span>
                  {inspected.insufficientReason ?? inspected.riskNote}
                </div>
              </div>

              {inspected.status === 'Actionable' && (
                <div className="flex items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => onUpdateStatus(inspected.id, 'Applied')}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#7C3AED] px-4 py-2 text-xs font-semibold text-white hover:bg-[#6D28D9]"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>Mark Applied</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateStatus(inspected.id, 'Dismissed')}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/15 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-white/10"
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>Dismiss</span>
                  </button>
                </div>
              )}

              {(inspected.status === 'Applied' || inspected.status === 'Dismissed') && (
                <button
                  type="button"
                  onClick={() => onUpdateStatus(inspected.id, 'Actionable')}
                  className="w-full rounded-lg border border-white/15 px-4 py-2 text-xs font-medium text-slate-200 hover:bg-white/10"
                >
                  Reopen Recommendation
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
