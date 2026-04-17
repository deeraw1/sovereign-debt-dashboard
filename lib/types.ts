export interface CountryRow {
  country:          string
  year:             number
  gdp:              number   // USD billions
  debtStock:        number   // USD billions
  interestPayments: number   // USD billions
  revenue:          number   // USD billions
  primaryBalance:   number   // USD billions (negative = deficit)
  externalDebt:     number   // USD billions (0 if not provided)
  fxReserves:       number   // USD billions (0 if not provided)
}

export interface DebtMetrics {
  country:            string
  year:               number
  debtToGDP:          number   // %
  interestToRevenue:  number   // %
  primaryBalance:     number   // % of GDP
  externalDebtToGDP:  number   // %
  reservesCoverage:   number   // months of imports proxy (reserves/external debt * 12)
  debtServiceRatio:   number   // interest / revenue %
  sustainabilityScore: number  // 0–100 (100 = most sustainable)
  trafficLight:       'green' | 'amber' | 'red'
  color:              string
  flags:              string[]
}

export interface CountryProfile {
  country:      string
  latestYear:   number
  metrics:      DebtMetrics[]       // time series
  latest:       DebtMetrics
  trajectory:   'improving' | 'stable' | 'deteriorating'
  trajectoryColor: string
}

export interface AnalyseResponse {
  profiles:     CountryProfile[]
  years:        number[]
  comparisonYear: number
}
