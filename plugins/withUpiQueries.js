const { withAndroidManifest } = require('@expo/config-plugins');

/**
 * Expo Config Plugin: Injects Android 11+ (API 30+) <queries> visibility
 * declarations for `upi://pay` intents and popular NPCI UPI packages so
 * `expo-intent-launcher` can resolve Google Pay, PhonePe, Paytm, and BHIM
 * without requesting QUERY_ALL_PACKAGES.
 */
function withUpiQueries(config) {
  return withAndroidManifest(config, (modConfig) => {
    const manifest = modConfig.modResults.manifest;

    if (!manifest.queries) {
      manifest.queries = [];
    }

    const upiIntentQuery = {
      intent: [
        {
          action: [{ $: { 'android:name': 'android.intent.action.VIEW' } }],
          data: [{ $: { 'android:scheme': 'upi', 'android:host': 'pay' } }],
        },
        {
          action: [{ $: { 'android:name': 'android.intent.action.VIEW' } }],
          data: [{ $: { 'android:scheme': 'upi' } }],
        },
      ],
      package: [
        { $: { 'android:name': 'com.google.android.apps.nbu.paisa.user' } },
        { $: { 'android:name': 'com.phonepe.app' } },
        { $: { 'android:name': 'net.one97.paytm' } },
        { $: { 'android:name': 'in.org.npci.upiapp' } },
        { $: { 'android:name': 'in.amazon.mShop.android.shopping' } },
        { $: { 'android:name': 'com.dreamplug.androidapp' } },
      ],
    };

    const alreadyAdded = manifest.queries.some(
      (q) =>
        Array.isArray(q.intent) &&
        q.intent.some(
          (i) =>
            Array.isArray(i.data) &&
            i.data.some((d) => d.$ && d.$['android:scheme'] === 'upi')
        )
    );

    if (!alreadyAdded) {
      manifest.queries.push(upiIntentQuery);
    }

    return modConfig;
  });
}

module.exports = withUpiQueries;
