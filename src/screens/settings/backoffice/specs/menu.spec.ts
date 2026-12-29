import { backofficeSections } from '../menu';

const routes = (isAdmin: boolean) =>
  backofficeSections(isAdmin).flatMap(section => section.items.map(item => item.route));

describe('backofficeSections', () => {
  it('hides the screens about each agent from who is not an administrator', () => {
    expect(routes(false)).toEqual([
      'RetentionScreen',
      'NetworkDiagnosticsScreen',
      'CsatScreen',
      'TrackerScreen',
    ]);
  });
  it('shows everything to administrators', () => {
    expect(routes(true)).toEqual(expect.arrayContaining(['QaScreen', 'MetricsScreen']));
  });
});
