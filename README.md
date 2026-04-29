# Sovereign Debt Analytics

An emerging market sovereign debt dashboard analysing yield curves, default risk, and debt sustainability across countries using IMF and World Bank datasets.

## What It Does

- Analyses **sovereign yield curves** across multiple emerging market economies
- Computes **default risk scores** using debt sustainability indicators
- Models **debt-to-GDP trajectories** under different macroeconomic assumptions
- Benchmarks countries against IMF DSA thresholds (moderate and high risk)
- Tracks **interest/revenue ratios** — the key early warning indicator for debt distress
- Displays debt composition breakdowns (domestic vs external, concessional vs commercial)

## Key Indicators

| Indicator | Description |
|---|---|
| Debt/GDP | Stock of public debt as a share of the economy |
| Interest/Revenue | Debt service cost as % of government revenue |
| External Debt Share | Proportion of debt held in foreign currency |
| DSA Risk Rating | IMF-style classification: low / moderate / high |
| Yield Spread | Sovereign bond spread over US Treasuries |

## Tech Stack

- **Next.js 14** (App Router)
- **TypeScript**
- **Recharts** — multi-country debt trajectory and yield curve charts
- **PapaParse** — CSV data ingestion
- **Tailwind CSS**

## Run Locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Data Sources

- IMF World Economic Outlook database
- World Bank International Debt Statistics
- Country central bank and debt management office publications

---

Built by [Muhammed Adediran](https://adediran.xyz/contact)
