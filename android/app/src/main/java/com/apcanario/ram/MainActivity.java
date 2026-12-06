package com.apcanario.ram;

import com.getcapacitor.BridgeActivity;

/**
 * The ram APK, a Capacitor shell around www/ (docs/SPEC.md section 2). Portrait only (AndroidManifest.xml).
 * S2: the plugins @capacitor-community/speech-recognition and @capacitor/app are registered by `cap sync`
 * (capacitor.plugins.json); the "Capture" shortcut's intent reaches www/ through @capacitor/app, and singleTask
 * hands a warm one to onNewIntent, which Capacitor passes on as appUrlOpen.
 */
public class MainActivity extends BridgeActivity {}
