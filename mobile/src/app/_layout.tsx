import { Barlow_400Regular, Barlow_500Medium, Barlow_600SemiBold, Barlow_700Bold } from '@expo-google-fonts/barlow'
import { BarlowCondensed_600SemiBold, BarlowCondensed_700Bold } from '@expo-google-fonts/barlow-condensed'
import { router, Stack, useSegments } from 'expo-router'
import { useFonts } from 'expo-font'
import * as SplashScreen from 'expo-splash-screen'
import { StatusBar } from 'expo-status-bar'
import * as SystemUI from 'expo-system-ui'
import { useEffect } from 'react'
import { AuthProvider, useAuth } from '../lib/auth'
import { FeedHubProvider } from '../lib/hub'
import { ThemeProvider, useTheme } from '../lib/theme'

void SplashScreen.preventAutoHideAsync()

/** Sends logged-out members to the login screen and logged-in members away from it. */
function Gate() {
  const { ready, user, token } = useAuth()
  const segments = useSegments()
  const c = useTheme()
  const [fontsLoaded] = useFonts({
    Barlow_400Regular,
    Barlow_500Medium,
    Barlow_600SemiBold,
    Barlow_700Bold,
    BarlowCondensed_600SemiBold,
    BarlowCondensed_700Bold,
  })

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(c.paper)
  }, [c.paper])

  useEffect(() => {
    if (!ready) return
    const onAuthScreen = segments[0] === 'login' || segments[0] === 'register'
    if (!user && !onAuthScreen) router.replace('/login')
    else if (user && onAuthScreen) router.replace('/')
  }, [ready, user, segments])

  useEffect(() => {
    if (ready && fontsLoaded) void SplashScreen.hideAsync()
  }, [ready, fontsLoaded])

  if (!ready || !fontsLoaded) return null

  return (
    <FeedHubProvider token={token}>
      <StatusBar style={c.isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.paper } }} />
    </FeedHubProvider>
  )
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Gate />
      </AuthProvider>
    </ThemeProvider>
  )
}
