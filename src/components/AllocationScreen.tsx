import React, { useState } from 'react';
import { Download, Search } from 'lucide-react';
import { AllocationRecord, Currency } from '../types/finops';
import { convertUsd, formatInt, formatMoney } from '../utils/formatters';

interface AllocationScreenProps {
  records: AllocationRecord[];
  currency: Currency;
  fxRate: number;
}

type GroupKey = 'team' | 'project' | 'model' | 'customer';

export function AllocationScreen({ records, currency, fxRate }: AllocationScreenProps) {
  const [groupBy, setGroupBy] = useState<GroupKey>('team');
  const [search, setSearch] = useState('');

  const groupedMap = new Map<
    string,
    {
      label: string;
      requests: number;
      tokensM: number;
      spendUsd: number;
      efficiencyWeighted: number;
    }
  >();

  for (const r of records) {
    const key = r[groupBy];
    const prev = groupedMap.get(key) ?? {
      label: key,
      requests: 0,
      tokensM: 0,
      spendUsd: 0,
      efficiencyWeighted: 0,
    };
    prev.requests += r.requests30d;
    prev.tokensM += r.tokens30dMillions;
    prev.spendUsd += r.spendUsd30d;
    prev.efficiencyWeighted += r.efficiencyPct * r.spendUsd30d;
    groupedMap.set(key, prev);
  }

  const rows = Array.from(groupedMap.values())
    .map((item) => ({
      ...item,
      efficiencyPct: item.spendUsd > 0 ? item.efficiencyWeighted / item.spendUsd : 0,
    }))
    .filter((item) => item.label.toLowerCase().includes(search.trim().toLowerCase()))
    .sort((a, b) => b.spendUsd - a.spendUsd);

  const totalSpendUsd = rows.reduce((acc, r) => acc + r.spendUsd, 0);

  const handleDownloadCsv = () => {
    const header = `${groupBy},requests_30d,tokens_millions,spend_${currency},efficiency_pct\n`;
    const body = rows
      .map(
        (r) =>
          `"${r.label}",${r.requests},${r.tokensM},${convertUsd(r.spendUsd, currency, fxRate).toFixed(2)},${r.efficiencyPct.toFixed(1)}`
      )
      .join('\n');
    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ai-gpu-finops-allocation-by-${groupBy}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <p className="text-xs text-slate-400">
            Chargeback & Showback · Multi-Tenant Attribution (30-Day Window)
          </p>
          <h2 className="font-display text-2xl font-semibold text-white">
            Cost Allocation Explorer
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Filter by ${groupBy}...`}
              className="rounded-lg border border-white/15 bg-[#120E24]/80 py-1.5 pl-8 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-[#7C3AED] focus:outline-none"
            />
          </div>

          <div className="flex items-center rounded-lg border border-white/15 bg-[#120E24]/80 p-0.5">
            {(['team', 'project', 'model', 'customer'] as GroupKey[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setGroupBy(key)}
                className={`px-3 py-1.5 text-xs font-medium capitalize rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  groupBy === key
                    ? 'bg-[#7C3AED] text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {key}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleDownloadCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/10 whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      <div className="glass-surface rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/10 text-xs font-medium text-slate-400">
                <th className="py-3 px-4 capitalize">{groupBy}</th>
                <th className="py-3 px-4">Spend Share</th>
                <th className="py-3 px-4 text-right">Requests (30d)</th>
                <th className="py-3 px-4 text-right">Tokens (M)</th>
                <th className="py-3 px-4 text-right">Efficiency</th>
                <th className="py-3 px-4 text-right">Spend ({currency})</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10 text-sm">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-xs text-slate-400">
                    No allocation entries match "{search}".
                  </td>
                </tr>
              ) : (
                rows.map((row) => {
                  const sharePct =
                    totalSpendUsd > 0 ? (row.spendUsd / totalSpendUsd) * 100 : 0;
                  return (
                    <tr key={row.label} className="hover:bg-white/5 transition-colors">
                      <td className="py-3.5 px-4 font-medium text-white">{row.label}</td>
                      <td className="py-3.5 px-4 min-w-[180px]">
                        <div className="flex items-center gap-2.5">
                          <div className="h-2 flex-1 rounded-full bg-white/10 overflow-hidden">
                            <div
                              className="h-full bg-[#7C3AED]"
                              style={{ width: `${sharePct}%` }}
                            />
                          </div>
                          <span className="font-mono text-xs text-slate-300 tabular-nums w-11 text-right">
                            {sharePct.toFixed(0)}%
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-200 tabular-nums">
                        {formatInt(row.requests)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-200 tabular-nums">
                        {formatInt(row.tokensM)} M
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums">
                        <span
                          className={
                            row.efficiencyPct < 30 ? 'text-[#EF4444]' : 'text-[#22C55E]'
                          }
                        >
                          {row.efficiencyPct.toFixed(0)}%
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs font-semibold text-white tabular-nums">
                        {formatMoney(row.spendUsd, currency, fxRate)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
