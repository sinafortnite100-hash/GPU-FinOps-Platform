import React from 'react';
import { Lock, ShieldCheck } from 'lucide-react';
import { AgentStatus, Currency, PriceCatalogEntry, Tenant } from '../types/finops';
import { convertUsd } from '../utils/formatters';

interface SettingsScreenProps {
  currency: Currency;
  fxRate: number;
  onChangeFxRate: (rate: number) => void;
  catalog: PriceCatalogEntry[];
  onUpdatePrice: (id: string, newPriceUsd: number) => void;
  agents: AgentStatus[];
  tenants: Tenant[];
}

export function SettingsScreen({
  currency,
  fxRate,
  onChangeFxRate,
  catalog,
  onUpdatePrice,
  agents,
  tenants,
}: SettingsScreenProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <p className="text-xs text-slate-400">
            Dated Price Catalog (USD & EUR) · Privacy-by-Design Agents · Multi-Tenancy
          </p>
          <h2 className="font-display text-2xl font-semibold text-white">
            Settings & Price Catalog
          </h2>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <label htmlFor="fx-rate-input" className="text-slate-300">
            FX Rate (1 USD → EUR):
          </label>
          <input
            id="fx-rate-input"
            type="number"
            step="0.01"
            min="0.5"
            max="1.5"
            value={fxRate}
            onChange={(e) => {
              const v = parseFloat(e.target.value);
              if (!Number.isNaN(v) && v > 0) onChangeFxRate(v);
            }}
            className="w-20 rounded-lg border border-white/15 bg-[#120E24] px-2.5 py-1.5 font-mono text-white tabular-nums focus:border-[#7C3AED] focus:outline-none"
          />
        </div>
      </div>

      {/* Price Catalog */}
      <section className="glass-surface rounded-2xl overflow-hidden">
        <div className="border-b border-white/10 px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-base font-semibold text-white">
            Dated Price Catalog (Editable Baseline)
          </h3>
          <span className="text-xs text-slate-400">
            Edit USD base rates to test sensitivity · Active view: {currency}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/10 text-xs font-medium text-slate-400">
                <th className="py-3 px-4">Provider · SKU</th>
                <th className="py-3 px-4">Effective From</th>
                <th className="py-3 px-4 text-right">Base USD</th>
                <th className="py-3 px-4 text-right">Converted ({currency})</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10 text-sm">
              {catalog.map((entry) => (
                <tr key={entry.id} className="hover:bg-white/5">
                  <td className="py-3 px-4">
                    <div className="font-medium text-white">{entry.skuName}</div>
                    <div className="text-xs text-slate-400">
                      {entry.provider} · {entry.verificationNote}
                    </div>
                  </td>
                  <td className="py-3 px-4 font-mono text-xs text-slate-300 tabular-nums">
                    {entry.effectiveFrom}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      aria-label={`USD price for ${entry.skuName}`}
                      value={entry.priceUsd}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        if (!Number.isNaN(val) && val >= 0) onUpdatePrice(entry.id, val);
                      }}
                      className="w-24 rounded-lg border border-white/15 bg-[#120E24] px-2 py-1 text-right font-mono text-xs text-white tabular-nums focus:border-[#7C3AED] focus:outline-none"
                    />
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-xs text-[#A78BFA] tabular-nums">
                    {currency === 'EUR' ? '€' : '$'}
                    {convertUsd(entry.priceUsd, currency, fxRate).toFixed(3)} {entry.unit}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Agents & Tenants Split */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="glass-surface rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <h3 className="font-display text-base font-semibold text-white">
              Registered Telemetry Agents
            </h3>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#22C55E]">
              <Lock className="h-3.5 w-3.5" />
              Metadata Only
            </span>
          </div>
          <div className="divide-y divide-white/10">
            {agents.map((ag) => (
              <div key={ag.id} className="py-3 first:pt-1 last:pb-0 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-white text-sm">{ag.hostname}</span>
                  <span className="text-[#22C55E] font-medium">
                    {ag.status} · {ag.lastHeartbeat}
                  </span>
                </div>
                <p className="text-slate-400">
                  {ag.exporterType} · {ag.environment}
                </p>
                <p className="text-slate-300">
                  Privacy Policy: {ag.promptCapturePolicy}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="glass-surface rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <h3 className="font-display text-base font-semibold text-white">
              Multi-Tenant Workspace Registry
            </h3>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#A78BFA]">
              <ShieldCheck className="h-3.5 w-3.5" />
              tenant_id Ready
            </span>
          </div>
          <div className="divide-y divide-white/10">
            {tenants.map((t) => (
              <div key={t.id} className="py-3 first:pt-1 last:pb-0 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-white text-sm">{t.name}</span>
                  <span className="font-mono text-slate-400">{t.id}</span>
                </div>
                <p className="text-slate-400">
                  {t.segment} · Region: {t.region} · EU ESG Reporting:{' '}
                  {t.esgReporting ? 'Enabled' : 'Disabled'}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
