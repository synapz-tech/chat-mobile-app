const { withAndroidManifest, createRunOncePlugin } = require('@expo/config-plugins');

const TOOLS_NAMESPACE = 'http://schemas.android.com/tools';

// Estas permissões exigem declaração e vídeo de demonstração no Play Console, então
// não podem aparecer no manifesto final enquanto as chamadas de voz do Chatwoot
// estiverem desligadas. Para ligá-las: EXPO_PUBLIC_VOICE_CALLS_ENABLED=true no build.
const CALL_PERMISSIONS = [
  'android.permission.USE_FULL_SCREEN_INTENT',
  'android.permission.FOREGROUND_SERVICE_MICROPHONE',
  'android.permission.MANAGE_OWN_CALLS',
];
// Sem o CallMessagingService, os pushes voltam ao serviço do react-native-firebase e uma
// chamada recebida não tenta abrir a tela de toque sem permissão.
const CALL_SERVICES = [
  'com.chatwoot.calls.OngoingCallService',
  'com.chatwoot.calls.CallMessagingService',
  // Compartilhamento de tela do WebRTC: o tipo mediaProjection também pede declaração.
  'com.oney.WebRTCModule.MediaProjectionService',
];

function withRemoveCallPermissions(config) {
  return withAndroidManifest(config, cfg => {
    const manifest = cfg.modResults.manifest;
    manifest.$ = manifest.$ || {};
    manifest.$['xmlns:tools'] = manifest.$['xmlns:tools'] || TOOLS_NAMESPACE;

    const remover = name => ({ $: { 'android:name': name, 'tools:node': 'remove' } });

    manifest['uses-permission'] = (manifest['uses-permission'] || [])
      .filter(item => !CALL_PERMISSIONS.includes(item.$?.['android:name']))
      .concat(CALL_PERMISSIONS.map(remover));

    const application = manifest.application[0];
    application.service = (application.service || [])
      .filter(item => !CALL_SERVICES.includes(item.$?.['android:name']))
      .concat(
        // O lintVital acusa "Instantiatable" até na linha que só remove o serviço.
        CALL_SERVICES.map(name => {
          const item = remover(name);
          item.$['tools:ignore'] = 'Instantiatable';
          return item;
        }),
      );

    return cfg;
  });
}

module.exports = createRunOncePlugin(
  withRemoveCallPermissions,
  'with-remove-call-permissions',
  '1.0.0',
);
