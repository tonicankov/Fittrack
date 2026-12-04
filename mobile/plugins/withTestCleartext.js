// Only for the automated emulator test, which talks to a server on the build machine over
// plain HTTP. Real builds leave this off, so the app only ever talks HTTPS.
const { withAndroidManifest } = require('expo/config-plugins')

module.exports = function withTestCleartext(config) {
  if (process.env.FITTRACK_ALLOW_HTTP !== '1') return config
  return withAndroidManifest(config, (mod) => {
    mod.modResults.manifest.application[0].$['android:usesCleartextTraffic'] = 'true'
    return mod
  })
}
