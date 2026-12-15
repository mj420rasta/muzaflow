// Store-app detection. The Android/iOS build loads the app inside a WebView and
// exposes `window.base44App`; a launch link also carries `base44_native=1`, which
// in-app navigation drops — so read the URL flag once, at load time.
const launchedFromStoreApp =
  typeof window !== "undefined" && /[?&]base44_native=1/.test(`${window.location.search}${window.location.hash}`);

export const isNativeApp = () => {
  if (typeof window === "undefined") return false;
  return !!window.base44App || launchedFromStoreApp;
};