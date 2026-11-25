export type Currency = 'USD' | 'EUR';

export type ScreenId =
  | 'overview'
  | 'fleet'
  | 'inference'
  | 'allocation'
  | 'recommendations'
  | 'budgets'
  | 'settings';

export type TimeWindow = '24h' | '7d' | '30d';

export interface Tenant {
  id: string;
  name: string;
  region: 'US-East' | 'EU-Central' | 'Local-WSL2';
  segment: string;
  esgReporting: boolean;
}

export interface GpuProcess {
  pid: number;
  name: string;
  model: string;
  vramUsedMb: number;
  smEstimatePct: number;
}

export interface GpuNode {
  id: string;
  tenantId: string;
  hostname: string;
  provider: 'Local WSL2' | 'AWS EC2';
  instanceType: string;
  gpuModel: string;
  gpuCount: number;
  vramTotalGb: number;
  vramUsedGb: number;
  kvCacheGb: number;
  nvidiaSmiUtilPct: number;
  estimatedSmEfficiencyPct: number;
  powerDrawW: number;
  tdpW: number;
  temperatureC: number;
  thermalThrottling: boolean;
  smClockMhz: number;
  memClockMhz: number;
  hourlyCostUsd: number;
  status: 'Active' | 'Idle Waste' | 'Thermal Warning';
  idleHours7d: number;
  carbonIntensityGPerKwh: number;
  processes: GpuProcess[];
}

export interface InferenceWorkload {
  id: string;
  tenantId: string;
  modelName: string;
  adapter: 'Ollama' | 'vLLM' | 'Inference Gateway';
  nodeId: string;
  quantization: 'FP16' | 'Q8_0' | 'Q4_K_M';
  avgInputTokens: number;
  avgOutputTokens: number;
  requests24h: number;
  failureRetryRatePct: number;
  coldStartP95Ms: number;
  kvCachePerReqMb: number;
  costPer1MInputUsd: number;
  costPer1MOutputUsd: number;
  externalBenchmarkName: string;
  externalInputPer1MUsd: number;
  externalOutputPer1MUsd: number;
}

export interface AllocationRecord {
  id: string;
  tenantId: string;
  team: string;
  project: string;
  model: string;
  customer: string;
  requests30d: number;
  tokens30dMillions: number;
  spendUsd30d: number;
  efficiencyPct: number;
}

export type RecommendationStatus = 'Actionable' | 'Insufficient Data' | 'Applied' | 'Dismissed';

export interface Recommendation {
  id: string;
  tenantId: string;
  title: string;
  category: 'Idle Hardware' | 'Right-Sizing' | 'KV Cache & Context' | 'Quantization' | 'API vs Self-Hosted';
  targetResource: string;
  status: RecommendationStatus;
  confidence: 'High' | 'Medium' | 'Insufficient Data';
  dataWindow: string;
  evidenceSummary: string;
  evidenceMetrics: { label: string; value: string }[];
  estimatedMonthlySavingUsd: number;
  riskNote: string;
  insufficientReason?: string;
}

export interface BudgetRule {
  id: string;
  tenantId: string;
  scopeName: string;
  scopeType: 'Team' | 'Project';
  monthlyLimitUsd: number;
  currentSpendUsd: number;
  forecastEndOfMonthUsd: number;
  alertThresholdPct: number;
}

export interface AnomalyAlert {
  id: string;
  tenantId: string;
  timestamp: string;
  severity: 'Alert' | 'Warning' | 'Resolved';
  title: string;
  resource: string;
  deltaDescription: string;
  evidence: string;
}

export interface PriceCatalogEntry {
  id: string;
  provider: 'AWS EC2' | 'Local Hardware' | 'External AI API';
  skuName: string;
  unit: 'per hour' | 'per 1M input' | 'per 1M output';
  priceUsd: number;
  effectiveFrom: string;
  verificationNote: string;
}

export interface AgentStatus {
  id: string;
  tenantId: string;
  hostname: string;
  exporterType: 'pynvml + Ollama Adapter' | 'pynvml + vLLM Adapter';
  environment: string;
  promptCapturePolicy: 'Disabled (Metadata Only)';
  lastHeartbeat: string;
  status: 'Connected' | 'Delayed';
}

export interface DailySpendPoint {
  day: string;
  selfHostedUsd: number;
  externalApiEquivalentUsd: number;
  tokensMillions: number;
}

export interface SimulatorInput {
  dailyRequests: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  retryFailurePct: number;
  promptCacheHitPct: number;
  hardwareProfileId: 'rtx5070_local' | 'aws_g5_xlarge' | 'aws_p4d_a100';
  purchaseModel: 'on_demand' | 'reserved_1yr' | 'spot' | 'owned_amortized';
  quantization: 'FP16' | 'Q8_0' | 'Q4_K_M';
  externalApiId: 'frontier_standard' | 'frontier_mini';
}
