// Signs release builds with the FitTrack key when the build provides it through
// environment variables (see .github/workflows/android.yml). Without them the build
// falls back to the debug key, which is fine for trying the app out.
const { withAppBuildGradle } = require('expo/config-plugins')

const signingConfig = `
        release {
            if (System.getenv("FITTRACK_KEYSTORE")) {
                storeFile file(System.getenv("FITTRACK_KEYSTORE"))
                storePassword System.getenv("FITTRACK_KEYSTORE_PASSWORD")
                keyAlias "fittrack"
                keyPassword System.getenv("FITTRACK_KEYSTORE_PASSWORD")
            }
        }`

module.exports = function withReleaseSigning(config) {
  return withAppBuildGradle(config, (mod) => {
    if (mod.modResults.language !== 'groovy') {
      throw new Error('withReleaseSigning expects app/build.gradle in Groovy')
    }
    let gradle = mod.modResults.contents
    if (!gradle.includes('FITTRACK_KEYSTORE')) {
      gradle = gradle.replace(/signingConfigs\s*\{/, (match) => match + signingConfig)
      // The release build type points at the debug key in the template; switch it when the key is there
      gradle = gradle.replace(
        /(buildTypes\s*\{[\s\S]*?release\s*\{[\s\S]*?)signingConfig\s+signingConfigs\.debug/,
        '$1signingConfig System.getenv("FITTRACK_KEYSTORE") ? signingConfigs.release : signingConfigs.debug',
      )
    }
    mod.modResults.contents = gradle
    return mod
  })
}
