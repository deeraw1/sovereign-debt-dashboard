import { NextRequest, NextResponse } from 'next/server'
import Papa from 'papaparse'
import { analyse } from '@/lib/sustainability'
import type { CountryRow } from '@/lib/types'

export const runtime = 'nodejs'
export const maxDuration = 30

export async function POST(req: NextRequest) {
  try {
    const form = await req.formData()
    const file = form.get('file') as File | null
    if (!file) return NextResponse.json({ error: 'No file uploaded' }, { status: 400 })

    const text   = await file.text()
    const parsed = Papa.parse<Record<string, string>>(text, {
      header: true, skipEmptyLines: true, dynamicTyping: true,
    })

    const n = (row: Record<string, string>, ...keys: string[]) => {
      for (const k of keys) {
        const v = parseFloat(String(row[k] ?? ''))
        if (!isNaN(v)) return v
      }
      return 0
    }

    const rows: CountryRow[] = parsed.data
      .filter(r => r['country'] && r['year'])
      .map(r => ({
        country:          String(r['country']).trim(),
        year:             parseInt(String(r['year'])),
        gdp:              n(r, 'gdp', 'GDP', 'gdp_usd'),
        debtStock:        n(r, 'debt_stock', 'debtStock', 'debt', 'total_debt'),
        interestPayments: n(r, 'interest_payments', 'interestPayments', 'interest'),
        revenue:          n(r, 'revenue', 'govt_revenue', 'fiscal_revenue'),
        primaryBalance:   n(r, 'primary_balance', 'primaryBalance', 'fiscal_balance'),
        externalDebt:     n(r, 'external_debt', 'externalDebt', 'ext_debt'),
        fxReserves:       n(r, 'fx_reserves', 'fxReserves', 'reserves'),
      }))

    if (rows.length === 0)
      return NextResponse.json({ error: 'No valid rows found. Check column names match the template.' }, { status: 400 })

    const profiles = analyse(rows)
    const allYears = [...new Set(rows.map(r => r.year))].sort((a, b) => a - b)
    const comparisonYear = allYears[allYears.length - 1]

    return NextResponse.json({ profiles, years: allYears, comparisonYear })
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 })
  }
}
