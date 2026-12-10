'use client'

import { useState } from 'react'
import { useToast } from './toast'

interface Props {
  title: string
  text: string
  url: string
}

export function ShareProof({ title, text, url }: Props) {
  const toast = useToast()
  const [copied, setCopied] = useState(false)

  function absoluteUrl(): string {
    return typeof window === 'undefined' ? url : new URL(url, window.location.origin).href
  }

  async function share(): Promise<void> {
    if (typeof navigator !== 'undefined' && 'share' in navigator) {
      try {
        await navigator.share({ title, text, url: absoluteUrl() })
      } catch {
        // User cancelled the share sheet.
      }
      return
    }
    await copyLink()
  }

  async function copyLink(): Promise<void> {
    try {
      await navigator.clipboard.writeText(absoluteUrl())
      setCopied(true)
      toast('Tautan bukti disalin.')
    } catch {
      toast('Gagal menyalin tautan. Salin dari bilah alamat browser.')
    }
  }

  return (
    <div className="share-row">
      <button type="button" className="btn btn-ghost" onClick={() => void share()}>
        Bagikan bukti
      </button>
      <button type="button" className="btn btn-ghost" onClick={() => void copyLink()}>
        {copied ? 'Tautan tersalin' : 'Salin tautan bukti'}
      </button>
    </div>
  )
}
