import Ionicons from '@expo/vector-icons/Ionicons'
import { Tabs } from 'expo-router/js-tabs'
import Avatar from '../../components/Avatar'
import { useAuth } from '../../lib/auth'
import { fonts, useTheme } from '../../lib/theme'

export default function TabsLayout() {
  const c = useTheme()
  const { user } = useAuth()
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.blue,
        tabBarInactiveTintColor: c.inkSoft,
        tabBarStyle: { backgroundColor: c.surface, borderTopColor: c.line },
        tabBarLabelStyle: { fontFamily: fonts.semibold, fontSize: 12 },
        sceneStyle: { backgroundColor: c.paper },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Feed', tabBarIcon: ({ color, size }) => <Ionicons name="reorder-three-outline" color={color as string} size={size} /> }} />
      <Tabs.Screen name="log" options={{ title: 'Log', tabBarIcon: ({ color, size }) => <Ionicons name="add-circle-outline" color={color as string} size={size} /> }} />
      <Tabs.Screen name="progress" options={{ title: 'Progress', tabBarIcon: ({ color, size }) => <Ionicons name="bar-chart-outline" color={color as string} size={size} /> }} />
      <Tabs.Screen name="friends" options={{ title: 'Friends', tabBarIcon: ({ color, size }) => <Ionicons name="people-outline" color={color as string} size={size} /> }} />
      <Tabs.Screen name="me" options={{ title: 'Me', tabBarIcon: ({ size }) => <Avatar name={user?.displayName ?? '?'} url={user?.avatarUrl} size={size + 2} /> }} />
    </Tabs>
  )
}
