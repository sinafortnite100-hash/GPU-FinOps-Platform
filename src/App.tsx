/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { AllocationScreen } from './components/AllocationScreen';
import { BudgetsAlertsScreen } from './components/BudgetsAlertsScreen';
import { FleetScreen } from './components/FleetScreen';
import { InferenceSimulatorScreen } from './components/InferenceSimulatorScreen';
import { LiquidGlassSidebar } from './components/LiquidGlassSidebar';
import { OverviewScreen } from './components/OverviewScreen';
import { RecommendationsScreen } from './components/RecommendationsScreen';
import { SettingsScreen } from './components/SettingsScreen';
import { TopBar } from './components/TopBar';
import {
  AGENTS,
  ALLOCATION_RECORDS,
  DAILY_SPEND_SERIES,
  GPU_NODES,
  INFERENCE_WORKLOADS,
  INITIAL_ALERTS,
  INITIAL_BUDGETS,
  INITIAL_PRICE_CATALOG,
  INITIAL_RECOMMENDATIONS,
  SYNTHETIC_FX_USD_TO_EUR,
  TENANTS,
} from './data/syntheticFinOps';
import {
  AnomalyAlert,
  BudgetRule,
  Currency,
  PriceCatalogEntry,
  Recommendation,
  RecommendationStatus,
  ScreenId,
  SimulatorInput,
  TimeWindow,
} from './types/finops';

const DEFAULT_SIMULATOR_INPUT: SimulatorInput = {
  dailyRequests: 35000,
  avgInputTokens: 1400,
  avgOutputTokens: 450,
  retryFailurePct: 4.5,
  promptCacheHitPct: 20,
  hardwareProfileId: 'aws_g5_xlarge',
  purchaseModel: 'on_demand',
  quantization: 'Q4_K_M',
  externalApiId: 'frontier_standard',
};

