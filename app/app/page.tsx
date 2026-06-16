'use client'

import { useCallback, useEffect } from 'react'
import { useTideCloak } from '@tidecloak/nextjs'
import { useRouter } from 'next/navigation'
import { Chip, colors, pageStyle, primaryButtonStyle, product } from './shared'

export default function LoginPage() {
  const { login, authenticated, isInitializing } = useTideCloak()
  const router = useRouter()

  const onLogin = useCallback(() => login(), [login])

  useEffect(() => {
    if (authenticated) router.push('/home')
  }, [authenticated, router])

  return (
    <main style={pageStyle}>
      <section style={{ minHeight: '100vh', maxWidth: 1180, margin: '0 auto', padding: 24, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 24, alignItems: 'center' }}>
        <div style={{ background: 'rgba(255,255,255,.82)', border: '1px solid #eadfca', borderRadius: 24, padding: 32, boxShadow: '0 18px 45px rgba(54, 37, 18, .12)' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, marginBottom: 24 }}>
            <div style={{ width: 50, height: 50, borderRadius: 16, background: `linear-gradient(135deg, ${colors.brand}, ${colors.accent})`, color: 'white', display: 'grid', placeItems: 'center', fontWeight: 900 }}>FQ</div>
            <div>
              <strong style={{ fontSize: 20 }}>{product.name}</strong>
              <p style={{ margin: 0, color: colors.grey, fontSize: 14 }}>TideCloak custody rails</p>
            </div>
          </div>
          <Chip>Disposition authority that expires</Chip>
          <h1 style={{ fontSize: 48, lineHeight: .95, letterSpacing: '-.06em', margin: '18px 0 16px' }}>The dead should never depend on one living master key.</h1>
          <p style={{ color: colors.grey, fontSize: 17, lineHeight: 1.55, margin: '0 0 24px' }}>FinalQuorum turns a donor’s wishes, family quorum, county permit, facility boundary, and time window into the control system itself. No funeral home, lab, courier, broker, or relative can override it alone.</p>
          <button onClick={onLogin} disabled={isInitializing} style={{ ...primaryButtonStyle, fontSize: 16, padding: '15px 22px' }}>{isInitializing ? 'Preparing Tide session…' : 'Continue with Tide'}</button>
          <p style={{ color: colors.grey, fontSize: 13, marginTop: 14 }}>DPoP-bound Tide sessions stay on. Authority is conditional, scoped, and dies after use.</p>
        </div>
        <div style={{ position: 'relative', minHeight: 520, borderRadius: 24, background: `linear-gradient(145deg, ${colors.black}, #2b1a0d)`, overflow: 'hidden', boxShadow: '0 24px 70px rgba(18,16,13,.24)', color: 'white', padding: 28 }}>
          <div style={{ position: 'absolute', width: 260, height: 260, borderRadius: '50%', background: 'rgba(20,184,166,.22)', right: -60, top: -40 }} />
          <h2 style={{ fontSize: 24, margin: '0 0 8px' }}>Release Gate</h2>
          <p style={{ color: '#d8cab4', lineHeight: 1.55, maxWidth: 420 }}>A cremation or anatomy-lab transfer clears only when every exact condition is present.</p>
          {[
            ['Donor instruction', 'Cremation only at North Star Memorial', 'locked'],
            ['Family quorum', 'Maya Reed + Jonas Reed approved', '2 / 2'],
            ['County permit', 'Denver County CR-8841', 'valid'],
            ['Expiry', 'Window closes 2026-06-15 17:00', 'live'],
          ].map(([label, value, status]) => (
            <div key={label} style={{ marginTop: 16, background: 'rgba(255,255,255,.08)', border: '1px solid rgba(255,255,255,.14)', borderRadius: 18, padding: 18, backdropFilter: 'blur(10px)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}><strong>{label}</strong><span style={{ color: colors.accent, fontWeight: 800 }}>{status}</span></div>
              <p style={{ color: '#f7ead6', margin: '8px 0 0', fontSize: 15 }}>{value}</p>
            </div>
          ))}
          <div style={{ position: 'absolute', left: 28, right: 28, bottom: 28, borderRadius: 18, background: '#dcfce7', color: colors.success, padding: 18, fontWeight: 900 }}>Release permitted only for this action, this facility, this window.</div>
        </div>
      </section>
    </main>
  )
}
