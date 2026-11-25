import React from 'react';
import { Menu } from 'lucide-react';
import { Currency, ScreenId } from '../types/finops';

interface TopBarProps {
  activeScreen: ScreenId;
  currency: Currency;
  onChangeCurrency: (currency: Currency) => void;
  onOpenSimulator: () => void;
  onOpenMobileMenu: () => void;
}

const SCREEN_TITLES: Record<ScreenId, string> = {
  overview: 'Overview',
  fleet: 'Fleet & GPU Detail',
  inference: 'Inference & Unit Economics',
  allocation: 'Cost Allocation',
  recommendations: 'Recommendations',
  budgets: 'Budgets & Alerts',
  settings: 'Settings & Price Catalog',
};

export function TopBar({
  activeScreen,
  currency,
  onChangeCurrency,
  onOpenSimulator,
  onOpenMobileMenu,
}: TopBarProps) {
  return (
    <header className="flex items-center justify-between gap-6 border-b border-white/10 bg-[#0B0A14]/70 px-4 py-3.5 sm:px-6 backdrop-blur-xl">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden rounded-lg border border-white/15 p-2 text-slate-200 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-[#A78BFA]"
        >
          <Menu className="h-4 w-4" />
        </button>
        <div className="flex items-center gap-2 text-sm truncate">
          <span className="text-slate-400 whitespace-nowrap">Workspace</span>
          <span className="text-slate-600" aria-hidden="true">/</span>
          <h1 className="font-display font-semibold text-white truncate">
            {SCREEN_TITLES[activeScreen]}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <div
          role="group"
          aria-label="Display currency"
          className="flex items-center rounded-lg border border-white/15 bg-[#120E24]/80 p-0.5"
        >
          {(['USD', 'EUR'] as Currency[]).map((curr) => {
            const active = currency === curr;
            return (
              <button
                key={curr}
                type="button"
                onClick={() => onChangeCurrency(curr)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#A78BFA] ${
                  active
                    ? 'bg-[#7C3AED] text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {curr}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onOpenSimulator}
          className="rounded-lg bg-[#7C3AED] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#6D28D9] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#A78BFA]"
        >
          Open Simulator
        </button>
      </div>
    </header>
  );
}
