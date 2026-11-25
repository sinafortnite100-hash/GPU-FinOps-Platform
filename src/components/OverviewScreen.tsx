import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Download,
  HelpCircle,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  Currency,
  DailySpendPoint,
  GpuNode,
  InferenceWorkload,
  Recommendation,
  ScreenId,
  TimeWindow,
} from '../types/finops';
import {
  convertUsd,
  formatDailySpendToCsv,
  formatInt,
  formatMoney,
} from '../utils/formatters';

interface OverviewScreenProps {
  currency: Currency;
  fxRate: number;
  timeWindow: TimeWindow;
  onChangeTimeWindow: (w: TimeWindow) => void;
  nodes: GpuNode[];
  workloads: InferenceWorkload[];
  recommendations: Recommendation[];
  dailySeries: DailySpendPoint[];
  onNavigate: (screen: ScreenId) => void;
}

export function OverviewScreen({
  currency,
  fxRate,
  timeWindow,
  onChangeTimeWindow,
  nodes,
  workloads,
  recommendations,
  dailySeries,
  onNavigate,
}: OverviewScreenProps) {
  const [showUtilCaveat, setShowUtilCaveat] = useState(false);

  const windowFactor = timeWindow === '24h' ? 1 : timeWindow === '7d' ? 7 : 30;
  const dailyGpuSpendUsd = nodes.reduce((acc, n) => acc + n.hourlyCostUsd * 24, 0);
  const windowSpendUsd = dailyGpuSpendUsd * windowFactor;
  const mtdSpendUsd = dailyGpuSpendUsd * 25;

  const dailyRequests = workloads.reduce((acc, w) => acc + w.requests24h, 0);
  const dailyTokensMillions = workloads.reduce(
    (acc, w) =>
      acc + (w.requests24h * (w.avgInputTokens + w.avgOutputTokens)) / 1_000_000,
    0
  );

  const blendedPer1MUsd =
    dailyTokensMillions > 0 ? dailyGpuSpendUsd / dailyTokensMillions : 0;

  const avgSmiUtil =
    nodes.length > 0
      ? nodes.reduce((acc, n) => acc + n.nvidiaSmiUtilPct, 0) / nodes.length
      : 0;
  const avgSmEfficiency =
    nodes.length > 0
      ? nodes.reduce((acc, n) => acc + n.estimatedSmEfficiencyPct, 0) / nodes.length
      : 0;

  const idleNodes = nodes.filter((n) => n.status === 'Idle Waste');
  const actionableRecs = recommendations.filter((r) => r.status === 'Actionable');
  const potentialMonthlySavingsUsd = actionableRecs.reduce(
    (acc, r) => acc + r.estimatedMonthlySavingUsd,
    0
  );

  // Day-over-day percentage change from DAILY_SPEND_SERIES
  const latestDay = dailySeries.length >= 1 ? dailySeries[dailySeries.length - 1] : null;
  const prevDay = dailySeries.length >= 2 ? dailySeries[dailySeries.length - 2] : null;
  const spendDeltaPct =
    latestDay && prevDay && prevDay.selfHostedUsd > 0
      ? ((latestDay.selfHostedUsd - prevDay.selfHostedUsd) / prevDay.selfHostedUsd) * 100
      : null;

  // Chart math
  const chartPoints = timeWindow === '7d' ? dailySeries.slice(-7) : dailySeries;
  const maxExternal = Math.max(...chartPoints.map((d) => d.externalApiEquivalentUsd), 100);
  const chartWidth = 680;
  const chartHeight = 220;
  const padLeft = 44;
  const padBottom = 28;
  const padTop = 16;
  const plotW = chartWidth - padLeft - 16;
  const plotH = chartHeight - padBottom - padTop;

  const buildPolyline = (getter: (d: DailySpendPoint) => number) =>
    chartPoints
      .map((pt, idx) => {
        const x =
          padLeft +
          (chartPoints.length > 1 ? (idx / (chartPoints.length - 1)) * plotW : plotW / 2);
        const y = padTop + plotH - (getter(pt) / maxExternal) * plotH;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');

  const handleExportCsv = () => {
    const csvContent = formatDailySpendToCsv(chartPoints, currency, fxRate);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ai-gpu-finops-cost-${timeWindow}-${currency.toLowerCase()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div className="space-y-1">
          <p className="text-xs text-slate-400">
            Synthetic Dataset · {nodes.length} monitored GPUs · {workloads.length} inference adapters
          </p>
          <h2 className="font-display text-2xl font-semibold tracking-tight text-white">
            Inference Spend & Fleet Efficiency
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            role="group"
            aria-label="Observation window"
            className="flex items-center rounded-lg border border-white/15 bg-[#120E24]/80 p-1"
          >
            {(['24h', '7d', '30d'] as TimeWindow[]).map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => onChangeTimeWindow(w)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  timeWindow === w
                    ? 'bg-[#7C3AED] text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {w}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-xs font-medium text-white hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#A78BFA]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* 4 Primary KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="glass-surface glass-surface-interactive rounded-2xl p-5">
          <p className="text-xs font-medium text-slate-400">
            Spend ({timeWindow}) · MTD Estimate
          </p>
          <div className="mt-2 flex flex-wrap items-baseline gap-2.5">
            <p className="font-mono text-2xl font-semibold text-white tabular-nums">
              {formatMoney(windowSpendUsd, currency, fxRate)}
            </p>
            {spendDeltaPct !== null && (
              <span
                title={`Day-over-day change (${prevDay?.day} to ${latestDay?.day})`}
                className={`inline-flex items-center gap-1 font-mono text-xs font-medium tabular-nums ${
                  spendDeltaPct <= 0 ? 'text-[#22C55E]' : 'text-[#EF4444]'
                }`}
              >
                {spendDeltaPct <= 0 ? (
                  <TrendingDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <TrendingUp className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                )}
                <span>
                  {spendDeltaPct > 0 ? '+' : ''}
                  {spendDeltaPct.toFixed(1)}% vs prev day
                </span>
              </span>
            )}
          </div>
          <p className="mt-2 text-xs text-slate-300 tabular-nums">
            Month-to-date: {formatMoney(mtdSpendUsd, currency, fxRate)} · Today:{' '}
            {formatMoney(dailyGpuSpendUsd, currency, fxRate)}
          </p>
        </div>

        <div className="glass-surface glass-surface-interactive rounded-2xl p-5">
          <p className="text-xs font-medium text-slate-400">
            Blended Cost per 1M Tokens
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold text-white tabular-nums">
            {formatMoney(blendedPer1MUsd, currency, fxRate)}
          </p>
          <p className="mt-2 text-xs text-[#22C55E] tabular-nums">
            -71% vs External Tier A API · {formatInt(dailyRequests)} req/day
          </p>
        </div>

        <div className="glass-surface glass-surface-interactive rounded-2xl p-5 relative">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-slate-400">
              GPU Utilization (nvidia-smi)
            </p>
            <button
              type="button"
              onClick={() => setShowUtilCaveat((prev) => !prev)}
              aria-expanded={showUtilCaveat}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#A78BFA] hover:text-white focus-visible:outline-2 focus-visible:outline-[#A78BFA]"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              <span>Caveat</span>
            </button>
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-white tabular-nums">
            {avgSmiUtil.toFixed(0)}%
          </p>
          <p className="mt-2 text-xs text-[#F59E0B] tabular-nums">
            Est. SM compute efficiency: ~{avgSmEfficiency.toFixed(0)}%
          </p>

          {showUtilCaveat && (
            <div className="mt-3 rounded-xl border border-[#A78BFA]/30 bg-[#0B0A14]/95 p-3 text-xs leading-relaxed text-slate-200">
              <strong className="text-white block mb-1">
                Why nvidia-smi utilization is misleading
              </strong>
              nvidia-smi only reports whether at least one GPU kernel ran during the
              sampling window—not how many SMs or Tensor Cores were busy. Use DCGM
              SM/Tensor Active profiling on supported data-center GPUs for true compute
              efficiency.
            </div>
          )}
        </div>

        <div className="glass-surface glass-surface-interactive rounded-2xl p-5">
          <p className="text-xs font-medium text-slate-400">
            Idle GPUs · Verified Savings
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold text-white tabular-nums">
            {idleNodes.length} Idle · {formatMoney(potentialMonthlySavingsUsd, currency, fxRate, 0)}/mo
          </p>
          <p className="mt-2 text-xs text-slate-300">
            {actionableRecs.length} evidence-backed actions ready
          </p>
        </div>
      </div>

      {/* Main Chart + Action Preview Split */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3 items-stretch">
        <section className="glass-surface rounded-2xl p-5 xl:col-span-2 flex flex-col justify-between">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h3 className="font-display text-base font-semibold text-white">
                Self-Hosted GPU Spend vs Equivalent External API Cost
              </h3>
              <p className="mt-1 text-xs text-slate-400">
                Daily comparison across {chartPoints.length} days · {currency} converted at{' '}
                {currency === 'EUR' ? `${fxRate} EUR/USD` : '1.00 USD'}
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="flex items-center gap-1.5 text-slate-200">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#7C3AED]" />
                Self-Hosted GPU
              </span>
              <span className="flex items-center gap-1.5 text-slate-300">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#A78BFA]/55" />
                External API Baseline
              </span>
            </div>
          </div>

          <div className="mt-4 w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${chartWidth} ${chartHeight}`}
              className="w-full min-w-[460px] h-auto"
              role="img"
              aria-label="Daily self-hosted spend versus equivalent external API cost chart"
            >
              {[0, 0.25, 0.5, 0.75, 1].map((step) => {
                const y = padTop + plotH * (1 - step);
                const valUsd = maxExternal * step;
                return (
                  <g key={step}>
                    <line
                      x1={padLeft}
                      y1={y}
                      x2={chartWidth - 16}
                      y2={y}
                      stroke="rgba(255,255,255,0.08)"
                      strokeWidth="1"
                    />
                    <text
                      x={padLeft - 8}
                      y={y + 4}
                      textAnchor="end"
                      fill="#94A3B8"
                      fontSize="10"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {currency === 'EUR' ? '€' : '$'}
                      {Math.round(convertUsd(valUsd, currency, fxRate))}
                    </text>
                  </g>
                );
              })}

              <polyline
                fill="none"
                stroke="rgba(167, 139, 250, 0.6)"
                strokeWidth="2"
                strokeDasharray="5 4"
                points={buildPolyline((d) => d.externalApiEquivalentUsd)}
              />
              <polyline
                fill="none"
                stroke="#7C3AED"
                strokeWidth="3"
                strokeLinejoin="round"
                points={buildPolyline((d) => d.selfHostedUsd)}
              />

              {chartPoints.map((pt, idx) => {
                const x =
                  padLeft +
                  (chartPoints.length > 1
                    ? (idx / (chartPoints.length - 1)) * plotW
                    : plotW / 2);
                const y =
                  padTop + plotH - (pt.selfHostedUsd / maxExternal) * plotH;
                const showLabel = idx % 2 === 0 || idx === chartPoints.length - 1;
                return (
                  <g key={pt.day}>
                    <circle cx={x} cy={y} r="3.5" fill="#A78BFA" />
                    {showLabel && (
                      <text
                        x={x}
                        y={chartHeight - 6}
                        textAnchor="middle"
                        fill="#94A3B8"
                        fontSize="10"
                      >
                        {pt.day}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
        </section>

        <section className="glass-surface rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-white">
                Priority Findings
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('recommendations')}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#A78BFA] hover:text-white"
              >
                <span>View all</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mt-4 divide-y divide-white/10">
              {recommendations.slice(0, 3).map((rec) => (
                <div key={rec.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-400">{rec.category}</span>
                    {rec.status === 'Actionable' ? (
                      <span className="font-mono font-medium text-[#22C55E] tabular-nums">
                        Save {formatMoney(rec.estimatedMonthlySavingUsd, currency, fxRate, 0)}/mo
                      </span>
                    ) : (
                      <span className="font-medium text-[#F59E0B]">
                        {rec.confidence}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-sm font-medium text-white leading-snug">
                    {rec.title}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    {rec.targetResource} · {rec.dataWindow}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-5 border-t border-white/10 pt-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-[#F59E0B]">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>1 node thermal throttling (86°C)</span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('fleet')}
              className="text-xs font-medium text-white hover:text-[#A78BFA] whitespace-nowrap"
            >
              Inspect Fleet
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
