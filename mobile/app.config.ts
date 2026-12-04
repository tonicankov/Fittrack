import type { ExpoConfig } from 'expo/config'

// The build number goes up with every CI build, so a new APK installs over the old one
const versionCode = Number(process.env.FITTRACK_VERSION_CODE ?? 1)

const config: ExpoConfig = {
  name: 'FitTrack',
  slug: 'fittrack',
  scheme: 'fittrack',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'automatic',
  backgroundColor: '#11151b',
  android: {
    package: 'org.fittrack.app',
    versionCode,
    adaptiveIcon: {
      backgroundColor: '#11151b',
      foregroundImage: './assets/android-icon-foreground.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
    softwareKeyboardLayoutMode: 'resize',
    predictiveBackGestureEnabled: false,
  },
  plugins: [
    'expo-router',
    'expo-secure-store',
    '@react-native-community/datetimepicker',
    'expo-font',
    [
      'expo-splash-screen',
      {
        image: './assets/splash-icon.png',
        imageWidth: 160,
        backgroundColor: '#eef1f4',
        dark: { backgroundColor: '#11151b' },
      },
    ],
    './plugins/withReleaseSigning.js',
    './plugins/withTestCleartext.js',
  ],
  experiments: {
    typedRoutes: false,
  },
}

export default config
