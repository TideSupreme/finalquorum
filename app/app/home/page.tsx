'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { useTideCloak } from '@tidecloak/nextjs'
import { Chip, Shell, cardStyle, colors, gridStyle, hintStyle, panelStyle, primaryButtonStyle, readJson, secondaryButtonStyle } from '../shared'

export default function HomePage() {
  const { logout, login, authenticated, getValueFromIdToken } = useTideCloak()
  const username = authenticated ? (getValueFromIdToken('preferred_username') || 'custody operator') : 'guest'
  const [rule, setRule] = useState<any>(null)
  const [approvals, setApprovals] = useState<any[]>([])
  const [release, setRelease] = useState<any>(null)
  const onLogout = useCallback(() => logout(), [logout])

  useEffect(() => {
    setRule(readJson<any>('rule', null))
    setApprovals(readJson<any[]>('approvals', []))
    setRelease(readJson<any>('release', null))
  }, [])

  if (!authenticated) {
    return <Shell eyebrow="secure command" title="Sign in to open the custody console" subtitle="FinalQuorum requires a Tide-authenticated operator before any disposition rule, approval, or release check can be created." action={<button onClick={() => login()} style={primaryButtonStyle}>Continue with Tide</button>}><div /></Shell>
  }

  return (
    <Shell eyebrow="custody command" title={`Good afternoon, ${username}.`} subtitle="Build a disposition rule, collect parties, and test whether a cremation, anatomy-lab transfer, or transport is cryptographically cleared." action={<button onClick={onLogout} style={secondaryButtonStyle}>Log out</button>}>
      <section style={{ ...cardStyle, display: 'grid', gap: 18 }}>
        <div style={gridStyle}>
          <Status title="Active disposition rule" value={rule ? rule.decedentName : 'Not created yet'} tone={rule ? 'good' : 'neutral'} detail={rule ? `${rule.disposition} • ${rule.facility}` : 'Create the rule that replaces paperwork custody.'} />
          <Status title="Approvals collected" value={`${approvals.length} parties`} tone={approvals.length >= 3 ? 'good' : 'neutral'} detail="Family, registrar, and facility approvals become conditions, not emails." />
          <Status title="Latest release gate" value={release?.permitted ? 'Permitted' : release ? 'Denied' : 'Not checked'} tone={release?.permitted ? 'good' : release ? 'bad' : 'neutral'} detail={release ? release.summary : 'Submit an exact action to see the gate decide.'} />
        </div>
        <div style={gridStyle}>
          <Feature href="/01-rule" step="01" title="Create disposition rule" copy="Seal donor instructions and condition set under Tide self-encryption." />
          <Feature href="/02-approvals" step="02" title="Collect quorum" copy="Record exactly who approved the exact disposition boundary." />
          <Feature href="/03-release" step="03" title="Run release gate" copy="Block or clear cremation, transport, or lab transfer in one screen." />
          <Feature href="/04-audit" step="04" title="Show the audit trail" copy="Explain why no living operator had a master override." />
        </div>
      </section>
      <section style={{ ...cardStyle, marginTop: 16, display: 'grid', gridTemplateColumns: '1.2fr .8fr', gap: 18 }}>
        <div>
          <Chip>Why Tide is the spine</Chip>
          <h2 style={{ fontSize: 24, margin: '12px 0 8px' }}>Authority is split, scoped, and expiring.</h2>
          <p style={hintStyle}>The demo uses Tide login for a real operator, server-side token verification for release checks, and Tide `doEncrypt` / `doDecrypt` so private instructions are stored as ciphertext rather than readable back-office records.</p>
        </div>
        <div style={panelStyle}>
          <strong>Product promise</strong>
          <p style={hintStyle}>If the action, facility, approval quorum, permit, or time window changes, the release gate flips to denied. There is no “admin override” button.</p>
        </div>
      </section>
    </Shell>
  )
}

function Status({ title, value, detail, tone }: { title: string; value: string; detail: string; tone: 'good' | 'bad' | 'neutral' }) {
  const color = tone === 'good' ? colors.success : tone === 'bad' ? colors.danger : colors.brand
  return <div style={panelStyle}><p style={{ ...hintStyle, fontSize: 13, marginBottom: 6 }}>{title}</p><strong style={{ color, fontSize: 22 }}>{value}</strong><p style={{ ...hintStyle, marginTop: 8 }}>{detail}</p></div>
}

function Feature({ href, step, title, copy }: { href: string; step: string; title: string; copy: string }) {
  return <Link href={href} style={{ ...panelStyle, textDecoration: 'none', color: colors.black, display: 'block' }}><Chip>{step}</Chip><h3 style={{ margin: '12px 0 6px', fontSize: 20 }}>{title}</h3><p style={hintStyle}>{copy}</p><span style={{ color: colors.accent, fontWeight: 900, marginTop: 12, display: 'inline-block' }}>Open page →</span></Link>
}
