export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import { NextResponse } from 'next/server'

const TARGET = process.env.IA_BASE_URL || 'http://127.0.0.1:8000/interpretar' // Usa 127.0.0.1, no localhost

async function getText(res: Response) {
  try { return await res.text() } catch { return '' }
}

export async function POST(req: Request) {
  try {
    const body = await req.json()

    // Health-check solo en desarrollo
    if (process.env.NODE_ENV === 'development') {
      try {
        const healthUrl = 'http://127.0.0.1:8000/health'
        const health = await fetch(healthUrl, { cache: 'no-store' })
        if (!health.ok) {
          const ht = await getText(health)
          return NextResponse.json(
            { error: `IA /health => ${health.status}`, detail: ht, target: TARGET },
            { status: 502 }
          )
        }
      } catch (e: any) {
        return NextResponse.json(
          {
            error: `No se pudo conectar a ${TARGET}`,
            detail: e?.message ?? 'ECONNREFUSED',
            hint: '¿Uvicorn corriendo? ¿Ruta correcta en IA_BASE_URL?',
          },
          { status: 502 }
        )
      }
    }

    // Reenvío real
    const res = await fetch(TARGET, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      cache: 'no-store',
    })

    const text = await getText(res)
    if (!res.ok) {
      return NextResponse.json(
        { error: `IA ${res.status}`, detail: text, target: TARGET },
        { status: res.status }
      )
    }

    try { return NextResponse.json(JSON.parse(text), { status: 200 }) }
    catch { return new NextResponse(text, { status: 200, headers: { 'Content-Type': 'application/json' } }) }
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? 'Proxy error' }, { status: 500 })
  }
}

export async function GET() { return NextResponse.json({ error: 'Method Not Allowed' }, { status: 405 }) }
