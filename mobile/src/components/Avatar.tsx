import { useState } from 'react'
import { Image, Text, View } from 'react-native'
import { absolute } from '../lib/config'
import { initials } from '../lib/shared'
import { fonts, useTheme } from '../lib/theme'

/** A profile picture, or the member's initials when there is none (or it fails to load). */
export default function Avatar({ name, url, size = 40, ring }: { name: string; url: string | null | undefined; size?: number; ring?: boolean }) {
  const c = useTheme()
  const src = absolute(url)
  const [failed, setFailed] = useState<string | null>(null)
  const show = src && failed !== src
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: c.primary,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        borderWidth: ring ? 3 : 0,
        borderColor: c.primary,
      }}
    >
      {show ? (
        <Image source={{ uri: src }} style={{ width: '100%', height: '100%' }} onError={() => setFailed(src)} />
      ) : (
        <Text style={{ color: c.onPrimary, fontFamily: fonts.displayBold, fontSize: size * 0.42 }}>{initials(name)}</Text>
      )}
    </View>
  )
}
