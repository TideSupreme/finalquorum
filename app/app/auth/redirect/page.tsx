'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useTideCloak } from '@tidecloak/nextjs'
import { Chip, Shell, panelStyle } from '../../shared'

export default function RedirectPage() {
  const { authenticated, isInitializing, logout } = useTideCloak()
  const router = useRouter()

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.get('auth') === 'failed') {
      sessionStorage.setItem('tokenExpired', 'true')
      logout()
    }
  }, [logout])

  useEffect(() => {
    if (!isInitializing) router.push(authenticated ? '/home' : '/')
  }, [authenticated, isInitializing, router])

  return (
    <Shell eyebrow="auth handoff" title="Handing custody authority back to FinalQuorum." subtitle="Tide is finishing the redirect. If the session failed, authority is not granted and you return to the product cover.">
      <div style={panelStyle}><Chip>Checking Tide session…</Chip></div>
    </Shell>
  )
}
