import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import SettingsScreen from '@/screens/settings/SettingsScreen';
import BackofficeScreen from '@/screens/settings/backoffice/BackofficeScreen';
import NetworkDiagnosticsScreen from '@/screens/settings/backoffice/network-diagnostics/NetworkDiagnosticsScreen';
import RetentionScreen from '@/screens/settings/backoffice/retention/RetentionScreen';
import CsatScreen from '@/screens/settings/backoffice/csat/CsatScreen';
import QaScreen from '@/screens/settings/backoffice/qa/QaScreen';
import MetricsScreen from '@/screens/settings/backoffice/metrics/MetricsScreen';
import TrackerScreen from '@/screens/settings/backoffice/tracker/TrackerScreen';

export type SettingsStackParamList = {
  SettingsScreen: undefined;
  BackofficeScreen: undefined;
  NetworkDiagnosticsScreen: undefined;
  RetentionScreen: undefined;
  CsatScreen: undefined;
  QaScreen: undefined;
  MetricsScreen: undefined;
  TrackerScreen: undefined;
};

const Stack = createNativeStackNavigator<SettingsStackParamList>();

export const SettingsStack = () => {
  return (
    <Stack.Navigator initialRouteName="SettingsScreen" screenOptions={{ headerShown: false }}>
      <Stack.Screen name="SettingsScreen" component={SettingsScreen} />
      <Stack.Screen name="BackofficeScreen" component={BackofficeScreen} />
      <Stack.Screen name="NetworkDiagnosticsScreen" component={NetworkDiagnosticsScreen} />
      <Stack.Screen name="RetentionScreen" component={RetentionScreen} />
      <Stack.Screen name="CsatScreen" component={CsatScreen} />
      <Stack.Screen name="QaScreen" component={QaScreen} />
      <Stack.Screen name="MetricsScreen" component={MetricsScreen} />
      <Stack.Screen name="TrackerScreen" component={TrackerScreen} />
    </Stack.Navigator>
  );
};
