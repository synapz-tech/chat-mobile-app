import { RootState } from '@/store';
import { createSelector } from '@reduxjs/toolkit';

export const selectSettings = (state: RootState) => state.settings;

// Installs from the first Synapz Chat releases persisted this URL without the
// trailing slash that `${installationUrl}app/...` call sites rely on.
export const selectInstallationUrl = createSelector(selectSettings, ({ installationUrl }) =>
  installationUrl && !installationUrl.endsWith('/') ? `${installationUrl}/` : installationUrl,
);

export const selectLocale = createSelector(selectSettings, settings =>
  settings.localeValue === 'zh' ? 'zh_CN' : settings.localeValue,
);

export const selectIsLocaleSet = createSelector(
  selectSettings,
  settings => settings.uiFlags.isLocaleSet,
);

export const selectIsSettingUrl = createSelector(
  selectSettings,
  settings => settings.uiFlags.isSettingUrl,
);

export const selectBaseUrl = createSelector(selectSettings, settings => settings.baseUrl);

export const selectNotificationSettings = createSelector(
  selectSettings,
  settings => settings.notificationSettings,
);

export const selectWebSocketUrl = createSelector(selectSettings, settings => settings.webSocketUrl);

export const selectTheme = createSelector(selectSettings, settings => settings.theme);

export const selectIsChatwootCloud = createSelector(selectSettings, settings =>
  settings.installationUrl.includes('chat.synapz.tech'),
);

export const selectChatwootVersion = createSelector(selectSettings, settings => settings.version);

export const selectPushToken = createSelector(selectSettings, settings => settings.pushToken);
