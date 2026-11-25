import { Currency, DailySpendPoint, SimulatorInput } from '../types/finops';

export function convertUsd(amountUsd: number, currency: Currency, fxRate: number): number {
  return currency === 'EUR' ? amountUsd * fxRate : amountUsd;
}

export function formatMoney(
  amountUsd: number,
  currency: Currency,
  fxRate: number,
  decimals = 2
): string {
  const val = convertUsd(amountUsd, currency, fxRate);
  const symbol = currency === 'EUR' ? '€' : '$';
  return `${symbol}${val.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

export function formatInt(n: number): string {
  return Math.round(n).toLocaleString('en-US');
}

export function formatDailySpendToCsv(
  points: DailySpendPoint[],
  currency: Currency,
  fxRate: number
): string {
  const currLower = currency.toLowerCase();
  const header = `day,self_hosted_${currLower},external_api_equivalent_${currLower},savings_${currLower},tokens_millions`;
  const rows = points.map((pt) => {
    const selfHosted = convertUsd(pt.selfHostedUsd, currency, fxRate);
    const externalApi = convertUsd(pt.externalApiEquivalentUsd, currency, fxRate);
    const savings = externalApi - selfHosted;
    const escapedDay = `"${pt.day.replace(/"/g, '""')}"`;
    return `${escapedDay},${selfHosted.toFixed(2)},${externalApi.toFixed(2)},${savings.toFixed(2)},${pt.tokensMillions}`;
  });
  return [header, ...rows].join('\n');
}

export interface HardwareSpec {
  id: SimulatorInput['hardwareProfileId'];
  label: string;
  vramGb: number;
  baseHourlyUsd: number;
  tokensPerSecBase: number;
  avgPowerW: number;
  carbonIntensityGPerKwh: number;
}

export const SIMULATOR_HARDWARE: Record<SimulatorInput['hardwareProfileId'], HardwareSpec> = {
  rtx5070_local: {
    id: 'rtx5070_local',
    label: 'Local RTX 5070 (12 GB · WSL2)',
    vramGb: 12,
    baseHourlyUsd: 0.19,
    tokensPerSecBase: 68,
    avgPowerW: 205,
    carbonIntensityGPerKwh: 380,
  },
  aws_g5_xlarge: {
    id: 'aws_g5_xlarge',
    label: 'AWS g5.xlarge (A10G 24 GB)',
    vramGb: 24,
    baseHourlyUsd: 1.006,
    tokensPerSecBase: 82,
    avgPowerW: 245,
    carbonIntensityGPerKwh: 310,
  },
  aws_p4d_a100: {
    id: 'aws_p4d_a100',
    label: 'AWS p4d node slice (A100 40 GB)',
    vramGb: 40,
    baseHourlyUsd: 4.1,
    tokensPerSecBase: 240,
    avgPowerW: 340,
    carbonIntensityGPerKwh: 310,
  },
};

export interface SimulatorResult {
  monthlySelfHostedUsd: number;
  monthlyExternalApiUsd: number;
  monthlySavingsUsd: number;
  costPerSuccessfulReqUsd: number;
  blendedCostPer1MTokensUsd: number;
  externalBlendedPer1MTokensUsd: number;
  vramRequiredGb: number;
  vramCapacityGb: number;
  vramFits: boolean;
  requiredGpus: number;
  monthlyKwh: number;
  monthlyCo2Kg: number;
  effectiveTotalRequestsPerDay: number;
}

