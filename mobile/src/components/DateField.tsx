import DateTimePicker from '@react-native-community/datetimepicker'
import { useState } from 'react'
import { Pressable } from 'react-native'
import { formatDate, parseDate, toDateString, today } from '../lib/shared'
import { fonts, useTheme } from '../lib/theme'
import { Icon, T } from './ui'

interface Props {
  value: string
  onChange: (date: string) => void
  /** Earliest and latest allowed day; by default any day up to today. */
  min?: string
  max?: string | null
  label: string
  placeholder?: string
  /** Shown as a big title instead of a field, e.g. the day on the Food page. */
  plain?: boolean
}

/** A calendar day, picked with Android's date dialog. */
export default function DateField({ value, onChange, min, max = today(), label, placeholder = 'Pick a day', plain }: Props) {
  const c = useTheme()
  const [open, setOpen] = useState(false)
  const shown = value ? (value === today() ? 'Today' : formatDate(value)) : placeholder
  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${shown}`}
        style={
          plain
            ? { flexDirection: 'row', alignItems: 'center', gap: 6 }
            : {
                minHeight: 48,
                borderRadius: 10,
                borderWidth: 1,
                borderColor: c.lineStrong,
                backgroundColor: c.surface,
                paddingHorizontal: 12,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
              }
        }
      >
        <T style={plain ? { fontFamily: fonts.displayBold, fontSize: 26 } : undefined} color={value ? c.ink : c.inkSoft}>
          {shown}
        </T>
        <Icon name="calendar-outline" size={plain ? 18 : 20} color={c.inkSoft} />
      </Pressable>
      {open && (
        <DateTimePicker
          value={value ? parseDate(value) : new Date()}
          mode="date"
          minimumDate={min ? parseDate(min) : undefined}
          maximumDate={max ? parseDate(max) : undefined}
          onChange={(event, date) => {
            setOpen(false)
            if (event.type === 'set' && date) onChange(toDateString(date))
          }}
        />
      )}
    </>
  )
}
