import Link from 'next/link'
import type { CSSProperties, ReactNode } from 'react'

export const product = {
  name: 'FinalQuorum',
  tagline: 'Co-control the dead without trusting the living.',
  storagePrefix: 'finalquorum',
}

export const colors = {
  brand: '#78350f',
  accent: '#14b8a6',
  black: '#12100d',
  offWhite: '#fffaf0',
  grey: '#71685d',
  line: '#eadfca',
  danger: '#b91c1c',
  success: '#047857',
}

export const pageStyle: CSSProperties = {
  minHeight: '100vh',
  background: 'radial-gradient(circle at top left, rgba(20,184,166,.18), transparent 34%), linear-gradient(135deg, #fffaf0 0%, #f5efe2 55%, #efe2cb 100%)',
  color: colors.black,
  fontFamily: 'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
}

export const wrapStyle: CSSProperties = { maxWidth: 1120, margin: '0 auto', padding: '24px' }
export const cardStyle: CSSProperties = { background: 'rgba(255,255,255,.86)', border: `1px solid ${colors.line}`, borderRadius: 24, boxShadow: '0 18px 45px rgba(54, 37, 18, .12)', padding: 24 }
export const panelStyle: CSSProperties = { background: '#fffdf7', border: `1px solid ${colors.line}`, borderRadius: 18, padding: 18 }
export const inputStyle: CSSProperties = { width: '100%', boxSizing: 'border-box', border: `1px solid ${colors.line}`, borderRadius: 12, padding: '12px 14px', fontSize: 15, lineHeight: 1.55, color: colors.black, background: '#fffefb', outlineColor: colors.accent }
export const labelStyle: CSSProperties = { display: 'grid', gap: 6, color: colors.black, fontWeight: 700, fontSize: 14 }
export const hintStyle: CSSProperties = { color: colors.grey, fontSize: 14, lineHeight: 1.55, margin: 0 }
export const gridStyle: CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16 }
export const primaryButtonStyle: CSSProperties = { border: 0, borderRadius: 14, padding: '13px 18px', background: `linear-gradient(135deg, ${colors.brand}, #451a03)`, color: 'white', fontWeight: 800, fontSize: 15, cursor: 'pointer', boxShadow: '0 10px 24px rgba(120, 53, 15, .24)' }
export const secondaryButtonStyle: CSSProperties = { border: `1px solid ${colors.line}`, borderRadius: 14, padding: '12px 16px', background: '#fffdf7', color: colors.brand, fontWeight: 800, fontSize: 15, cursor: 'pointer', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }

const nav = [
  ['/home', 'Command'],
  ['/01-rule', 'Rule'],
  ['/02-approvals', 'Approvals'],
  ['/03-release', 'Release gate'],
  ['/04-audit', 'Audit'],
]

export function Shell({ eyebrow, title, subtitle, children, action }: { eyebrow: string; title: string; subtitle: string; children: ReactNode; action?: ReactNode }) {
  return (
    <main style={pageStyle}>
      <div style={wrapStyle}>
        <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, marginBottom: 24, flexWrap: 'wrap' }}>
          <Link href="/home" style={{ display: 'flex', alignItems: 'center', gap: 12, color: colors.black, textDecoration: 'none' }}>
            <div style={{ width: 44, height: 44, borderRadius: 14, background: `linear-gradient(135deg, ${colors.brand}, ${colors.accent})`, color: 'white', display: 'grid', placeItems: 'center', fontWeight: 900, letterSpacing: -1 }}>FQ</div>
            <div>
              <strong style={{ fontSize: 18 }}>{product.name}</strong>
              <p style={{ ...hintStyle, marginTop: 2 }}>{product.tagline}</p>
            </div>
          </Link>
          <nav style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {nav.map(([href, label]) => <Link key={href} href={href} style={{ ...secondaryButtonStyle, padding: '9px 12px', fontSize: 13 }}>{label}</Link>)}
          </nav>
        </header>
        <section style={{ ...cardStyle, marginBottom: 16 }}>
          <div style={{ color: colors.accent, textTransform: 'uppercase', letterSpacing: '.12em', fontSize: 12, fontWeight: 900 }}>{eyebrow}</div>
          <div style={{ display: 'flex', alignItems: 'end', justifyContent: 'space-between', gap: 20, flexWrap: 'wrap' }}>
            <div>
              <h1 style={{ fontSize: 32, lineHeight: 1.05, margin: '10px 0 8px', letterSpacing: '-.04em' }}>{title}</h1>
              <p style={{ ...hintStyle, maxWidth: 720, fontSize: 15 }}>{subtitle}</p>
            </div>
            {action}
          </div>
        </section>
        {children}
      </div>
    </main>
  )
}

export function Field({ label, name, placeholder, textarea = false }: { label: string; name: string; placeholder: string; textarea?: boolean }) {
  return (
    <label style={labelStyle}>{label}
      {textarea ? <textarea name={name} placeholder={placeholder} rows={4} style={{ ...inputStyle, resize: 'vertical' }} /> : <input name={name} placeholder={placeholder} style={inputStyle} />}
    </label>
  )
}

export function Chip({ tone = 'neutral', children }: { tone?: 'neutral' | 'good' | 'bad'; children: ReactNode }) {
  const bg = tone === 'good' ? '#dcfce7' : tone === 'bad' ? '#fee2e2' : '#f5ead7'
  const color = tone === 'good' ? colors.success : tone === 'bad' ? colors.danger : colors.brand
  return <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 10px', borderRadius: 999, background: bg, color, fontSize: 13, fontWeight: 800 }}>{children}</span>
}

export function saveJson(key: string, value: unknown) {
  if (typeof window !== 'undefined') localStorage.setItem(`${product.storagePrefix}:${key}`, JSON.stringify(value))
}

export function readJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback
  try {
    const raw = localStorage.getItem(`${product.storagePrefix}:${key}`)
    return raw ? JSON.parse(raw) as T : fallback
  } catch {
    return fallback
  }
}
