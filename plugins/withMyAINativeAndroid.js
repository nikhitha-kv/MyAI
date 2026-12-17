const {
  withAndroidManifest,
  withAppBuildGradle,
  withDangerousMod,
  withGradleProperties,
  withMainApplication,
} = require('expo/config-plugins');
const fs = require('fs');
const path = require('path');

function copyDirRecursive(src, dest) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

module.exports = function withMyAINativeAndroid(config) {
  // 1. Copy Kotlin sources and Android widget XML resources
  config = withDangerousMod(config, [
    'android',
    async (modConfig) => {
      const projectRoot = modConfig.modRequest.projectRoot;
      const androidResDest = path.join(
        modConfig.modRequest.platformProjectRoot,
        'app/src/main/res'
      );
      const kotlinDest = path.join(
        modConfig.modRequest.platformProjectRoot,
        'app/src/main/java/com/myai/companion'
      );

      copyDirRecursive(path.join(projectRoot, 'plugins/android/res'), androidResDest);
      copyDirRecursive(path.join(projectRoot, 'plugins/android/kotlin'), kotlinDest);

      return modConfig;
    },
  ]);

  // 2. Register MyAINativePackage in MainApplication.kt
  config = withMainApplication(config, (modConfig) => {
    let contents = modConfig.modResults.contents;
    const importLine = 'import com.myai.companion.nativebridge.MyAINativePackage';
    if (!contents.includes(importLine)) {
      contents = contents.replace(
        'import com.facebook.react.PackageList',
        `import com.facebook.react.PackageList\n${importLine}`
      );
    }
    if (!contents.includes('MyAINativePackage()')) {
      contents = contents.replace(
        'PackageList(this).packages.apply {',
        'PackageList(this).packages.apply {\n              add(MyAINativePackage())'
      );
    }
    modConfig.modResults.contents = contents;
    return modConfig;
  });

  // 3. Register AppWidgetProvider, MyAIQuickActionActivity, and MyAIBootReceiver in AndroidManifest.xml
  config = withAndroidManifest(config, (modConfig) => {
    const app = modConfig.modResults.manifest.application[0];

    app.activity = app.activity || [];
    const quickActivityName = 'com.myai.companion.widget.MyAIQuickActionActivity';
    if (!app.activity.some((a) => a.$['android:name'] === quickActivityName)) {
      app.activity.push({
        $: {
          'android:name': quickActivityName,
          'android:exported': 'false',
          'android:excludeFromRecents': 'true',
          'android:theme': '@android:style/Theme.DeviceDefault.Light.Dialog.NoActionBar',
        },
      });
    }

    app.receiver = app.receiver || [];
    const widgetReceiverName = 'com.myai.companion.widget.MyAIWidgetProvider';
    if (!app.receiver.some((r) => r.$['android:name'] === widgetReceiverName)) {
      app.receiver.push({
        $: {
          'android:name': widgetReceiverName,
          'android:exported': 'true',
          'android:label': 'MyAI Quick Rhythm',
        },
        'intent-filter': [
          {
            action: [
              { $: { 'android:name': 'android.appwidget.action.APPWIDGET_UPDATE' } },
              { $: { 'android:name': 'com.myai.companion.ACTION_WIDGET_REFRESH' } },
              { $: { 'android:name': 'com.myai.companion.ACTION_WIDGET_WATER_250' } },
            ],
          },
        ],
        'meta-data': [
          {
            $: {
              'android:name': 'android.appwidget.provider',
              'android:resource': '@xml/myai_widget_info',
            },
          },
        ],
      });
    }

    const bootReceiverName = 'com.myai.companion.receivers.MyAIBootReceiver';
    if (!app.receiver.some((r) => r.$['android:name'] === bootReceiverName)) {
      app.receiver.push({
        $: {
          'android:name': bootReceiverName,
          'android:enabled': 'true',
          'android:exported': 'true',
        },
        'intent-filter': [
          {
            action: [
              { $: { 'android:name': 'android.intent.action.BOOT_COMPLETED' } },
              { $: { 'android:name': 'android.intent.action.MY_PACKAGE_REPLACED' } },
              { $: { 'android:name': 'android.intent.action.TIMEZONE_CHANGED' } },
              { $: { 'android:name': 'android.intent.action.TIME_CHANGED' } },
              { $: { 'android:name': 'android.intent.action.DATE_CHANGED' } },
            ],
          },
        ],
      });
    }

    return modConfig;
  });

  // 4. Configure release signing via environment variables / gradle properties
  config = withAppBuildGradle(config, (modConfig) => {
    let contents = modConfig.modResults.contents;
    const releaseSigningSnippet = `
        release {
            def customStoreFile = (findProperty('MYAI_UPLOAD_STORE_FILE') ?: System.getenv('MYAI_UPLOAD_STORE_FILE') ?: '').toString().trim()
            if (customStoreFile) {
                storeFile file(customStoreFile)
                storePassword (findProperty('MYAI_UPLOAD_STORE_PASSWORD') ?: System.getenv('MYAI_UPLOAD_STORE_PASSWORD') ?: '')
                keyAlias (findProperty('MYAI_UPLOAD_KEY_ALIAS') ?: System.getenv('MYAI_UPLOAD_KEY_ALIAS') ?: '')
                keyPassword (findProperty('MYAI_UPLOAD_KEY_PASSWORD') ?: System.getenv('MYAI_UPLOAD_KEY_PASSWORD') ?: '')
            } else {
                storeFile file('debug.keystore')
                storePassword 'android'
                keyAlias 'androiddebugkey'
                keyPassword 'android'
            }
        }`;

    if (!contents.includes('CMAKE_OBJECT_PATH_MAX')) {
      contents = contents.replace(
        'buildConfigField "String", "REACT_NATIVE_RELEASE_LEVEL", "\\"${findProperty(\'reactNativeReleaseLevel\') ?: \'stable\'}\\""',
        'buildConfigField "String", "REACT_NATIVE_RELEASE_LEVEL", "\\"${findProperty(\'reactNativeReleaseLevel\') ?: \'stable\'}\\""\n        externalNativeBuild {\n            cmake {\n                arguments "-DCMAKE_OBJECT_PATH_MAX=245"\n            }\n        }'
      );
      contents = contents.replace(
        "ignoreAssetsPattern '!.svn:!.git:!.ds_store:!*.scc:!CVS:!thumbs.db:!picasa.ini:!*~'\n    }",
        "ignoreAssetsPattern '!.svn:!.git:!.ds_store:!*.scc:!CVS:!thumbs.db:!picasa.ini:!*~'\n    }\n    externalNativeBuild {\n        cmake {\n            buildStagingDirectory = file(\"E:/x\")\n        }\n    }"
      );
    }
    if (!contents.includes('MYAI_UPLOAD_STORE_FILE')) {
      contents = contents.replace(
        "keyPassword 'android'\n        }",
        `keyPassword 'android'\n        }${releaseSigningSnippet}`
      );
      contents = contents.replace(
        '        release {\n            // Caution! In production, you need to generate your own keystore file.\n            // see https://reactnative.dev/docs/signed-apk-android.\n            signingConfig signingConfigs.debug',
        '        release {\n            signingConfig signingConfigs.release'
      );
    }
    modConfig.modResults.contents = contents;
    return modConfig;
  });

  // 5. Restrict architectures to real Android phone ABIs (arm64-v8a, armeabi-v7a)
  config = withGradleProperties(config, (modConfig) => {
    const idx = modConfig.modResults.findIndex(
      (item) => item.type === 'property' && item.key === 'reactNativeArchitectures'
    );
    if (idx >= 0) {
      modConfig.modResults[idx].value = 'arm64-v8a,armeabi-v7a';
    }
    return modConfig;
  });

  return config;
};
