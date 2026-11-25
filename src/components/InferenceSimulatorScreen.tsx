import React from 'react';
import { AlertCircle, CheckCircle2, RotateCcw } from 'lucide-react';
import { Currency, InferenceWorkload, SimulatorInput } from '../types/finops';
import {
  formatInt,
  formatMoney,
  runFinOpsSimulation,
  SIMULATOR_HARDWARE,
} from '../utils/formatters';

interface InferenceSimulatorScreenProps {
  workloads: InferenceWorkload[];
  currency: Currency;
  fxRate: number;
  simInput: SimulatorInput;
  onChangeSimInput: (next: SimulatorInput) => void;
  onResetSim: () => void;
}

export function InferenceSimulatorScreen({
  workloads,
  currency,
  fxRate,
  simInput,
  onChangeSimInput,
  onResetSim,
}: InferenceSimulatorScreenProps) {
  const simResult = runFinOpsSimulation(simInput);

  // Build 5-point scaling break-even series (0.25x to 2.5x daily traffic)
  const scaleMultipliers = [0.25, 0.5, 1, 1.75, 2.5];
  const breakEvenPoints = scaleMultipliers.map((mult) => {
    const reqs = Math.max(500, Math.round(simInput.dailyRequests * mult));
    const res = runFinOpsSimulation({ ...simInput, dailyRequests: reqs });
    return {
      label: `${formatInt(reqs)}/d`,
      selfHostedUsd: res.monthlySelfHostedUsd,
      externalApiUsd: res.monthlyExternalApiUsd,
    };
  });

  const maxChartUsd = Math.max(
    ...breakEvenPoints.flatMap((p) => [p.selfHostedUsd, p.externalApiUsd]),
    100
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <p className="text-xs text-slate-400">
            Unit Economics · Input vs Output Tokens · Retries, KV Cache & Cold Start
          </p>
          <h2 className="font-display text-2xl font-semibold text-white">
            Inference Unit Economics & FinOps Simulator
          </h2>
        </div>
      </div>

      {/* Live Model Unit Economics Table */}
      <div className="glass-surface rounded-2xl overflow-hidden">
        <div className="border-b border-white/10 px-5 py-3.5 flex items-center justify-between">
          <h3 className="font-display text-sm font-semibold text-white">
            Active Inference Workloads (Self-Hosted vs External API Benchmark)
          </h3>
          <span className="text-xs text-slate-400">
            Includes retry waste & KV cache footprint
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/10 text-xs font-medium text-slate-400">
                <th className="py-3 px-4">Model · Adapter</th>
                <th className="py-3 px-4 text-right">Req / 24h</th>
                <th className="py-3 px-4 text-right">Fail/Retry</th>
                <th className="py-3 px-4 text-right">Cold Start p95</th>
                <th className="py-3 px-4 text-right">1M In / Out (Self)</th>
                <th className="py-3 px-4 text-right">1M In / Out (API)</th>
                <th className="py-3 px-4 text-right">Cost / Successful Req</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10 text-sm">
              {workloads.map((wl) => {
                const retryMultiplier = 1 / Math.max(0.5, 1 - wl.failureRetryRatePct / 100);
                const costPerReqUsd =
                  ((wl.avgInputTokens / 1_000_000) * wl.costPer1MInputUsd +
                    (wl.avgOutputTokens / 1_000_000) * wl.costPer1MOutputUsd) *
                  retryMultiplier;

                return (
                  <tr key={wl.id} className="hover:bg-white/5 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-medium text-white">{wl.modelName}</div>
                      <div className="text-xs text-slate-400">
                        {wl.adapter} · {wl.quantization} · KV {wl.kvCachePerReqMb} MB/req
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-slate-200 tabular-nums">
                      {formatInt(wl.requests24h)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-[#F59E0B] tabular-nums">
                      {wl.failureRetryRatePct.toFixed(1)}%
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-slate-200 tabular-nums">
                      {wl.coldStartP95Ms} ms
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-[#22C55E] tabular-nums">
                      {formatMoney(wl.costPer1MInputUsd, currency, fxRate)} /{' '}
                      {formatMoney(wl.costPer1MOutputUsd, currency, fxRate)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-slate-400 tabular-nums">
                      {formatMoney(wl.externalInputPer1MUsd, currency, fxRate)} /{' '}
                      {formatMoney(wl.externalOutputPer1MUsd, currency, fxRate)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-white tabular-nums">
                      {formatMoney(costPerReqUsd, currency, fxRate, 5)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Interactive FinOps Simulator */}
      <section className="glass-surface rounded-2xl p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <h3 className="font-display text-lg font-semibold text-white">
              Interactive What-If Unit Economics Simulator
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              Model traffic, KV cache context length, retry waste, quantization, purchase options,
              and prompt caching in real time.
            </p>
          </div>
          <button
            type="button"
            onClick={onResetSim}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Defaults</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Controls */}
          <div className="lg:col-span-5 space-y-4">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <label htmlFor="sim-reqs" className="text-slate-300 font-medium">
                  Daily Successful Requests
                </label>
                <span className="font-mono text-white tabular-nums">
                  {formatInt(simInput.dailyRequests)} / day
                </span>
              </div>
              <input
                id="sim-reqs"
                type="range"
                min={1000}
                max={250000}
                step={1000}
                value={simInput.dailyRequests}
                onChange={(e) =>
                  onChangeSimInput({ ...simInput, dailyRequests: Number(e.target.value) })
                }
                className="w-full"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <label htmlFor="sim-in" className="text-slate-300">
                    Avg Input Tokens
                  </label>
                  <span className="font-mono text-white tabular-nums">
                    {simInput.avgInputTokens}
                  </span>
                </div>
                <input
                  id="sim-in"
                  type="range"
                  min={200}
                  max={8000}
                  step={100}
                  value={simInput.avgInputTokens}
                  onChange={(e) =>
                    onChangeSimInput({ ...simInput, avgInputTokens: Number(e.target.value) })
                  }
                  className="w-full"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <label htmlFor="sim-out" className="text-slate-300">
                    Avg Output Tokens
                  </label>
                  <span className="font-mono text-white tabular-nums">
                    {simInput.avgOutputTokens}
                  </span>
                </div>
                <input
                  id="sim-out"
                  type="range"
                  min={100}
                  max={4000}
                  step={50}
                  value={simInput.avgOutputTokens}
                  onChange={(e) =>
                    onChangeSimInput({ ...simInput, avgOutputTokens: Number(e.target.value) })
                  }
                  className="w-full"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <label htmlFor="sim-retry" className="text-slate-300">
                    Failure / Retry Rate
                  </label>
                  <span className="font-mono text-[#F59E0B] tabular-nums">
                    {simInput.retryFailurePct}%
                  </span>
                </div>
                <input
                  id="sim-retry"
                  type="range"
                  min={0}
                  max={25}
                  step={0.5}
                  value={simInput.retryFailurePct}
                  onChange={(e) =>
                    onChangeSimInput({ ...simInput, retryFailurePct: Number(e.target.value) })
                  }
                  className="w-full"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <label htmlFor="sim-cache" className="text-slate-300">
                    API Prompt Cache Hit
                  </label>
                  <span className="font-mono text-white tabular-nums">
                    {simInput.promptCacheHitPct}%
                  </span>
                </div>
                <input
                  id="sim-cache"
                  type="range"
                  min={0}
                  max={80}
                  step={5}
                  value={simInput.promptCacheHitPct}
                  onChange={(e) =>
                    onChangeSimInput({ ...simInput, promptCacheHitPct: Number(e.target.value) })
                  }
                  className="w-full"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label
                  htmlFor="sim-hw"
                  className="block text-xs font-medium text-slate-300 mb-1"
                >
                  Target GPU Profile
                </label>
                <select
                  id="sim-hw"
                  value={simInput.hardwareProfileId}
                  onChange={(e) =>
                    onChangeSimInput({
                      ...simInput,
                      hardwareProfileId: e.target.value as SimulatorInput['hardwareProfileId'],
                    })
                  }
                  className="w-full rounded-lg border border-white/15 bg-[#120E24] px-3 py-2 text-xs text-white focus:border-[#7C3AED] focus:outline-none"
                >
                  {Object.values(SIMULATOR_HARDWARE).map((hw) => (
                    <option key={hw.id} value={hw.id}>
                      {hw.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="sim-purchase"
                  className="block text-xs font-medium text-slate-300 mb-1"
                >
                  Pricing / Purchase Model
                </label>
                <select
                  id="sim-purchase"
                  value={simInput.purchaseModel}
                  onChange={(e) =>
                    onChangeSimInput({
                      ...simInput,
                      purchaseModel: e.target.value as SimulatorInput['purchaseModel'],
                    })
                  }
                  className="w-full rounded-lg border border-white/15 bg-[#120E24] px-3 py-2 text-xs text-white focus:border-[#7C3AED] focus:outline-none"
                >
                  <option value="on_demand">On-Demand (1.0x)</option>
                  <option value="reserved_1yr">1-Yr Reserved (-32%)</option>
                  <option value="spot">Spot Instance (-58%)</option>
                  <option value="owned_amortized">Owned Hardware Amortized</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <span className="block text-xs font-medium text-slate-300 mb-1">
                  Quantization Mode
                </span>
                <div className="grid grid-cols-3 gap-1 rounded-lg border border-white/15 bg-[#120E24] p-0.5">
                  {(['FP16', 'Q8_0', 'Q4_K_M'] as const).map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => onChangeSimInput({ ...simInput, quantization: q })}
                      className={`py-1.5 text-xs font-mono rounded-md transition-colors ${
                        simInput.quantization === q
                          ? 'bg-[#7C3AED] text-white'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="sim-api"
                  className="block text-xs font-medium text-slate-300 mb-1"
                >
                  External API Benchmark
                </label>
                <select
                  id="sim-api"
                  value={simInput.externalApiId}
                  onChange={(e) =>
                    onChangeSimInput({
                      ...simInput,
                      externalApiId: e.target.value as SimulatorInput['externalApiId'],
                    })
                  }
                  className="w-full rounded-lg border border-white/15 bg-[#120E24] px-3 py-2 text-xs text-white focus:border-[#7C3AED] focus:outline-none"
                >
                  <option value="frontier_standard">Frontier Tier A ($2.50 / $10.00)</option>
                  <option value="frontier_mini">Frontier Mini ($0.30 / $1.20)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Live Outputs + Break-Even Visualization */}
          <div className="lg:col-span-7 space-y-5 border-t lg:border-t-0 lg:border-l border-white/10 pt-5 lg:pt-0 lg:pl-6">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <div>
                <p className="text-xs text-slate-400">Self-Hosted / Month</p>
                <p className="mt-1 font-mono text-xl font-semibold text-white tabular-nums">
                  {formatMoney(simResult.monthlySelfHostedUsd, currency, fxRate, 0)}
                </p>
                <p className="text-xs text-slate-400 tabular-nums">
                  {simResult.requiredGpus} GPU(s) · {formatInt(simResult.effectiveTotalRequestsPerDay)} attempts/d
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-400">External API / Month</p>
                <p className="mt-1 font-mono text-xl font-semibold text-[#A78BFA] tabular-nums">
                  {formatMoney(simResult.monthlyExternalApiUsd, currency, fxRate, 0)}
                </p>
                <p className="text-xs text-slate-400 tabular-nums">
                  {formatMoney(simResult.externalBlendedPer1MTokensUsd, currency, fxRate)} / 1M blended
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-400">Net Monthly Delta</p>
                <p
                  className={`mt-1 font-mono text-xl font-semibold tabular-nums ${
                    simResult.monthlySavingsUsd >= 0 ? 'text-[#22C55E]' : 'text-[#EF4444]'
                  }`}
                >
                  {simResult.monthlySavingsUsd >= 0 ? '+' : ''}
                  {formatMoney(simResult.monthlySavingsUsd, currency, fxRate, 0)}
                </p>
                <p className="text-xs text-slate-400 tabular-nums">
                  {simResult.monthlySavingsUsd >= 0 ? 'Self-hosting wins' : 'External API cheaper'}
                </p>
              </div>
            </div>

            {/* VRAM + Unit Cost + Carbon Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 border-y border-white/10 py-3.5 text-xs">
              <div className="flex items-center gap-2">
                {simResult.vramFits ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#22C55E]" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0 text-[#EF4444]" />
                )}
                <div>
                  <div className="text-slate-400">VRAM + KV Cache Fit</div>
                  <div className="font-mono font-semibold text-white tabular-nums">
                    {simResult.vramRequiredGb} / {simResult.vramCapacityGb} GB{' '}
                    {simResult.vramFits ? '(Fits)' : '(OOM Risk)'}
                  </div>
                </div>
              </div>

              <div>
                <div className="text-slate-400">Self-Hosted Unit Cost</div>
                <div className="font-mono font-semibold text-white tabular-nums">
                  {formatMoney(simResult.blendedCostPer1MTokensUsd, currency, fxRate)} / 1M tok ·{' '}
                  {formatMoney(simResult.costPerSuccessfulReqUsd, currency, fxRate, 5)} / req
                </div>
              </div>

              <div>
                <div className="text-slate-400">EU ESG Energy & Carbon</div>
                <div className="font-mono font-semibold text-white tabular-nums">
                  {formatInt(simResult.monthlyKwh)} kWh · {simResult.monthlyCo2Kg.toFixed(1)} kgCO2e
                </div>
              </div>
            </div>

            {/* Scaling Break-Even Bars */}
            <div>
              <h4 className="text-xs font-medium text-slate-300 mb-3">
                Monthly Cost Break-Even Across Daily Request Volume
              </h4>
              <div className="space-y-2.5">
                {breakEvenPoints.map((pt) => {
                  const selfPct = Math.min(100, (pt.selfHostedUsd / maxChartUsd) * 100);
                  const apiPct = Math.min(100, (pt.externalApiUsd / maxChartUsd) * 100);
                  return (
                    <div key={pt.label} className="grid grid-cols-12 items-center gap-2 text-xs">
                      <span className="col-span-3 font-mono text-slate-300 tabular-nums">
                        {pt.label}
                      </span>
                      <div className="col-span-6 space-y-1">
                        <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                          <div
                            className="h-full bg-[#7C3AED]"
                            style={{ width: `${selfPct}%` }}
                          />
                        </div>
                        <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                          <div
                            className="h-full bg-[#A78BFA]/55"
                            style={{ width: `${apiPct}%` }}
                          />
                        </div>
                      </div>
                      <span className="col-span-3 text-right font-mono text-slate-200 tabular-nums">
                        {formatMoney(pt.selfHostedUsd, currency, fxRate, 0)} vs{' '}
                        {formatMoney(pt.externalApiUsd, currency, fxRate, 0)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
