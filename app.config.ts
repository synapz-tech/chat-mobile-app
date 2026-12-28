import { ConfigContext, ExpoConfig } from 'expo/config';

// Mesma variável lida por VOICE_CALLS_ENABLED em src/constants.
const voiceCallsEnabled = process.env.EXPO_PUBLIC_VOICE_CALLS_ENABLED === 'true';

export default ({ config }: ConfigContext): ExpoConfig => {
  return {
    name: 'Synapz Chat',
    slug: process.env.EXPO_PUBLIC_APP_SLUG || 'synapz-chat',
    version: '4.11.7',
    orientation: 'portrait',
    icon: './assets/icon-new.png',
    userInterfaceStyle: 'automatic',
    scheme: 'chatwootapp',
    ios: {
      supportsTablet: true,
      bundleIdentifier: 'com.synapz.chat',
      infoPlist: {
        NSCameraUsageDescription:
          'O aplicativo usa a câmera para tirar fotos e gravar vídeos que podem ser enviados nas conversas de atendimento com o suporte.',
        NSPhotoLibraryUsageDescription:
          'O aplicativo acessa sua galeria para permitir o envio de imagens existentes nas conversas com o suporte.',
        NSMicrophoneUsageDescription:
          'O aplicativo utiliza o microfone para gravar áudios e enviá-los nas conversas de atendimento.',
        NSAppleMusicUsageDescription:
          'This app does not use Apple Music, but a system API may require this permission.',
        UIBackgroundModes: [
          'fetch',
          'remote-notification',
          ...(voiceCallsEnabled ? ['audio', 'voip'] : []),
        ],
        ITSAppUsesNonExemptEncryption: false,
      },
      // Please use the relative path to the google-services.json file
      googleServicesFile: process.env.EXPO_PUBLIC_IOS_GOOGLE_SERVICES_FILE,
      entitlements: { 'aps-environment': 'production' },
      associatedDomains: ['applinks:chat.synapz.tech'],
    },
    android: {
      adaptiveIcon: {
        foregroundImage: './assets/adaptive-icon-new.png',
        backgroundColor: '#ffffff',
      },
      package: 'com.synapz.chat',
      permissions: [
        'android.permission.CAMERA',
        'android.permission.RECORD_AUDIO',
        'android.permission.POST_NOTIFICATIONS',
        ...(voiceCallsEnabled
          ? [
              'android.permission.USE_FULL_SCREEN_INTENT',
              'android.permission.FOREGROUND_SERVICE',
              'android.permission.FOREGROUND_SERVICE_MICROPHONE',
              'android.permission.MANAGE_OWN_CALLS',
            ]
          : []),
      ],
      // Please use the relative path to the google-services.json file
      googleServicesFile: process.env.EXPO_PUBLIC_ANDROID_GOOGLE_SERVICES_FILE,
      intentFilters: [
        {
          action: 'VIEW',
          autoVerify: true,
          data: [
            {
              scheme: 'https',
              host: 'chat.synapz.tech',
              pathPrefix: '/app/accounts/',
              pathPattern: '/*/conversations/*',
            },
          ],
          category: ['BROWSABLE', 'DEFAULT'],
        },
        {
          action: 'VIEW',
          data: [
            {
              scheme: 'chatwootapp',
            },
          ],
          category: ['BROWSABLE', 'DEFAULT'],
        },
      ],
    },
    extra: {
      eas: {
        projectId: process.env.EXPO_PUBLIC_PROJECT_ID || '8333f67c-4e5c-473b-91d3-31ffc09234a7',
        storybookEnabled: process.env.EXPO_STORYBOOK_ENABLED,
      },
    },
    plugins: [
      'expo-font',
      'expo-image',
      'expo-status-bar',
      [
        'expo-splash-screen',
        {
          image: './assets/splash.png',
          resizeMode: 'contain',
          backgroundColor: '#ffffff',
          enableFullScreenImage_legacy: true,
        },
      ],
      [
        'react-native-permissions',
        {
          iosPermissions: ['Camera', 'PhotoLibrary', 'MediaLibrary', 'Notifications', 'Microphone'],
        },
      ],
      'expo-web-browser',
      '@config-plugins/react-native-webrtc',
      '@react-native-community/datetimepicker',
      '@react-native-firebase/app',
      '@react-native-firebase/messaging',
      [
        'expo-build-properties',
        {
          // compileSdk/targetSdk 36 = Expo SDK 54 / RN 0.81 default (Android 16).
          // notifee (issue #808) needs compileSdk >= 35, satisfied by 36.
          android: {
            minSdkVersion: 24,
            compileSdkVersion: 36,
            targetSdkVersion: 36,
            enableProguardInReleaseBuilds: true,
          },
        },
      ],
      './with-ffmpeg-pod.js',
      './with-gradle-memory.js',
      './with-android-notification-channel.js',
      ['./with-android-notification-icon.js', { icon: './assets/notification-image.png' }],
      './with-notifee-maven-repo.js',
      './with-ios-modular-headers.js',
      './with-ios-scene-lifecycle.js',
      './with-remove-ad-id-permission.js',
      './with-remove-media-permissions.js',
      ...(voiceCallsEnabled ? [] : ['./with-remove-call-permissions.js']),
    ],
  };
};
