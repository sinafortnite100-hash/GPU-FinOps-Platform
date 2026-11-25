import React, { useState } from 'react';
import { Flame, Search, Server } from 'lucide-react';
import { Currency, GpuNode } from '../types/finops';
import { formatMoney } from '../utils/formatters';

interface FleetScreenProps {
  nodes: GpuNode[];
  currency: Currency;
  fxRate: number;
}

export function FleetScreen({ nodes, currency, fxRate }: FleetScreenProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | GpuNode['status']>('all');
  const [selectedId, setSelectedId] = useState<string>(nodes[0]?.id ?? '');

  const filtered = nodes.filter((n) => {
    const matchesStatus = statusFilter === 'all' || n.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesQuery =
      !q ||
      n.hostname.toLowerCase().includes(q) ||
      n.gpuModel.toLowerCase().includes(q) ||
      n.instanceType.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  const selectedNode =
    filtered.find((n) => n.id === selectedId) ?? filtered[0] ?? nodes[0] ?? null;

  const statusColor = (status: GpuNode['status']) => {
    if (status === 'Active') return 'text-[#22C55E]';
    if (status === 'Thermal Warning') return 'text-[#F59E0B]';
    return 'text-[#EF4444]';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <p className="text-xs text-slate-400">
            NVML Exporter Telemetry · VRAM, Power, Clocks, Thermal & Carbon
          </p>
          <h2 className="font-display text-2xl font-semibold text-white">
            GPU Fleet & Hardware Detail
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search host or GPU..."
              className="rounded-lg border border-white/15 bg-[#120E24]/80 py-1.5 pl-8 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-[#7C3AED] focus:outline-none"
            />
          </div>

          <div className="flex items-center rounded-lg border border-white/15 bg-[#120E24]/80 p-0.5">
            {(['all', 'Active', 'Idle Waste', 'Thermal Warning'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === st
                    ? 'bg-[#7C3AED] text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {st === 'all' ? 'All' : st}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Fleet Table */}
      <div className="glass-surface rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/10 text-xs font-medium text-slate-400">
                <th className="py-3 px-4">Node / GPU</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">VRAM</th>
                <th className="py-3 px-4 text-right">smi Util / SM Est.</th>
                <th className="py-3 px-4 text-right">Power</th>
                <th className="py-3 px-4 text-right">Temp</th>
                <th className="py-3 px-4 text-right">Rate / hr</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-xs text-slate-400">
                    No GPU nodes match the current filter.
                  </td>
                </tr>
              ) : (
                filtered.map((node) => {
                  const isSelected = selectedNode?.id === node.id;
                  return (
                    <tr
                      key={node.id}
                      onClick={() => setSelectedId(node.id)}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-[#7C3AED]/15' : 'hover:bg-white/5'
                      }`}
                    >
                      <td className="py-3 px-4">
                        <div className="font-medium text-white">{node.hostname}</div>
                        <div className="text-xs text-slate-400">
                          {node.gpuModel} · {node.provider}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`text-xs font-semibold ${statusColor(node.status)}`}>
                          {node.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-slate-200 tabular-nums">
                        {node.vramUsedGb.toFixed(1)} / {node.vramTotalGb} GB
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-slate-200 tabular-nums">
                        {node.nvidiaSmiUtilPct}% / {node.estimatedSmEfficiencyPct}%
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-slate-200 tabular-nums">
                        {node.powerDrawW} W
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-slate-200 tabular-nums">
                        {node.temperatureC}°C
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-white tabular-nums">
                        {formatMoney(node.hourlyCostUsd, currency, fxRate, 3)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Selected Node Deep Telemetry */}
      {selectedNode && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="glass-surface rounded-2xl p-5 lg:col-span-2 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
              <div className="flex items-center gap-2.5">
                <Server className="h-4 w-4 text-[#A78BFA]" />
                <div>
                  <h3 className="font-display text-base font-semibold text-white">
                    {selectedNode.hostname}
                  </h3>
                  <p className="text-xs text-slate-400">
                    {selectedNode.instanceType} · {selectedNode.gpuModel}
                  </p>
                </div>
              </div>
              {selectedNode.thermalThrottling && (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F59E0B]">
                  <Flame className="h-4 w-4" />
                  Thermal throttling active (-315 MHz SM clock)
                </span>
              )}
            </div>

            {/* VRAM Breakdown bar */}
            <div>
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="text-slate-300 font-medium">
                  VRAM Allocation Breakdown
                </span>
                <span className="font-mono text-slate-200 tabular-nums">
                  Weights: {(selectedNode.vramUsedGb - selectedNode.kvCacheGb).toFixed(1)} GB · KV
                  Cache: {selectedNode.kvCacheGb.toFixed(1)} GB · Free:{' '}
                  {(selectedNode.vramTotalGb - selectedNode.vramUsedGb).toFixed(1)} GB
                </span>
              </div>
              <div className="h-3 w-full overflow-hidden rounded-full bg-white/10 flex">
                <div
                  className="bg-[#7C3AED] h-full"
                  style={{
                    width: `${
                      ((selectedNode.vramUsedGb - selectedNode.kvCacheGb) /
                        selectedNode.vramTotalGb) *
                      100
                    }%`,
                  }}
                />
                <div
                  className="bg-[#A78BFA] h-full"
                  style={{
                    width: `${(selectedNode.kvCacheGb / selectedNode.vramTotalGb) * 100}%`,
                  }}
                />
              </div>
            </div>

            {/* Per-Process Memory Table */}
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                Per-Process GPU Memory
              </h4>
              <div className="divide-y divide-white/10 border-t border-white/10">
                {selectedNode.processes.map((proc) => (
                  <div
                    key={proc.pid}
                    className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                  >
                    <div>
                      <span className="font-mono text-[#A78BFA]">PID {proc.pid}</span>
                      <span className="mx-2 text-slate-500">·</span>
                      <span className="font-medium text-white">{proc.name}</span>
                      <span className="ml-2 text-slate-400">({proc.model})</span>
                    </div>
                    <div className="font-mono text-slate-200 tabular-nums">
                      {proc.vramUsedMb.toLocaleString('en-US')} MB · ~{proc.smEstimatePct}% SM
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="glass-surface rounded-2xl p-5 space-y-4">
            <h3 className="font-display text-base font-semibold text-white border-b border-white/10 pb-3">
              Clocks, Power & EU ESG Carbon
            </h3>
            <dl className="space-y-3 text-xs">
              <div className="flex justify-between">
                <dt className="text-slate-400">SM / Memory Clock</dt>
                <dd className="font-mono text-white tabular-nums">
                  {selectedNode.smClockMhz} / {selectedNode.memClockMhz} MHz
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-400">Power Draw / TDP</dt>
                <dd className="font-mono text-white tabular-nums">
                  {selectedNode.powerDrawW} W / {selectedNode.tdpW} W
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-400">Idle Hours (Last 7d)</dt>
                <dd className="font-mono text-white tabular-nums">
                  {selectedNode.idleHours7d.toFixed(1)} h
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-400">Grid Carbon Intensity</dt>
                <dd className="font-mono text-white tabular-nums">
                  {selectedNode.carbonIntensityGPerKwh} gCO2eq/kWh
                </dd>
              </div>
              <div className="flex justify-between border-t border-white/10 pt-3">
                <dt className="text-slate-300 font-medium">Est. Monthly Emissions</dt>
                <dd className="font-mono font-semibold text-[#22C55E] tabular-nums">
                  {(
                    ((selectedNode.powerDrawW * 730) / 1000) *
                    (selectedNode.carbonIntensityGPerKwh / 1000)
                  ).toFixed(1)}{' '}
                  kgCO2eq
                </dd>
              </div>
            </dl>
          </div>
        </div>
      )}
    </div>
  );
}
