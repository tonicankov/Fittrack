import type { ReactNode } from 'react'
import { Modal, ScrollView, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useTheme } from '../lib/theme'
import { IconButton, Row, T } from './ui'

interface Props {
  title: string
  visible: boolean
  onClose: () => void
  children: ReactNode
  /** Stays above the content while it scrolls, e.g. a search field. */
  toolbar?: ReactNode
  /** Stays below the content, e.g. a main action. */
  footer?: ReactNode
  /** Leave scrolling to the content, e.g. a long list. */
  noScroll?: boolean
}

/** A full-screen panel that slides up. The back button closes it. */
export default function Sheet({ title, visible, onClose, children, toolbar, footer, noScroll }: Props) {
  const c = useTheme()
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <SafeAreaView style={{ flex: 1, backgroundColor: c.surface }}>
        <Row style={{ paddingLeft: 16, paddingRight: 8, paddingVertical: 8, justifyContent: 'space-between' }}>
          <T v="h2" numberOfLines={1} style={{ flex: 1 }}>
            {title}
          </T>
          <IconButton name="close" label="Close" onPress={onClose} />
        </Row>
        {toolbar && <View style={{ paddingHorizontal: 16, paddingBottom: 12, gap: 8, borderBottomWidth: 1, borderBottomColor: c.line }}>{toolbar}</View>}
        {noScroll ? (
          <View style={{ flex: 1 }}>{children}</View>
        ) : (
          <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 32 }}>{children}</ScrollView>
        )}
        {footer && <View style={{ padding: 16, borderTopWidth: 1, borderTopColor: c.line }}>{footer}</View>}
      </SafeAreaView>
    </Modal>
  )
}
