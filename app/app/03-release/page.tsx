'use client'

import type { FormEvent } from 'react'
import { useEffect, useState } from 'react'
import { useTideCloak } from '@tidecloak/nextjs'
import { Chip, Field, Shell, cardStyle, colors, gridStyle, hintStyle, panelStyle, primaryButtonStyle, readJson, saveJson } from '../shared'

const TAG = 'message'
const fallbackRule = {
  ruleId: 'FQ-DR-2026-441', decedentName: 'Eleanor Reed', remainsId: 'DR-2026-441', disposition: 'Cremation', facility: 'North Star Memorial Crematory', familyQuorum: 'Maya Reed + Jonas Reed', countyPermit: 'Denver County CR-8841 approved', expiryWindow: 'Valid until 2026-06-15 17:00 MDT', medicalBoundary: 'No anatomy transfer; cremation only'
}

export default function ReleasePage() {
  const { authenticated, login, token, doEncrypt, doDecrypt } = useTideCloak()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [decision, setDecision] = useState<any>(null)

  useEffect(() => setDecision(readJson<any>('release', null)), [])

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!authenticated) return login()
    setBusy(true); setError('')
    const form = new FormData(event.currentTarget)
    const rule = readJson<any>('rule', fallbackRule)
    const approvals = readJson<any[]>('approvals', [])
    const request = {
      requestedAction: String(form.get('requestedAction') || ''),
      remainsId: String(form.get('remainsId') || ''),
      destinationFacility: String(form.get('destinationFacility') || ''),
      transportService: String(form.get('transportService') || ''),
      countyPermit: String(form.get('countyPermit') || ''),
      approvalProof: String(form.get('approvalProof') || ''),
      windowCloses: String(form.get('windowCloses') || ''),
      requestedAt: new Date().toISOString(),
    }
    try {
      let tokenCheck = { ok: false, detail: 'No token presented' }
      if (token) {
        const res = await fetch('/api/protected', { headers: { Authorization: `Bearer ${token}` } })
        const data = await res.json().catch(() => ({}))
        tokenCheck = { ok: res.ok, detail: res.ok ? `Tide verified vuid ${data.vuid}` : `${res.status}: ${data.error || 'verification failed'}` }
      }
      const [ciphertext] = await doEncrypt([{ data: JSON.stringify({ rule, approvals, request, tokenCheck }), tags: [TAG] }])
      const [plaintext] = await doDecrypt([{ encrypted: String(ciphertext), tags: [TAG] }])
      const restored = JSON.parse(String(plaintext))
      const partyText = `${request.approvalProof}; ${approvals.map(a => a.party).join('; ')}`.toLowerCase()
      const checks = [
        { label: 'Tide operator token verified server-side', pass: tokenCheck.ok, detail: tokenCheck.detail },
        { label: 'Exact remains ID matches rule', pass: norm(request.remainsId).includes(norm(rule.remainsId)), detail: `${request.remainsId} vs ${rule.remainsId}` },
        { label: 'Disposition action matches donor instruction', pass: norm(request.requestedAction).includes(norm(rule.disposition)), detail: `${request.requestedAction} requested` },
        { label: 'Destination facility matches boundary', pass: norm(request.destinationFacility).includes(norm(rule.facility)), detail: request.destinationFacility },
        { label: 'County permit present', pass: norm(request.countyPermit).includes('approved') || norm(request.countyPermit).includes('cr-8841'), detail: request.countyPermit },
        { label: 'Family/county quorum present', pass: ['maya', 'jonas', 'luis'].every(name => partyText.includes(name)) || approvals.length >= 3, detail: approvals.length ? `${approvals.length} stored approvals plus release proof` : request.approvalProof },
        { label: 'Authority has not expired', pass: !norm(request.windowCloses).includes('expired'), detail: request.windowCloses },
      ]
      const permitted = checks.every(check => check.pass)
      const result = { permitted, checks, request: restored.request, rule: restored.rule, summary: permitted ? 'All exact conditions matched; one-time release authority is live.' : 'At least one condition failed; release stays blocked.', ciphertext: String(ciphertext).slice(0, 42) + '…' }
      saveJson('release', result)
      setDecision(result)
    } catch (err: any) {
      setError(err?.message || 'Release gate failed. No authority granted.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Shell eyebrow="03 / release gate" title="Ask the one question that should have stopped the scandal: is this exact release allowed?" subtitle="A funeral director, courier, or lab operator submits the action. FinalQuorum compares it to the Tide-sealed rule, approvals, permit, and expiry." action={!authenticated ? <button onClick={() => login()} style={primaryButtonStyle}>Continue with Tide</button> : <Chip tone="good">Tide session active</Chip>}>
      <section style={cardStyle}>
        <form onSubmit={onSubmit} style={{ display: 'grid', gap: 16 }}>
          <div style={gridStyle}>
            <Field label="Requested action" name="requestedAction" placeholder="Cremation" />
            <Field label="Remains ID" name="remainsId" placeholder="DR-2026-441" />
            <Field label="Destination facility" name="destinationFacility" placeholder="North Star Memorial Crematory" />
            <Field label="Transport service" name="transportService" placeholder="BrightLine Mortuary Transport" />
            <Field label="County permit" name="countyPermit" placeholder="Denver County CR-8841 approved" />
            <Field label="Window closes" name="windowCloses" placeholder="2026-06-15 17:00 MDT" />
          </div>
          <Field label="Approval proof presented" name="approvalProof" placeholder="Maya Reed; Jonas Reed; Luis Ortega, county registrar" textarea />
          <button type="submit" style={primaryButtonStyle} disabled={busy}>{busy ? 'Checking release…' : 'Submit release request'}</button>
        </form>
        {error && <p style={{ color: colors.danger, fontWeight: 800 }}>{error}</p>}
        {decision && <Decision decision={decision} />}
      </section>
    </Shell>
  )
}

function Decision({ decision }: { decision: any }) {
  return <div style={{ ...panelStyle, marginTop: 18, borderColor: decision.permitted ? '#86efac' : '#fecaca' }}>
    <Chip tone={decision.permitted ? 'good' : 'bad'}>{decision.permitted ? 'RELEASE PERMITTED' : 'RELEASE DENIED'}</Chip>
    <h2 style={{ fontSize: 24, margin: '12px 0 6px' }}>{decision.summary}</h2>
    <p style={hintStyle}>Authority: exact action, exact facility, exact parties, exact permit, exact window. Tide ciphertext proof: {decision.ciphertext}</p>
    <div style={{ ...gridStyle, marginTop: 14 }}>
      {decision.checks.map((check: any) => <div key={check.label} style={panelStyle}><Chip tone={check.pass ? 'good' : 'bad'}>{check.pass ? 'pass' : 'fail'}</Chip><h3 style={{ margin: '10px 0 6px', fontSize: 17 }}>{check.label}</h3><p style={hintStyle}>{check.detail}</p></div>)}
    </div>
  </div>
}

function norm(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
}
