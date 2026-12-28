const fs = require('fs');
const path = require('path');
const {
  AndroidConfig,
  createRunOncePlugin,
  withAndroidManifest,
  withDangerousMod,
} = require('@expo/config-plugins');
const { generateImageAsync } = require('@expo/image-utils');

const META_DATA = 'com.google.firebase.messaging.default_notification_icon';
const RESOURCE = 'notification_icon';
const BASE_SIZE = 24;
const DENSITIES = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };

/**
 * Gera o ícone de notificação do Android. O Expo deixou de criar este recurso a partir
 * de `config.notification` (removido no SDK 55), e sem ele o sistema mostra um quadrado
 * branco no lugar da marca.
 */
function withAndroidNotificationIcon(config, { icon }) {
  config = withDangerousMod(config, [
    'android',
    async cfg => {
      const { projectRoot, platformProjectRoot } = cfg.modRequest;
      await Promise.all(
        Object.entries(DENSITIES).map(async ([density, scale]) => {
          const size = BASE_SIZE * scale;
          const dir = path.join(platformProjectRoot, `app/src/main/res/drawable-${density}`);
          const { source } = await generateImageAsync(
            { projectRoot, cacheType: 'android-notification' },
            {
              src: icon,
              width: size,
              height: size,
              resizeMode: 'cover',
              backgroundColor: 'transparent',
            },
          );
          await fs.promises.mkdir(dir, { recursive: true });
          await fs.promises.writeFile(path.join(dir, `${RESOURCE}.png`), source);
        }),
      );
      return cfg;
    },
  ]);

  return withAndroidManifest(config, cfg => {
    const application = AndroidConfig.Manifest.getMainApplicationOrThrow(cfg.modResults);
    AndroidConfig.Manifest.addMetaDataItemToMainApplication(
      application,
      META_DATA,
      `@drawable/${RESOURCE}`,
      'resource',
    );
    return cfg;
  });
}

module.exports = createRunOncePlugin(
  withAndroidNotificationIcon,
  'with-android-notification-icon',
  '1.0.0',
);
