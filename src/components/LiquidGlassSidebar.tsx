import React from 'react';
import {
  Activity,
  Bell,
  Cpu,
  LayoutDashboard,
  PieChart,
  Settings,
  Sparkles,
  X,
} from 'lucide-react';
import { ScreenId, Tenant } from '../types/finops';

interface LiquidGlassSidebarProps {
  activeScreen: ScreenId;
  onSelectScreen: (screen: ScreenId) => void;
  tenants: Tenant[];
  selectedTenantId: string;
  onSelectTenant: (tenantId: string) => void;
  actionableRecCount: number;
  activeAlertCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: { id: ScreenId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'fleet', label: 'Fleet & GPUs', icon: Cpu },
  { id: 'inference', label: 'Inference & Simulator', icon: Activity },
  { id: 'allocation', label: 'Cost Allocation', icon: PieChart },
  { id: 'recommendations', label: 'Recommendations', icon: Sparkles },
  { id: 'budgets', label: 'Budgets & Alerts', icon: Bell },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function LiquidGlassSidebar({
  activeScreen,
  onSelectScreen,
  tenants,
  selectedTenantId,
  onSelectTenant,
  actionableRecCount,
  activeAlertCount,
  mobileOpen,
  onCloseMobile,
}: LiquidGlassSidebarProps) {
  const sidebarBody = (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <div className="flex items-center justify-between px-2 py-2">
          <span className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0">
            AI GPU FinOps
          </span>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation"
            className="lg:hidden rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-[#A78BFA]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 px-2">
          <label
            htmlFor="tenant-scope-select"
            className="block text-xs font-medium text-slate-400 mb-1.5"
          >
            Tenant scope
          </label>
          <select
            id="tenant-scope-select"
            value={selectedTenantId}
            onChange={(e) => onSelectTenant(e.target.value)}
            className="w-full rounded-xl border border-white/15 bg-[#120E24]/90 px-3 py-2 text-xs font-medium text-slate-100 focus:border-[#7C3AED] focus:outline-none"
          >
            <option value="all">All Tenants (3)</option>
            {tenants.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} · {t.region}
              </option>
            ))}
          </select>
        </div>

        <nav className="mt-6 space-y-1" aria-label="Primary Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeScreen === item.id;
            const count =
              item.id === 'recommendations'
                ? actionableRecCount
                : item.id === 'budgets'
                  ? activeAlertCount
                  : null;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectScreen(item.id);
                  onCloseMobile();
                }}
                className={`w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#A78BFA] ${
                  isActive
                    ? 'bg-[#7C3AED]/25 text-white border border-[#A78BFA]/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white border border-transparent'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? 'text-[#A78BFA]' : 'text-slate-400'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {count !== null && count > 0 && (
                  <span className="font-mono text-xs tabular-nums text-[#A78BFA]">
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-white/10 pt-4 px-2 space-y-1.5">
        <p className="text-xs font-medium text-slate-300">
          Synthetic Dataset Mode
        </p>
        <p className="text-xs leading-relaxed text-slate-400">
          Metadata-only telemetry · No prompt or response content captured.
        </p>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-[248px] shrink-0 border-r border-white/10 bg-[#0B0A14]/75 backdrop-blur-xl">
        {sidebarBody}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[264px] max-w-[82vw] border-r border-white/15 bg-[#0B0A14]">
            {sidebarBody}
          </aside>
        </div>
      )}
    </>
  );
}
