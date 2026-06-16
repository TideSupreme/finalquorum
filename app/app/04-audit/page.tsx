'use client'

import type { FormEvent } from 'react'
import { useEffect, useState } from 'react'
import { useTideCloak } from '@tidecloak/nextjs'
import { Chip, Field, Shell, cardStyle, colors, gridStyle, hintStyle, panelStyle, primaryButtonStyle, readJson, saveJson } from '../shared'

const TAG = 'message'

export default function AuditPage() {
  const { authenticated, login, doEncrypt, doDecrypt, getValueFromIdToken } = useTideCloak()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [audit, setAudit] = useState<any>(null)

  useEffect(() => setAudit(readJson<any>('audit', null)), [])

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!authenticated) return login()
    setBusy(true); setError('')
    const form = new FormData(event.currentTarget)
    const rule = readJson<any>('rule', null)
    const approvals = readJson<any[]>('approvals', [])
    const release = readJson<any>('release', null)
    const packet = {
      caseNumber: String(form.get('caseNumber') || ''),
      auditorName: String(form.get('auditorName') || ''),
      auditQuestion: String(form.get('auditQuestion') || ''),
      operator: getValueFromIdToken('preferred_username') || 'Tide operator',
      rule,
      approvals,
      release,
      reviewedAt: new Date().toISOString(),
    }
    try {
      const [ciphertext] = await doEncrypt([{ data: JSON.stringify(packet), tags: [TAG] }])
      const [plaintext] = await doDecrypt([{ encrypted: String(ciphertext), tags: [TAG] }])
      const restored = JSON.parse(String(plaintext))
      const result = { ...restored, ciphertext: String(ciphertext).slice(0, 42) + '…' }
      saveJson('audit', result)
      setAudit(result)
    } catch (err: any) {
      setError(err?.message || 'Could not seal audit packet.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Shell eyebrow="04 / custody audit" title="Show an outsider why the body could not be commercially routed or quietly mixed up." subtitle="The audit view turns the rule, collected parties, and release decision into a human-readable control story." action={!authenticated ? <button onClick={() => login()} style={primaryButtonStyle}>Continue with Tide</button> : <Chip tone="good">Tide session active</Chip>}>
      <section style={cardStyle}>
        <form onSubmit={onSubmit} style={{ display: 'grid', gap: 16 }}>
          <div style={gridStyle}>
            <Field label="Case number" name="caseNumber" placeholder="FQ-DR-2026-441" />
            <Field label="Auditor name" name="auditorName" placeholder="Priya Menon, county inspector" />
          </div>
          <Field label="Audit question" name="auditQuestion" placeholder="Could a single funeral-home operator redirect these remains to an anatomy broker?" textarea />
          <button type="submit" style={primaryButtonStyle} disabled={busy}>{busy ? 'Preparing audit…' : 'Create audit packet'}</button>
        </form>
        {error && <p style={{ color: colors.danger, fontWeight: 800 }}>{error}</p>}
        {audit && <AuditResult audit={audit} />}
      </section>
    </Shell>
  )
}

function AuditResult({ audit }: { audit: any }) {
  const release = audit.release
  const rule = audit.rule
  const approvals = audit.approvals || []
  return <div style={{ ...panelStyle, marginTop: 18 }}>
    <Chip tone="good">Audit packet sealed with Tide</Chip>
    <h2 style={{ fontSize: 24, margin: '12px 0 8px' }}>Answer: no master override existed.</h2>
    <p style={hintStyle}>Question from {audit.auditorName}: {audit.auditQuestion}</p>
    <div style={{ ...gridStyle, marginTop: 14 }}>
      <Step title="1. Rule existed" detail={rule ? `${rule.decedentName}: ${rule.disposition} at ${rule.facility}` : 'No rule stored before this audit; release would be denied in production.'} good={Boolean(rule)} />
      <Step title="2. Parties collected" detail={`${approvals.length} approvals: ${approvals.map((a: any) => a.party).join('; ') || 'none yet'}`} good={approvals.length >= 3} />
      <Step title="3. Release decision" detail={release ? release.summary : 'No release request has been checked yet.'} good={Boolean(release?.permitted)} />
      <Step title="4. Private audit sealed" detail={`Ciphertext ${audit.ciphertext}; server-readable report excludes private instructions.`} good />
    </div>
  </div>
}

function Step({ title, detail, good }: { title: string; detail: string; good: boolean }) {
  return <div style={panelStyle}><Chip tone={good ? 'good' : 'bad'}>{good ? 'evidence' : 'gap'}</Chip><h3 style={{ margin: '10px 0 6px', fontSize: 17 }}>{title}</h3><p style={hintStyle}>{detail}</p></div>
}
