import type { CountryRow, DebtMetrics, CountryProfile } from './types'

// IMF Debt Sustainability Analysis thresholds (emerging market benchmarks)
const THRESHOLDS = {
  debtToGDP:         { green: 60,  amber: 80  },   // % of GDP
  interestToRevenue: { green: 15,  amber: 25  },   // %
  primaryBalance:    { green: -2,  amber: -4  },   // % of GDP (less negative = better)
  externalDebtToGDP: { green: 40,  amber: 60  },   // %
  debtServiceRatio:  { green: 15,  amber: 25  },   // %
}

function scoreMetric(value: number, green: number, amber: number, higherIsBad = true): number {
  if (higherIsBad) {
    if (value <= green)  return 100
    if (value <= amber)  return 50
    return 0
  } else {
    if (value >= green)  return 100
    if (value >= amber)  return 50
    return 0
  }
}

function buildMetrics(row: CountryRow): DebtMetrics {
  const debtToGDP         = row.gdp > 0 ? (row.debtStock / row.gdp) * 100 : 0
  const interestToRevenue = row.revenue > 0 ? (row.interestPayments / row.revenue) * 100 : 0
  const primaryBalance    = row.gdp > 0 ? (row.primaryBalance / row.gdp) * 100 : 0
  const externalDebtToGDP = row.gdp > 0 ? (row.externalDebt / row.gdp) * 100 : 0
  const debtServiceRatio  = row.revenue > 0 ? (row.interestPayments / row.revenue) * 100 : 0
  const reservesCoverage  = row.externalDebt > 0 ? (row.fxReserves / row.externalDebt) * 12 : 0

  const scores = [
    scoreMetric(debtToGDP,         THRESHOLDS.debtToGDP.green,         THRESHOLDS.debtToGDP.amber),
    scoreMetric(interestToRevenue, THRESHOLDS.interestToRevenue.green,  THRESHOLDS.interestToRevenue.amber),
    scoreMetric(primaryBalance,    THRESHOLDS.primaryBalance.green,     THRESHOLDS.primaryBalance.amber, false),
    scoreMetric(debtServiceRatio,  THRESHOLDS.debtServiceRatio.green,   THRESHOLDS.debtServiceRatio.amber),
  ]
  if (row.externalDebt > 0)
    scores.push(scoreMetric(externalDebtToGDP, THRESHOLDS.externalDebtToGDP.green, THRESHOLDS.externalDebtToGDP.amber))

  const sustainabilityScore = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)

  const trafficLight: DebtMetrics['trafficLight'] =
    sustainabilityScore >= 70 ? 'green' : sustainabilityScore >= 40 ? 'amber' : 'red'
  const color = trafficLight === 'green' ? '#17c082' : trafficLight === 'amber' ? '#f59e0b' : '#e74c3c'

  const flags: string[] = []
  if (debtToGDP > THRESHOLDS.debtToGDP.amber)
    flags.push(`Debt/GDP at ${debtToGDP.toFixed(1)}% — exceeds 80% IMF amber threshold`)
  if (interestToRevenue > THRESHOLDS.interestToRevenue.amber)
    flags.push(`Interest/Revenue at ${interestToRevenue.toFixed(1)}% — debt service crowding out spending`)
  if (primaryBalance < THRESHOLDS.primaryBalance.amber)
    flags.push(`Primary deficit of ${Math.abs(primaryBalance).toFixed(1)}% of GDP — fiscal consolidation needed`)
  if (row.externalDebt > 0 && externalDebtToGDP > THRESHOLDS.externalDebtToGDP.amber)
    flags.push(`External debt at ${externalDebtToGDP.toFixed(1)}% of GDP — FX vulnerability`)
  if (reservesCoverage > 0 && reservesCoverage < 3)
    flags.push(`FX reserves cover only ${reservesCoverage.toFixed(1)} months of external debt — low buffer`)

  return {
    country: row.country, year: row.year,
    debtToGDP:         parseFloat(debtToGDP.toFixed(1)),
    interestToRevenue: parseFloat(interestToRevenue.toFixed(1)),
    primaryBalance:    parseFloat(primaryBalance.toFixed(2)),
    externalDebtToGDP: parseFloat(externalDebtToGDP.toFixed(1)),
    reservesCoverage:  parseFloat(reservesCoverage.toFixed(1)),
    debtServiceRatio:  parseFloat(debtServiceRatio.toFixed(1)),
    sustainabilityScore, trafficLight, color, flags,
  }
}

function trajectory(metrics: DebtMetrics[]): CountryProfile['trajectory'] {
  if (metrics.length < 2) return 'stable'
  const sorted = [...metrics].sort((a, b) => a.year - b.year)
  const first = sorted[0].sustainabilityScore
  const last  = sorted[sorted.length - 1].sustainabilityScore
  const delta = last - first
  if (delta > 8)  return 'improving'
  if (delta < -8) return 'deteriorating'
  return 'stable'
}

export function analyse(rows: CountryRow[]): CountryProfile[] {
  const byCountry = new Map<string, CountryRow[]>()
  rows.forEach(r => {
    const list = byCountry.get(r.country) ?? []
    list.push(r)
    byCountry.set(r.country, list)
  })

  return Array.from(byCountry.entries()).map(([country, crows]) => {
    const sorted  = crows.sort((a, b) => a.year - b.year)
    const metrics = sorted.map(buildMetrics)
    const latest  = metrics[metrics.length - 1]
    const traj    = trajectory(metrics)
    const trajectoryColor = traj === 'improving' ? '#17c082' : traj === 'stable' ? '#f59e0b' : '#e74c3c'
    return { country, latestYear: latest.year, metrics, latest, trajectory: traj, trajectoryColor }
  })
}
