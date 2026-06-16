'use client'

import type { FormEvent } from 'react'
import { useEffect, useState } from 'react'
import { useTideCloak } from '@tidecloak/nextjs'
import { Chip, Field, Shell, cardStyle, colors, gridStyle, hintStyle, panelStyle, primaryButtonStyle, readJson, saveJson } from '../shared'

const TAG = 'message'

export default function RulePage() {
  const { authenticated, login, doEncrypt, doDecrypt, getValueFromIdToken } = useTideCloak()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [rule, setRule] = useState<any>(null)

  useEffect(() => setRule(readJson<any>('rule', null)), [])

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!authenticated) return login()
    setBusy(true); setError('')
    const form = new FormData(event.currentTarget)
    const payload = {
      ruleId: `FQ-${String(form.get('remainsId') || 'CASE').replace(/\s+/g, '-').toUpperCase()}`,
      decedentName: String(form.get('decedentName') || ''),
      remainsId: String(form.get('remainsId') || ''),
      disposition: String(form.get('disposition') || ''),
      facility: String(form.get('facility') || ''),
      familyQuorum: String(form.get('familyQuorum') || ''),
      medicalBoundary: String(form.get('medicalBoundary') || ''),
      countyPermit: String(form.get('countyPermit') || ''),
      expiryWindow: String(form.get('expiryWindow') || ''),
      privateInstructions: String(form.get('privateInstructions') || ''),
      createdBy: getValueFromIdToken('preferred_username') || 'Tide operator',
      createdAt: new Date().toISOString(),
    }
    try {
      const [ciphertext] = await doEncrypt([{ data: JSON.stringify(payload), tags: [TAG] }])
      const [plaintext] = await doDecrypt([{ encrypted: String(ciphertext), tags: [TAG] }])
      const restored = JSON.parse(String(plaintext))
      saveJson('rule', restored)
      saveJson('ruleCipher', { ciphertext: String(ciphertext), tags: [TAG] })
      setRule(restored)
    } catch (err: any) {
      setError(err?.message || 'Tide could not seal this rule. Try again after logging in.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Shell eyebrow="01 / disposition rule" title="Turn the decedent’s instructions into executable custody conditions." subtitle="This replaces the folder-on-a-desk model: the exact action, facility, quorum, permit, and expiry become the release authority." action={!authenticated ? <button onClick={() => login()} style={primaryButtonStyle}>Continue with Tide</button> : <Chip tone="good">Tide session active</Chip>}>
      <section style={cardStyle}>
        <form onSubmit={onSubmit} style={{ display: 'grid', gap: 16 }}>
          <div style={gridStyle}>
            <Field label="Decedent name" name="decedentName" placeholder="Eleanor Reed" />
            <Field label="Remains ID" name="remainsId" placeholder="DR-2026-441" />
            <Field label="Authorized disposition" name="disposition" placeholder="Cremation" />
            <Field label="Exact facility" name="facility" placeholder="North Star Memorial Crematory" />
            <Field label="Required family quorum" name="familyQuorum" placeholder="Maya Reed + Jonas Reed" />
            <Field label="County permit requirement" name="countyPermit" placeholder="Denver County CR-8841 approved" />
          </div>
          <div style={gridStyle}>
            <Field label="Medical-school boundary" name="medicalBoundary" placeholder="No anatomy transfer; cremation only" />
            <Field label="Expiry window" name="expiryWindow" placeholder="Valid until 2026-06-15 17:00 MDT" />
          </div>
          <Field label="Private instructions sealed by Tide" name="privateInstructions" placeholder="Ashes released only to Maya Reed after permit copy is attached." textarea />
          <button type="submit" style={primaryButtonStyle} disabled={busy}>{busy ? 'Sealing with Tide…' : 'Create disposition rule'}</button>
        </form>
        {error && <p style={{ color: colors.danger, fontWeight: 800 }}>{error}</p>}
        {rule && <Result rule={rule} />}
      </section>
    </Shell>
  )
}

function Result({ rule }: { rule: any }) {
  return <div style={{ ...panelStyle, marginTop: 18 }}>
    <Chip tone="good">Rule sealed and decrypted back for this operator</Chip>
    <h2 style={{ fontSize: 24, margin: '12px 0 8px' }}>{rule.ruleId}: {rule.decedentName}</h2>
    <div style={gridStyle}>
      <Condition label="Action" value={rule.disposition} />
      <Condition label="Facility" value={rule.facility} />
      <Condition label="Approvals" value={rule.familyQuorum} />
      <Condition label="Permit" value={rule.countyPermit} />
      <Condition label="Expiry" value={rule.expiryWindow} />
      <Condition label="Boundary" value={rule.medicalBoundary} />
    </div>
    <p style={{ ...hintStyle, marginTop: 14 }}>Ciphertext saved locally for the demo. In production, the server can store the blob, but cannot read the decedent’s private instructions without the Tide-bound authority.</p>
  </div>
}

function Condition({ label, value }: { label: string; value: string }) {
  return <div style={panelStyle}><strong style={{ color: colors.brand }}>{label}</strong><p style={{ ...hintStyle, marginTop: 6 }}>{value}</p></div>
}
