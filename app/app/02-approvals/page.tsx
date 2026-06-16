'use client'

import type { FormEvent } from 'react'
import { useEffect, useState } from 'react'
import { useTideCloak } from '@tidecloak/nextjs'
import { Chip, Field, Shell, cardStyle, colors, gridStyle, hintStyle, panelStyle, primaryButtonStyle, readJson, saveJson } from '../shared'

const TAG = 'message'

export default function ApprovalsPage() {
  const { authenticated, login, doEncrypt, doDecrypt, getValueFromIdToken } = useTideCloak()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [approvals, setApprovals] = useState<any[]>([])

  useEffect(() => setApprovals(readJson<any[]>('approvals', [])), [])

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!authenticated) return login()
    setBusy(true); setError('')
    const form = new FormData(event.currentTarget)
    const names = String(form.get('partyApprovals') || '').split(/[;\n]/).map(v => v.trim()).filter(Boolean)
    const payload = names.map((entry, index) => ({
      approvalId: `APR-${Date.now()}-${index + 1}`,
      remainsId: String(form.get('remainsId') || ''),
      party: entry,
      scope: String(form.get('approvalScope') || ''),
      attestation: String(form.get('attestationNote') || ''),
      capturedBy: getValueFromIdToken('preferred_username') || 'Tide operator',
      capturedAt: new Date().toISOString(),
    }))
    try {
      const [ciphertext] = await doEncrypt([{ data: JSON.stringify(payload), tags: [TAG] }])
      const [plaintext] = await doDecrypt([{ encrypted: String(ciphertext), tags: [TAG] }])
      const restored = JSON.parse(String(plaintext))
      const next = [...approvals, ...restored]
      saveJson('approvals', next)
      saveJson('approvalsCipher', { ciphertext: String(ciphertext), tags: [TAG] })
      setApprovals(next)
    } catch (err: any) {
      setError(err?.message || 'Tide could not seal these approvals.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Shell eyebrow="02 / approval quorum" title="Collect parties without giving any one party control." subtitle="The approval set is evidence for the gate, not a login role that can cremate or transfer remains by itself." action={!authenticated ? <button onClick={() => login()} style={primaryButtonStyle}>Continue with Tide</button> : <Chip tone="good">Tide session active</Chip>}>
      <section style={cardStyle}>
        <form onSubmit={onSubmit} style={{ display: 'grid', gap: 16 }}>
          <div style={gridStyle}>
            <Field label="Remains ID" name="remainsId" placeholder="DR-2026-441" />
            <Field label="Approval scope" name="approvalScope" placeholder="Cremation at North Star Memorial only" />
          </div>
          <Field label="Required parties approving" name="partyApprovals" placeholder="Maya Reed, next-of-kin; Jonas Reed, next-of-kin; Luis Ortega, county registrar" textarea />
          <Field label="Attestation note" name="attestationNote" placeholder="All parties reviewed the rule, permit, exact facility, and expiry window." textarea />
          <button type="submit" style={primaryButtonStyle} disabled={busy}>{busy ? 'Sealing quorum…' : 'Add approvals'}</button>
        </form>
        {error && <p style={{ color: colors.danger, fontWeight: 800 }}>{error}</p>}
        <div style={{ ...panelStyle, marginTop: 18 }}>
          <Chip tone={approvals.length >= 3 ? 'good' : 'neutral'}>{approvals.length >= 3 ? 'Quorum collected' : 'Waiting for quorum'}</Chip>
          <h2 style={{ fontSize: 24, margin: '12px 0 8px' }}>{approvals.length} approval records</h2>
          {approvals.length === 0 ? <p style={hintStyle}>No approvals yet. Add family, facility, and county parties to make the release gate meaningful.</p> : <div style={gridStyle}>{approvals.map((approval) => <div key={approval.approvalId} style={panelStyle}><strong>{approval.party}</strong><p style={hintStyle}>{approval.scope}</p><Chip>{approval.remainsId}</Chip></div>)}</div>}
        </div>
      </section>
    </Shell>
  )
}
