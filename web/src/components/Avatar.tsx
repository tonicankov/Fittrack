import { useState } from 'react'
import { initials } from '../lib/format'

interface Props {
  name: string
  url: string | null | undefined
  size?: number
}

/** A profile picture, or the member's initials when there is none (or it fails to load). */
export default function Avatar({ name, url, size = 40 }: Props) {
  const [failed, setFailed] = useState<string | null>(null)
  const showImage = url && failed !== url
  return (
    <span className="avatar" aria-hidden="true" style={{ width: size, height: size, fontSize: size * 0.4 }}>
      {showImage ? <img src={url} alt="" onError={() => setFailed(url)} /> : initials(name)}
    </span>
  )
}
