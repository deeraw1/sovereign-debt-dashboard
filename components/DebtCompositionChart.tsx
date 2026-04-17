'use client'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'

interface Props {
  profiles: {
    country: string
    latest: { debtToGDP: number; externalDebtToGDP: number }
  }[]
}

export default function DebtCompositionChart({ profiles }: Props) {
  const data = profiles.map(p => ({
    country: p.country.length > 12 ? p.country.slice(0, 10) + '…' : p.country,
    'Total Debt/GDP':    p.latest.debtToGDP,
    'External Debt/GDP': p.latest.externalDebtToGDP > 0 ? p.latest.externalDebtToGDP : undefined,
  }))

  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={data} margin={{ top: 8, right: 16, bottom: 8, left: 8 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#151c2e" />
        <XAxis dataKey="country" tick={{ fill: '#8a9ab8', fontSize: 10 }} axisLine={{ stroke: '#151c2e' }} tickLine={false} />
        <YAxis tick={{ fill: '#3a4a60', fontSize: 11 }} axisLine={{ stroke: '#151c2e' }} tickLine={false}
          tickFormatter={v => `${v}%`} />
        <Tooltip
          contentStyle={{ background: '#0b0e18', border: '1px solid #1a2440', borderRadius: 8, color: '#e8eaf0' }}
          formatter={(v: number) => [`${v}%`]}
          labelStyle={{ color: '#8a9ab8', fontSize: '0.78rem' }}
        />
        <Legend wrapperStyle={{ color: '#8a9ab8', fontSize: '0.8rem', paddingTop: 8 }} />
        <Bar dataKey="Total Debt/GDP"    fill="#f0cc5a" opacity={0.85} radius={[3,3,0,0]} />
        <Bar dataKey="External Debt/GDP" fill="#60a5fa" opacity={0.75} radius={[3,3,0,0]} />
      </BarChart>
    </ResponsiveContainer>
  )
}
