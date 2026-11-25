import React from 'react';
import { AlertTriangle, BellPlus, CheckCircle2 } from 'lucide-react';
import { AnomalyAlert, BudgetRule, Currency } from '../types/finops';
import { formatMoney } from '../utils/formatters';

interface BudgetsAlertsScreenProps {
  budgets: BudgetRule[];
  alerts: AnomalyAlert[];
  currency: Currency;
  fxRate: number;
  onUpdateThreshold: (id: string, thresholdPct: number) => void;
  onSimulateAlert: () => void;
  onResolveAlert: (id: string) => void;
}

export function BudgetsAlertsScreen({
  budgets,
  alerts,
  currency,
  fxRate,
  onUpdateThreshold,
  onSimulateAlert,
  onResolveAlert,
}: BudgetsAlertsScreenProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <p className="text-xs text-slate-400">
            Spend Guardrails & Anomaly Detection · Team and Project Thresholds
          </p>
          <h2 className="font-display text-2xl font-semibold text-white">
            Budgets & Alerts
          </h2>
        </div>

        <button
          type="button"
          onClick={onSimulateAlert}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#7C3AED] px-4 py-2 text-xs font-semibold text-white hover:bg-[#6D28D9]"
        >
          <BellPlus className="h-3.5 w-3.5" />
          <span>Simulate Spike Alert</span>
        </button>
      </div>

      {/* Budgets Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {budgets.map((b) => {
          const pct = (b.currentSpendUsd / b.monthlyLimitUsd) * 100;
          const isOver = pct >= 100;
          const isWarn = !isOver && pct >= b.alertThresholdPct;

          return (
            <div key={b.id} className="glass-surface rounded-2xl p-5 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-xs text-slate-400">{b.scopeType}</span>
                  <h3 className="font-display text-base font-semibold text-white">
                    {b.scopeName}
                  </h3>
                </div>
                <span
                  className={`text-xs font-semibold ${
                    isOver
                      ? 'text-[#EF4444]'
                      : isWarn
                        ? 'text-[#F59E0B]'
                        : 'text-[#22C55E]'
                  }`}
                >
                  {isOver ? 'Exceeded' : isWarn ? 'Near Limit' : 'On Track'}
                </span>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1.5 tabular-nums font-mono">
                  <span className="text-white">
                    {formatMoney(b.currentSpendUsd, currency, fxRate, 0)} spent
                  </span>
                  <span className="text-slate-400">
                    Limit {formatMoney(b.monthlyLimitUsd, currency, fxRate, 0)}
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-white/10 overflow-hidden">
                  <div
                    className={`h-full ${
                      isOver ? 'bg-[#EF4444]' : isWarn ? 'bg-[#F59E0B]' : 'bg-[#7C3AED]'
                    }`}
                    style={{ width: `${Math.min(100, pct)}%` }}
                  />
                </div>
                <p className="mt-2 text-xs text-slate-400 font-mono tabular-nums">
                  EOM Forecast: {formatMoney(b.forecastEndOfMonthUsd, currency, fxRate, 0)} (
                  {pct.toFixed(0)}% used)
                </p>
              </div>

              <div className="border-t border-white/10 pt-3">
                <div className="flex justify-between text-xs mb-1">
                  <label htmlFor={`th-${b.id}`} className="text-slate-400">
                    Alert Threshold
                  </label>
                  <span className="font-mono text-white tabular-nums">
                    {b.alertThresholdPct}%
                  </span>
                </div>
                <input
                  id={`th-${b.id}`}
                  type="range"
                  min={50}
                  max={100}
                  step={5}
                  value={b.alertThresholdPct}
                  onChange={(e) => onUpdateThreshold(b.id, Number(e.target.value))}
                  className="w-full"
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Anomaly Feed */}
      <section className="glass-surface rounded-2xl p-5">
        <h3 className="font-display text-base font-semibold text-white border-b border-white/10 pb-3">
          Cost Anomaly & Drift Feed
        </h3>
        <div className="divide-y divide-white/10">
          {alerts.map((al) => (
            <div
              key={al.id}
              className="py-4 flex flex-wrap items-start justify-between gap-4 first:pt-3 last:pb-1"
            >
              <div className="space-y-1 max-w-2xl">
                <div className="flex items-center gap-2 text-xs">
                  {al.severity === 'Resolved' ? (
                    <CheckCircle2 className="h-4 w-4 text-[#22C55E]" />
                  ) : (
                    <AlertTriangle
                      className={`h-4 w-4 ${
                        al.severity === 'Alert' ? 'text-[#EF4444]' : 'text-[#F59E0B]'
                      }`}
                    />
                  )}
                  <span
                    className={`font-semibold ${
                      al.severity === 'Resolved'
                        ? 'text-[#22C55E]'
                        : al.severity === 'Alert'
                          ? 'text-[#EF4444]'
                          : 'text-[#F59E0B]'
                    }`}
                  >
                    {al.severity}
                  </span>
                  <span className="text-slate-500">·</span>
                  <span className="font-mono text-slate-400">{al.timestamp}</span>
                  <span className="text-slate-500">·</span>
                  <span className="text-slate-300">{al.resource}</span>
                </div>
                <p className="text-sm font-semibold text-white">{al.title}</p>
                <p className="text-xs text-slate-300">
                  {al.deltaDescription} — {al.evidence}
                </p>
              </div>

              {al.severity !== 'Resolved' && (
                <button
                  type="button"
                  onClick={() => onResolveAlert(al.id)}
                  className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10 shrink-0"
                >
                  Acknowledge
                </button>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
