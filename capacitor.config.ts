import type { CapacitorConfig } from "@capacitor/cli";

// S1: the APK bundles www/ as it is (no build step). Cream behind the WebView, as the look's ground (SPEC 11).
const config: CapacitorConfig = {
  appId: "com.apcanario.ram",
  appName: "ks ram",
  webDir: "www",
  android: { backgroundColor: "#F1E9DA" },
};

export default config;
