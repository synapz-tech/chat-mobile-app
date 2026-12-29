export type BackofficeRoute =
  | 'RetentionScreen'
  | 'NetworkDiagnosticsScreen'
  | 'CsatScreen'
  | 'QaScreen'
  | 'MetricsScreen'
  | 'TrackerScreen';

export interface MenuItem {
  key: string;
  route: BackofficeRoute;
}

export interface MenuSection {
  key: 'OPERATION' | 'QUALITY' | 'MARKETING';
  items: MenuItem[];
}

/**
 * Reviews and metrics show each agent's performance by name, so only account
 * administrators see them. This hides the screens; access is up to the API.
 */
export function backofficeSections(isAdmin: boolean): MenuSection[] {
  const adminItems: MenuItem[] = [
    { key: 'QA', route: 'QaScreen' },
    { key: 'METRICS', route: 'MetricsScreen' },
  ];
  return [
    {
      key: 'OPERATION',
      items: [
        { key: 'RETENTION', route: 'RetentionScreen' },
        { key: 'NETWORK_DIAGNOSTICS', route: 'NetworkDiagnosticsScreen' },
      ],
    },
    {
      key: 'QUALITY',
      items: [{ key: 'CSAT', route: 'CsatScreen' }, ...(isAdmin ? adminItems : [])],
    },
    { key: 'MARKETING', items: [{ key: 'TRACKER', route: 'TrackerScreen' }] },
  ];
}
