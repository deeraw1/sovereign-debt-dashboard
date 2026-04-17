'use client'
import { useState, useRef, useCallback } from 'react'
import dynamic from 'next/dynamic'
import Papa from 'papaparse'
import type { AnalyseResponse, CountryProfile } from '@/lib/types'

const DebtTrajectoryChart  = dynamic(() => import('./DebtTrajectoryChart'),  { ssr: false })
const DebtCompositionChart = dynamic(() => import('./DebtCompositionChart'), { ssr: false })

const ACCENT = '#f0cc5a'

const pct  = (n: number) => `${n.toFixed(1)}%`
const sign = (n: number) => `${n >= 0 ? '+' : ''}${n.toFixed(1)}%`

const SAMPLE_CSV = `country,year,gdp,debt_stock,interest_payments,revenue,primary_balance,external_debt,fx_reserves
Nigeria,2020,432,87,14.8,15.5,-5.2,24,36
Nigeria,2021,441,103,16.3,17.2,-4.8,27,41
Nigeria,2022,477,113,19.8,19.1,-5.6,35,37
Nigeria,2023,507,119,22.4,21.3,-4.9,36,33
Nigeria,2024,525,131,25.1,23.0,-5.8,38,31
Ghana,2020,68,30,4.1,7.2,-7.2,22,7
Ghana,2021,77,35,4.8,8.1,-6.8,24,7
Ghana,2022,72,50,6.2,7.8,-9.4,28,6
Ghana,2023,76,55,7.1,9.1,-4.2,29,5
Ghana,2024,80,52,7.8,11.2,-2.1,27,6
Kenya,2020,101,57,3.2,15.8,-4.1,30,8
Kenya,2021,110,63,3.8,17.2,-3.7,33,9
Kenya,2022,118,70,4.4,19.0,-3.5,35,8
Kenya,2023,126,76,5.1,20.8,-3.1,37,8
Kenya,2024,133,81,5.6,22.5,-2.8,38,9
Egypt,2020,362,279,18.9,42.1,-3.3,115,36
Egypt,2021,394,291,21.3,46.5,-3.1,118,38
Egypt,2022,477,316,24.6,50.2,-3.8,130,34
Egypt,2023,396,356,28.4,54.8,-2.6,140,29
Egypt,2024,420,370,31.2,60.1,-2.0,148,32
SouthAfrica,2020,335,239,10.8,92.1,-7.8,68,53
SouthAfrica,2021,419,259,11.8,104.3,-5.4,70,55
SouthAfrica,2022,405,268,13.1,112.8,-4.1,72,54
SouthAfrica,2023,377,278,14.2,116.4,-4.3,74,52
SouthAfrica,2024,390,285,15.1,120.8,-3.8,75,51`

function TrafficDot({ light }: { light: 'green' | 'amber' | 'red' }) {
  const color = light === 'green' ? '#17c082' : light === 'amber' ? '#f59e0b' : '#e74c3c'
  return <span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: '50%', background: color, marginRight: 6, flexShrink: 0 }} />
}

function ScoreBar({ score, color }: { score: number; color: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <div style={{ flex: 1, background: 'var(--border2)', borderRadius: 4, height: 6, overflow: 'hidden' }}>
        <div style={{ width: `${score}%`, height: '100%', background: color, borderRadius: 4 }} />
      </div>
      <span style={{ fontSize: '0.82rem', fontWeight: 700, color, minWidth: 32 }}>{score}</span>
    </div>
  )
}

