import { View } from 'react-native'
import { splitClock } from '../lib/shared'
import { Input, T } from './ui'

interface Props {
  value: number | null
  onChange: (seconds: number | null) => void
  label: string
  invalid?: boolean
}

const digits = (text: string) => text.replace(/\D/g, '').slice(0, 3)

/** Hours, minutes and seconds in separate boxes. */
export default function DurationInput({ value, onChange, label, invalid }: Props) {
  const parts = value == null ? null : splitClock(value)

  function update(key: 'h' | 'm' | 's', text: string) {
    const next = { h: parts?.h ?? 0, m: parts?.m ?? 0, s: parts?.s ?? 0 }
    next[key] = Math.min(key === 'h' ? 99 : 59, Number(digits(text) || 0))
    const total = next.h * 3600 + next.m * 60 + next.s
    onChange(total > 0 ? total : null)
  }

  const box = (key: 'h' | 'm' | 's', unit: string, name: string) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <Input
        big
        keyboardType="number-pad"
        accessibilityLabel={`${label}, ${name}`}
        placeholder="0"
        selectTextOnFocus
        invalid={invalid}
        value={parts ? String(parts[key]) : ''}
        onChangeText={(t) => update(key, t)}
        style={{ width: 58, textAlign: 'center', paddingHorizontal: 4 }}
      />
      <T v="label">{unit}</T>
    </View>
  )

  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      {box('h', 'h', 'hours')}
      {box('m', 'min', 'minutes')}
      {box('s', 's', 'seconds')}
    </View>
  )
}