export default function App() {
  const [activeScreen, setActiveScreen] = useState<ScreenId>('overview');
  const [currency, setCurrency] = useState<Currency>('USD');
  const [fxRate, setFxRate] = useState<number>(SYNTHETIC_FX_USD_TO_EUR);
  const [timeWindow, setTimeWindow] = useState<TimeWindow>('7d');
  const [selectedTenantId, setSelectedTenantId] = useState<string>('all');
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  const [recommendations, setRecommendations] = useState<Recommendation[]>(
    INITIAL_RECOMMENDATIONS
  );
  const [budgets, setBudgets] = useState<BudgetRule[]>(INITIAL_BUDGETS);
  const [alerts, setAlerts] = useState<AnomalyAlert[]>(INITIAL_ALERTS);
  const [catalog, setCatalog] = useState<PriceCatalogEntry[]>(INITIAL_PRICE_CATALOG);
  const [simInput, setSimInput] = useState<SimulatorInput>(DEFAULT_SIMULATOR_INPUT);

  const filterByTenant = <T extends { tenantId: string }>(items: T[]): T[] =>
    selectedTenantId === 'all'
      ? items
      : items.filter((item) => item.tenantId === selectedTenantId);

  const scopedNodes = filterByTenant(GPU_NODES);
  const scopedWorkloads = filterByTenant(INFERENCE_WORKLOADS);
  const scopedAllocations = filterByTenant(ALLOCATION_RECORDS);
  const scopedRecs = filterByTenant(recommendations);
  const scopedBudgets = filterByTenant(budgets);
  const scopedAlerts = filterByTenant(alerts);

  const actionableRecCount = scopedRecs.filter((r) => r.status === 'Actionable').length;
  const activeAlertCount = scopedAlerts.filter((a) => a.severity !== 'Resolved').length;

  const handleUpdateRecStatus = (id: string, status: RecommendationStatus) => {
    setRecommendations((prev) =>
      prev.map((rec) => (rec.id === id ? { ...rec, status } : rec))
    );
  };

  const handleUpdateBudgetThreshold = (id: string, alertThresholdPct: number) => {
    setBudgets((prev) =>
      prev.map((b) => (b.id === id ? { ...b, alertThresholdPct } : b))
    );
  };

  const handleSimulateAlert = () => {
    const targetTenant =
      selectedTenantId === 'all' ? 'tenant-acme' : selectedTenantId;
    const newAlert: AnomalyAlert = {
      id: `al-${Date.now()}`,
      tenantId: targetTenant,
      timestamp: 'Just now (Simulated)',
      severity: 'Alert',
      title: 'Simulated Context-Length & Retry Storm Spike',
      resource:
        targetTenant === 'tenant-local'
          ? 'wsl2-ryzen7-rtx5070 (RTX 5070)'
          : 'ip-10-42-8-14 (g5.xlarge)',
      deltaDescription: '+38% hourly KV cache pressure · +11.2% retry rate',
      evidence:
        'Synthetic anomaly trigger: p95 input length jumped to 6,400 tokens causing OOM retries.',
    };
    setAlerts((prev) => [newAlert, ...prev]);
  };

  const handleResolveAlert = (id: string) => {
    setAlerts((prev) =>
      prev.map((a) => (a.id === id ? { ...a, severity: 'Resolved' } : a))
    );
  };

  const handleUpdatePrice = (id: string, priceUsd: number) => {
    setCatalog((prev) =>
      prev.map((entry) => (entry.id === id ? { ...entry, priceUsd } : entry))
    );
  };

  return (
    <div className="liquid-ambient-bg min-h-screen flex text-[#F4F2FA]">
      <LiquidGlassSidebar
        activeScreen={activeScreen}
        onSelectScreen={setActiveScreen}
        tenants={TENANTS}
        selectedTenantId={selectedTenantId}
        onSelectTenant={setSelectedTenantId}
        actionableRecCount={actionableRecCount}
        activeAlertCount={activeAlertCount}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          activeScreen={activeScreen}
          currency={currency}
          onChangeCurrency={setCurrency}
          onOpenSimulator={() => setActiveScreen('inference')}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-[1440px] w-full mx-auto">
          {activeScreen === 'overview' && (
            <OverviewScreen
              currency={currency}
              fxRate={fxRate}
              timeWindow={timeWindow}
              onChangeTimeWindow={setTimeWindow}
              nodes={scopedNodes}
              workloads={scopedWorkloads}
              recommendations={scopedRecs}
              dailySeries={DAILY_SPEND_SERIES}
              onNavigate={setActiveScreen}
            />
          )}

          {activeScreen === 'fleet' && (
            <FleetScreen nodes={scopedNodes} currency={currency} fxRate={fxRate} />
          )}

          {activeScreen === 'inference' && (
            <InferenceSimulatorScreen
              workloads={scopedWorkloads}
              currency={currency}
              fxRate={fxRate}
              simInput={simInput}
              onChangeSimInput={setSimInput}
              onResetSim={() => setSimInput(DEFAULT_SIMULATOR_INPUT)}
            />
          )}

          {activeScreen === 'allocation' && (
            <AllocationScreen
              records={scopedAllocations}
              currency={currency}
              fxRate={fxRate}
            />
          )}

          {activeScreen === 'recommendations' && (
            <RecommendationsScreen
              recommendations={scopedRecs}
              currency={currency}
              fxRate={fxRate}
              onUpdateStatus={handleUpdateRecStatus}
            />
          )}

          {activeScreen === 'budgets' && (
            <BudgetsAlertsScreen
              budgets={scopedBudgets}
              alerts={scopedAlerts}
              currency={currency}
              fxRate={fxRate}
              onUpdateThreshold={handleUpdateBudgetThreshold}
              onSimulateAlert={handleSimulateAlert}
              onResolveAlert={handleResolveAlert}
            />
          )}

          {activeScreen === 'settings' && (
            <SettingsScreen
              currency={currency}
              fxRate={fxRate}
              onChangeFxRate={setFxRate}
              catalog={catalog}
              onUpdatePrice={handleUpdatePrice}
              agents={filterByTenant(AGENTS)}
              tenants={TENANTS}
            />
          )}
        </main>
      </div>
    </div>
  );
}
