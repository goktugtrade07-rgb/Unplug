const { withAndroidManifest } = require('expo/config-plugins');

const PERMISSION = 'android.permission.PACKAGE_USAGE_STATS';

function withUnplugUsageStats(config) {
  return withAndroidManifest(config, (modConfig) => {
    const manifest = modConfig.modResults.manifest;
    if (!manifest.usesPermission) manifest.usesPermission = [];
    const alreadyPresent = manifest.usesPermission.some(
      (entry) => entry && entry.$ && entry.$['android:name'] === PERMISSION,
    );
    if (!alreadyPresent) {
      manifest.usesPermission.push({ $: { 'android:name': PERMISSION } });
    }
    return modConfig;
  });
}

module.exports = withUnplugUsageStats;