export function runFinOpsSimulation(input: SimulatorInput): SimulatorResult {
  const hw = SIMULATOR_HARDWARE[input.hardwareProfileId];

  // Purchase discount factor
  const purchaseMultiplier =
    input.purchaseModel === 'reserved_1yr'
      ? 0.68
      : input.purchaseModel === 'spot'
        ? 0.42
        : input.purchaseModel === 'owned_amortized'
          ? input.hardwareProfileId === 'rtx5070_local'
            ? 1.0
            : 0.55
          : 1.0;

  // Quantization impact on weights VRAM & throughput
  const weightsGb =
    input.quantization === 'FP16' ? 15.2 : input.quantization === 'Q8_0' ? 8.8 : 5.4;
  const speedMultiplier =
    input.quantization === 'FP16' ? 1.0 : input.quantization === 'Q8_0' ? 1.28 : 1.62;

  // KV Cache footprint scales linearly with context length (input + output)
  const totalContextTokens = input.avgInputTokens + input.avgOutputTokens;
  const concurrentEstimate = Math.max(1, Math.ceil(input.dailyRequests / 12000));
  const kvPerConcurrentGb = (totalContextTokens / 1024) * (input.quantization === 'FP16' ? 0.24 : 0.14);
  const vramRequiredGb = Number((weightsGb + concurrentEstimate * kvPerConcurrentGb).toFixed(2));
  const vramFits = vramRequiredGb <= hw.vramGb;

  // Retry & failure penalty (Challenge #3)
  const successRatio = Math.max(0.5, 1 - input.retryFailurePct / 100);
  const effectiveTotalRequestsPerDay = input.dailyRequests / successRatio;

  const totalTokensPerDay = effectiveTotalRequestsPerDay * totalContextTokens;
  const monthlyTokensMillions = (totalTokensPerDay * 30) / 1_000_000;

  // Capacity check: tokens/day one GPU can sustain at ~70% practical target load
  const effectiveTokensPerSec = hw.tokensPerSecBase * speedMultiplier;
  const maxDailyOutputTokensPerGpu = effectiveTokensPerSec * 86400 * 0.7;
  const dailyOutputTokens = effectiveTotalRequestsPerDay * input.avgOutputTokens;
  const requiredGpus = Math.max(1, Math.ceil(dailyOutputTokens / maxDailyOutputTokensPerGpu));

  const monthlyHours = 730 * requiredGpus;
  const hourlyRate = hw.baseHourlyUsd * purchaseMultiplier;
  const monthlySelfHostedUsd = monthlyHours * hourlyRate;

  // External API pricing (Challenge #2: input vs output + prompt caching discount)
  const apiRates =
    input.externalApiId === 'frontier_standard'
      ? { inPer1M: 2.5, outPer1M: 10.0 }
      : { inPer1M: 0.3, outPer1M: 1.2 };

  const monthlyInputM = (effectiveTotalRequestsPerDay * input.avgInputTokens * 30) / 1_000_000;
  const monthlyOutputM = (effectiveTotalRequestsPerDay * input.avgOutputTokens * 30) / 1_000_000;
  const cacheDiscountFactor = 1 - (input.promptCacheHitPct / 100) * 0.5;

  const monthlyExternalApiUsd =
    monthlyInputM * apiRates.inPer1M * cacheDiscountFactor + monthlyOutputM * apiRates.outPer1M;

  const monthlySuccessfulRequests = input.dailyRequests * 30;
  const costPerSuccessfulReqUsd =
    monthlySuccessfulRequests > 0 ? monthlySelfHostedUsd / monthlySuccessfulRequests : 0;

  const blendedCostPer1MTokensUsd =
    monthlyTokensMillions > 0 ? monthlySelfHostedUsd / monthlyTokensMillions : 0;

  const externalBlendedPer1MTokensUsd =
    monthlyTokensMillions > 0 ? monthlyExternalApiUsd / monthlyTokensMillions : 0;

  // Energy & carbon (Challenge #13)
  const monthlyKwh = (hw.avgPowerW * requiredGpus * 730) / 1000;
  const monthlyCo2Kg = (monthlyKwh * hw.carbonIntensityGPerKwh) / 1000;

  return {
    monthlySelfHostedUsd,
    monthlyExternalApiUsd,
    monthlySavingsUsd: monthlyExternalApiUsd - monthlySelfHostedUsd,
    costPerSuccessfulReqUsd,
    blendedCostPer1MTokensUsd,
    externalBlendedPer1MTokensUsd,
    vramRequiredGb,
    vramCapacityGb: hw.vramGb,
    vramFits,
    requiredGpus,
    monthlyKwh,
    monthlyCo2Kg,
    effectiveTotalRequestsPerDay,
  };
}
