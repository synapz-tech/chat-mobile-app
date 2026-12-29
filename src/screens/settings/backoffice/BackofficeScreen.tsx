import React from 'react';
import { ScrollView, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { SettingsList } from '@/components-next';
import i18n from '@/i18n';
import type { SettingsStackParamList } from '@/navigation/stack/SettingsStack';
import { useTailwind } from '@/theme/useTailwind';
import type { GenericListType } from '@/types';
import { useTabBarHeight } from '@/utils';

import { backofficeSections } from './menu';
import { ScreenFrame } from './shared/ui/layout';
import { useBackofficeSession } from './shared/use-backoffice-session';

export default function BackofficeScreen(): JSX.Element {
  const tailwind = useTailwind();
  const tabBarHeight = useTabBarHeight();
  const { isAdmin } = useBackofficeSession();
  const navigation = useNavigation<NativeStackNavigationProp<SettingsStackParamList>>();

  return (
    <ScreenFrame title={i18n.t('BACKOFFICE.TITLE')}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: tabBarHeight + 16 }}>
        {backofficeSections(isAdmin).map(section => {
          const list: GenericListType[] = section.items.map(({ key, route }) => ({
            key,
            hasChevron: true,
            title: i18n.t(`BACKOFFICE.${key}`),
            subtitle: i18n.t(`BACKOFFICE.${key}_DESC`),
            subtitlePlacement: 'below',
            onPressListItem: () => navigation.navigate(route),
          }));
          return (
            <View key={section.key} style={tailwind.style('pt-6')}>
              <SettingsList
                sectionTitle={i18n.t(`BACKOFFICE.SECTIONS.${section.key}`)}
                list={list}
              />
            </View>
          );
        })}
      </ScrollView>
    </ScreenFrame>
  );
}
