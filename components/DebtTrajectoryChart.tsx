'use client'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine } from 'recharts'

const PALETTE = ['#f0cc5a','#60a5fa','#34d399','#f87171','#c084fc','#fb923c','#4ade80','#f472b6']

interface Props {
  profiles: { country: string; metrics: { year: number; debtToGDP: number }[] }[]
  metric: 'debtToGDP' | 'interestToRevenue' | 'primaryBalance'
  label: string
  refLine?: number
}

export default function DebtTrajectoryChart({ profiles, metric, label, refLine }: Props) {
  const years = [...new Set(profiles.flatMap(p => p.metrics.map(m => m.year)))].sort((a,b)=>a-b)
  const data  = years.map(y => {
    const pt: Record<string, number | string> = { year: y }
    profiles.forEach(p => {
      const m = p.metrics.find(m => m.year === y)
      if (m) pt[p.country] = (m as Record<string, number>)[metric] ?? 0
    })
    return pt
  })

  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={data} margin={{ top: 8, right: 16, bottom: 8, left: 8 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#151c2e" />
        <XAxis dataKey="year" tick={{ fill: '#3a4a60', fontSize: 11 }} axisLine={{ stroke: '#151c2e' }} tickLine={false} />
        <YAxis tick={{ fill: '#3a4a60', fontSize: 11 }} axisLine={{ stroke: '#151c2e' }} tickLine={false}
          tickFormatter={v => `${v}%`} />
        <Tooltip
          contentStyle={{ background: '#0b0e18', border: '1px solid #1a2440', borderRadius: 8, color: '#e8eaf0' }}
          formatter={(v: number) => [`${v}%`, '']}
          labelStyle={{ color: '#8a9ab8', fontSize: '0.78rem' }}
        />
        <Legend wrapperStyle={{ color: '#8a9ab8', fontSize: '0.8rem', paddingTop: 8 }} />
        {refLine !== undefined && (
          <ReferenceLine y={refLine} stroke="#e74c3c" strokeDasharray="5 3"
            label={{ value: `${refLine}% threshold`, fill: '#e74c3c', fontSize: 10, position: 'insideTopRight' }} />
        )}
        {profiles.map((p, i) => (
          <Line key={p.country} type="monotone" dataKey={p.country}
            stroke={PALETTE[i % PALETTE.length]} strokeWidth={2} dot={{ r: 3 }} />
        ))}
      </LineChart>
    </ResponsiveContainer>
  )
}
