// The app reuses plain TypeScript from the web client (types, calorie math, the exercise
// library, formatting), so Metro also watches ../web/src.
const path = require('path')
const { getDefaultConfig } = require('expo/metro-config')

const config = getDefaultConfig(__dirname)
config.watchFolders = [path.resolve(__dirname, '../web/src')]

module.exports = config