function MetricCard({ label, value, color, sub }: { label: string; value: string; color?: string; sub?: string }) {
  return (
    <div style={{ background: 'var(--surface2)', border: '1px solid var(--border2)', borderRadius: 10, padding: '14px 16px', textAlign: 'center' }}>
      <div style={{ fontSize: '0.66rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1, color: 'var(--muted)', marginBottom: 6 }}>{label}</div>
      <div style={{ fontSize: '1.4rem', fontWeight: 800, color: color ?? 'var(--text)', lineHeight: 1 }}>{value}</div>
      {sub && <div style={{ fontSize: '0.7rem', color: 'var(--muted)', marginTop: 4 }}>{sub}</div>}
    </div>
  )
}

function CountryCard({ profile, expanded, onToggle }: { profile: CountryProfile; expanded: boolean; onToggle: () => void }) {
  const { latest } = profile
  return (
    <div style={{ background: 'var(--surface)', border: `1px solid ${expanded ? latest.color + '44' : 'var(--border)'}`, borderRadius: 12, overflow: 'hidden', transition: 'border-color 0.2s' }}>
      <div onClick={onToggle} style={{ padding: '16px 20px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <TrafficDot light={latest.trafficLight} />
          <span style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--text)' }}>{profile.country}</span>
          <span style={{ fontSize: '0.74rem', color: latest.color, background: latest.color + '18', border: `1px solid ${latest.color}33`, borderRadius: 12, padding: '2px 10px', fontWeight: 600 }}>
            Score {latest.sustainabilityScore}
          </span>
          <span style={{ fontSize: '0.74rem', color: profile.trajectoryColor, fontWeight: 600 }}>
            {profile.trajectory === 'improving' ? '↑' : profile.trajectory === 'deteriorating' ? '↓' : '→'} {profile.trajectory}
          </span>
        </div>
        <div style={{ display: 'flex', gap: 24, alignItems: 'center' }}>
          <span style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>Debt/GDP <strong style={{ color: latest.debtToGDP > 80 ? '#e74c3c' : latest.debtToGDP > 60 ? '#f59e0b' : '#17c082' }}>{pct(latest.debtToGDP)}</strong></span>
          <span style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>Int/Rev <strong style={{ color: latest.interestToRevenue > 25 ? '#e74c3c' : latest.interestToRevenue > 15 ? '#f59e0b' : '#17c082' }}>{pct(latest.interestToRevenue)}</strong></span>
          <span style={{ color: 'var(--faint)', fontSize: '1rem' }}>{expanded ? '▲' : '▼'}</span>
        </div>
      </div>

      {expanded && (
        <div style={{ borderTop: '1px solid var(--border)', padding: '20px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(140px,1fr))', gap: 12, marginBottom: 20 }}>
            <MetricCard label="Debt / GDP"       value={pct(latest.debtToGDP)}         color={latest.debtToGDP > 80 ? '#e74c3c' : latest.debtToGDP > 60 ? '#f59e0b' : '#17c082'} />
            <MetricCard label="Int / Revenue"    value={pct(latest.interestToRevenue)}  color={latest.interestToRevenue > 25 ? '#e74c3c' : latest.interestToRevenue > 15 ? '#f59e0b' : '#17c082'} />
            <MetricCard label="Primary Balance"  value={sign(latest.primaryBalance)}    color={latest.primaryBalance >= -2 ? '#17c082' : latest.primaryBalance >= -4 ? '#f59e0b' : '#e74c3c'} sub="% of GDP" />
            {latest.externalDebtToGDP > 0 && <MetricCard label="Ext. Debt / GDP" value={pct(latest.externalDebtToGDP)} color={latest.externalDebtToGDP > 60 ? '#e74c3c' : latest.externalDebtToGDP > 40 ? '#f59e0b' : '#17c082'} />}
            {latest.reservesCoverage > 0 && <MetricCard label="Reserves Cover" value={`${latest.reservesCoverage.toFixed(1)}m`} color={latest.reservesCoverage < 3 ? '#e74c3c' : latest.reservesCoverage < 6 ? '#f59e0b' : '#17c082'} sub="months" />}
            <MetricCard label="Sust. Score" value={`${latest.sustainabilityScore}/100`} color={latest.color} />
          </div>

          {latest.flags.length > 0 && (
            <div style={{ marginBottom: 20 }}>
              <div style={{ fontSize: '0.7rem', fontWeight: 700, color: ACCENT, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 10 }}>Risk Flags</div>
              {latest.flags.map((f, i) => (
                <div key={i} style={{ display: 'flex', gap: 10, padding: '8px 12px', background: 'rgba(231,76,60,0.06)', border: '1px solid rgba(231,76,60,0.15)', borderRadius: 7, marginBottom: 6 }}>
                  <span style={{ color: '#e74c3c', fontWeight: 700, flexShrink: 0 }}>!</span>
                  <span style={{ color: 'var(--muted)', fontSize: '0.83rem', lineHeight: 1.5 }}>{f}</span>
                </div>
              ))}
            </div>
          )}

          {/* time series table */}
          <div style={{ overflowX: 'auto' }}>
            <table className="htable" style={{ width: '100%', minWidth: 560, whiteSpace: 'nowrap' }}>
              <thead>
                <tr>
                  {['Year','Debt/GDP','Int/Revenue','Primary Bal.','Ext Debt/GDP','Score'].map(h => <th key={h}>{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {profile.metrics.map(m => (
                  <tr key={m.year}>
                    <td style={{ fontWeight: 600 }}>{m.year}</td>
                    <td style={{ color: m.debtToGDP > 80 ? '#e74c3c' : m.debtToGDP > 60 ? '#f59e0b' : '#17c082' }}>{pct(m.debtToGDP)}</td>
                    <td style={{ color: m.interestToRevenue > 25 ? '#e74c3c' : m.interestToRevenue > 15 ? '#f59e0b' : '#17c082' }}>{pct(m.interestToRevenue)}</td>
                    <td style={{ color: m.primaryBalance >= -2 ? '#17c082' : m.primaryBalance >= -4 ? '#f59e0b' : '#e74c3c' }}>{sign(m.primaryBalance)}</td>
                    <td style={{ color: 'var(--muted)' }}>{m.externalDebtToGDP > 0 ? pct(m.externalDebtToGDP) : '—'}</td>
                    <td><ScoreBar score={m.sustainabilityScore} color={m.color} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

export default function SovereignApp() {
  const [file,       setFile]       = useState<File | null>(null)
  const [dragging,   setDragging]   = useState(false)
  const [rowCount,   setRowCount]   = useState(0)
  const [result,     setResult]     = useState<AnalyseResponse | null>(null)
  const [loading,    setLoading]    = useState(false)
  const [error,      setError]      = useState('')
  const [expanded,   setExpanded]   = useState<string | null>(null)
  const [chartMetric, setChartMetric] = useState<'debtToGDP' | 'interestToRevenue' | 'primaryBalance'>('debtToGDP')
  const fileRef = useRef<HTMLInputElement>(null)

  const loadFile = useCallback((f: File) => {
    setFile(f); setResult(null); setError('')
    const reader = new FileReader()
    reader.onload = e => {
      const parsed = Papa.parse(e.target?.result as string, { header: true, skipEmptyLines: true })
      setRowCount(parsed.data.length)
    }
    reader.readAsText(f)
  }, [])

  function loadSample() {
    const blob = new Blob([SAMPLE_CSV], { type: 'text/csv' })
    const f = new File([blob], 'sample_sovereign_debt.csv', { type: 'text/csv' })
    loadFile(f)
  }

  async function handleAnalyse() {
    if (!file) return
    setLoading(true); setError('')
    try {
      const form = new FormData()
      form.append('file', file)
      const res  = await fetch('/api/analyse', { method: 'POST', body: form })
      const data = await res.json()
      if (data.error) throw new Error(data.error)
      setResult(data)
      if (data.profiles?.length > 0) setExpanded(data.profiles[0].country)
      setTimeout(() => document.getElementById('results')?.scrollIntoView({ behavior: 'smooth' }), 100)
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e))
    } finally { setLoading(false) }
  }

  const metricLabel = { debtToGDP: 'Debt / GDP (%)', interestToRevenue: 'Interest / Revenue (%)', primaryBalance: 'Primary Balance (% GDP)' }
  const metricRef   = { debtToGDP: 80, interestToRevenue: 25, primaryBalance: undefined }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', padding: '32px 16px' }}>
      <div style={{ maxWidth: 1060, margin: '0 auto' }}>

        {/* Hero */}
        <div style={{ background: 'linear-gradient(135deg,#0b0a02 0%,#1a1505 55%,#2a2108 100%)', borderRadius: 16, padding: '48px 52px', marginBottom: 36, position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', right: 40, top: -10, fontSize: 180, opacity: 0.04, color: '#fff', lineHeight: 1, userSelect: 'none' }}>$</div>
          <h1 style={{ fontSize: '2.1rem', fontWeight: 800, color: '#fff', marginBottom: 8 }}>Sovereign Debt Dashboard</h1>
          <p style={{ color: '#c8b87a', fontSize: '1rem', maxWidth: 560 }}>
            IMF-aligned debt sustainability analysis. Upload multi-country debt data and get risk scores, trajectory signals, and cross-country comparisons instantly.
          </p>
          <div style={{ marginTop: 20, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {['Debt/GDP','Interest/Revenue','Primary Balance','DSA Score','Traffic Light','Multi-Country'].map(t => (
              <span key={t} className="tag">{t}</span>
            ))}
          </div>
        </div>

        {/* Upload */}
        <div className="section-label">Step 01</div>
        <div className="section-title">Upload Sovereign Debt Data</div>

        <div onClick={() => fileRef.current?.click()}
          onDragOver={e => { e.preventDefault(); setDragging(true) }}
          onDragLeave={() => setDragging(false)}
          onDrop={e => { e.preventDefault(); setDragging(false); const f = e.dataTransfer.files?.[0]; if (f) loadFile(f) }}
          style={{ background: dragging ? '#110f02' : 'var(--surface)', border: `2px dashed ${dragging ? ACCENT : 'var(--border2)'}`, borderRadius: 14, padding: '40px 24px', textAlign: 'center', cursor: 'pointer', transition: 'all 0.2s', marginBottom: 12 }}>
          <input ref={fileRef} type="file" accept=".csv" onChange={e => { const f = e.target.files?.[0]; if (f) loadFile(f) }} style={{ display: 'none' }} />
          {file ? (
            <>
              <div style={{ color: 'var(--text)', fontWeight: 700, fontSize: '0.95rem', marginBottom: 4 }}>{file.name}</div>
              <div style={{ color: 'var(--faint)', fontSize: '0.8rem' }}>{rowCount.toLocaleString()} rows · {(file.size / 1024).toFixed(1)} KB · click to replace</div>
            </>
          ) : (
            <>
              <div style={{ color: 'var(--muted)', fontWeight: 600, marginBottom: 6 }}>Click to browse or drag CSV here</div>
              <div style={{ color: 'var(--faint)', fontSize: '0.8rem' }}>One row per country per year · see required columns below</div>
            </>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 24, flexWrap: 'wrap' }}>
          <button onClick={loadSample} style={{ background: 'rgba(240,204,90,0.1)', color: ACCENT, border: '1px solid rgba(240,204,90,0.25)', borderRadius: 8, padding: '7px 16px', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer' }}>
            Load sample (5 African economies)
          </button>
          <div style={{ color: 'var(--faint)', fontSize: '0.76rem' }}>
            Required: <code style={{ color: 'var(--muted)', fontFamily: 'monospace' }}>country, year, gdp, debt_stock, interest_payments, revenue, primary_balance</code>
            &nbsp;· Optional: <code style={{ color: 'var(--muted)', fontFamily: 'monospace' }}>external_debt, fx_reserves</code>
          </div>
        </div>

        {/* IMF thresholds reference */}
        <div className="card" style={{ marginBottom: 28 }}>
          <div style={{ fontSize: '0.72rem', fontWeight: 700, color: ACCENT, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 14 }}>IMF Benchmark Thresholds (Emerging Markets)</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(200px,1fr))', gap: 10 }}>
            {[
              { metric: 'Debt / GDP',          green: '< 60%',  amber: '60–80%',  red: '> 80%' },
              { metric: 'Interest / Revenue',  green: '< 15%',  amber: '15–25%',  red: '> 25%' },
              { metric: 'Primary Balance',      green: '> −2%',  amber: '−2–−4%',  red: '< −4%' },
              { metric: 'External Debt / GDP', green: '< 40%',  amber: '40–60%',  red: '> 60%' },
            ].map(({ metric, green, amber, red }) => (
              <div key={metric} style={{ background: 'var(--surface2)', border: '1px solid var(--border2)', borderRadius: 8, padding: '12px 14px' }}>
                <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--muted)', marginBottom: 8 }}>{metric}</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <div style={{ fontSize: '0.76rem', color: '#17c082' }}>● {green}</div>
                  <div style={{ fontSize: '0.76rem', color: '#f59e0b' }}>● {amber}</div>
                  <div style={{ fontSize: '0.76rem', color: '#e74c3c' }}>● {red}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {error && (
          <div style={{ background: 'rgba(231,76,60,0.1)', border: '1px solid rgba(231,76,60,0.3)', borderRadius: 8, padding: '11px 16px', color: '#f87171', fontSize: '0.85rem', marginBottom: 16 }}>{error}</div>
        )}

        <button className="btn-primary" onClick={handleAnalyse} disabled={loading || !file}>
          {loading ? 'Analysing…' : 'Run Debt Sustainability Analysis'}
        </button>

        {/* Results */}
        {result && (
          <div id="results">
            <hr />
            <div className="section-label">Results</div>
            <div className="section-title">Debt Sustainability Assessment — {result.comparisonYear}</div>

            {/* Summary comparison table */}
            <div style={{ overflowX: 'auto', marginBottom: 24 }}>
              <table className="htable" style={{ width: '100%', minWidth: 700, whiteSpace: 'nowrap' }}>
                <thead>
                  <tr>
                    {['Country','Score','Status','Trend','Debt/GDP','Int/Revenue','Primary Bal.','Ext Debt/GDP'].map(h => <th key={h}>{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {[...result.profiles].sort((a,b) => b.latest.sustainabilityScore - a.latest.sustainabilityScore).map(p => (
                    <tr key={p.country} onClick={() => setExpanded(expanded === p.country ? null : p.country)} style={{ cursor: 'pointer' }}>
                      <td style={{ fontWeight: 700 }}>{p.country}</td>
                      <td><ScoreBar score={p.latest.sustainabilityScore} color={p.latest.color} /></td>
                      <td><TrafficDot light={p.latest.trafficLight} />{p.latest.trafficLight.toUpperCase()}</td>
                      <td style={{ color: p.trajectoryColor, fontWeight: 600 }}>
                        {p.trajectory === 'improving' ? '↑' : p.trajectory === 'deteriorating' ? '↓' : '→'} {p.trajectory}
                      </td>
                      <td style={{ color: p.latest.debtToGDP > 80 ? '#e74c3c' : p.latest.debtToGDP > 60 ? '#f59e0b' : '#17c082' }}>{pct(p.latest.debtToGDP)}</td>
                      <td style={{ color: p.latest.interestToRevenue > 25 ? '#e74c3c' : p.latest.interestToRevenue > 15 ? '#f59e0b' : '#17c082' }}>{pct(p.latest.interestToRevenue)}</td>
                      <td style={{ color: p.latest.primaryBalance >= -2 ? '#17c082' : p.latest.primaryBalance >= -4 ? '#f59e0b' : '#e74c3c' }}>{sign(p.latest.primaryBalance)}</td>
                      <td style={{ color: 'var(--muted)' }}>{p.latest.externalDebtToGDP > 0 ? pct(p.latest.externalDebtToGDP) : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Charts */}
            <hr />
            <div className="section-label">Analysis 01</div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 22, flexWrap: 'wrap', gap: 12 }}>
              <div className="section-title" style={{ marginBottom: 0, border: 'none', paddingBottom: 0 }}>Debt Trajectory — {metricLabel[chartMetric]}</div>
              <div style={{ display: 'flex', gap: 8 }}>
                {(['debtToGDP', 'interestToRevenue', 'primaryBalance'] as const).map(m => (
                  <button key={m} onClick={() => setChartMetric(m)} style={{
                    padding: '5px 12px', borderRadius: 7, fontSize: '0.76rem', fontWeight: 600, cursor: 'pointer',
                    background: chartMetric === m ? 'rgba(240,204,90,0.15)' : 'transparent',
                    border: `1px solid ${chartMetric === m ? 'rgba(240,204,90,0.4)' : 'var(--border2)'}`,
                    color: chartMetric === m ? ACCENT : 'var(--muted)',
                  }}>
                    {{ debtToGDP: 'Debt/GDP', interestToRevenue: 'Int/Revenue', primaryBalance: 'Primary Bal.' }[m]}
                  </button>
                ))}
              </div>
            </div>
            <DebtTrajectoryChart profiles={result.profiles} metric={chartMetric} label={metricLabel[chartMetric]} refLine={metricRef[chartMetric]} />

            <hr />
            <div className="section-label">Analysis 02</div>
            <div className="section-title">Debt Composition — Latest Year</div>
            <DebtCompositionChart profiles={result.profiles} />

            {/* Country cards */}
            <hr />
            <div className="section-label">Analysis 03</div>
            <div className="section-title">Country Deep-Dive</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {result.profiles.map(p => (
                <CountryCard key={p.country} profile={p}
                  expanded={expanded === p.country}
                  onToggle={() => setExpanded(expanded === p.country ? null : p.country)} />
              ))}
            </div>

            <div style={{ marginTop: 32, padding: '13px 18px', background: 'var(--surface)', borderLeft: '3px solid var(--border2)', borderRadius: '0 8px 8px 0', color: 'var(--faint)', fontSize: '0.78rem' }}>
              <strong style={{ color: 'var(--muted)' }}>Methodology:</strong> Thresholds based on IMF Debt Sustainability Analysis framework for emerging market economies. Sustainability scores are composite indicators — not official IMF ratings. All values in USD billions.
            </div>
          </div>
        )}

        {/* Footer */}
        <div style={{ marginTop: 56, paddingTop: 28, borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
          <div style={{ color: 'var(--faint)', fontSize: '0.82rem', lineHeight: 1.8 }}>
            <span style={{ color: 'var(--muted)', fontWeight: 700, fontSize: '0.85rem' }}>Muhammed Adediran</span><br />
            Financial Data Analyst · Sovereign Risk · Macro Finance
          </div>
          <a href="https://adediran.xyz/contact" target="_blank" rel="noreferrer"
            style={{ color: ACCENT, fontWeight: 600, fontSize: '0.85rem', border: '1px solid rgba(240,204,90,0.25)', borderRadius: 8, padding: '9px 20px', textDecoration: 'none' }}>
            Get in touch
          </a>
        </div>

      </div>
    </div>
  )
}
