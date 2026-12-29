import fs from 'fs';
import path from 'path';

import en from '@/i18n/en.json';
import es from '@/i18n/es.json';
import pt from '@/i18n/pt.json';
import ptBR from '@/i18n/pt_BR.json';

import { CATEGORIES, STATUSES as CSAT_STATUSES } from '../csat/data/csat';
import { TIMINGS } from '../metrics/data/metrics';
import { CRITERIA, SECTORS, TAGS, VERDICTS } from '../qa/data/qa';
import { LEVELS, STATUSES } from '../retention/data/queue';
import { GROUPS } from '../tracker/data/lead-view';

const NAMESPACES = ['BACKOFFICE', 'RETENTION', 'CSAT', 'QA', 'METRICS', 'TRACKER'];
type Tree = { [key: string]: string | Tree };

function flatten(tree: Tree, prefix = ''): Record<string, string> {
  return Object.entries(tree).reduce<Record<string, string>>((all, [key, value]) => {
    const name = prefix ? `${prefix}.${key}` : key;
    return typeof value === 'string'
      ? { ...all, [name]: value }
      : { ...all, ...flatten(value, name) };
  }, {});
}

const textsOf = (locale: unknown) =>
  flatten(Object.fromEntries(NAMESPACES.map(name => [name, (locale as Tree)[name] ?? {}])) as Tree);

const LOCALES = { pt_BR: textsOf(ptBR), pt: textsOf(pt), en: textsOf(en), es: textsOf(es) };

function sources(directory: string): string[] {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) return entry.name === 'specs' ? [] : sources(full);
    return /\.tsx?$/.test(entry.name) ? [fs.readFileSync(full, 'utf8')] : [];
  });
}

const code = sources(path.join(__dirname, '..')).join('\n');
const literal = new RegExp(`'((?:${NAMESPACES.join('|')})\\.[A-Za-z_.]+)'`, 'g');
const fixedKeys = [...new Set([...code.matchAll(literal)].map(match => match[1]))];

const from = (prefix: string, values: readonly string[]) => values.map(value => prefix + value);
const builtKeys = [
  ...from('RETENTION.LEVEL.', LEVELS),
  ...from('RETENTION.STATUS.', STATUSES),
  ...from('CSAT.CATEGORY.', CATEGORIES),
  ...from('CSAT.STATUS.', CSAT_STATUSES),
  ...from('QA.VERDICT.', VERDICTS),
  ...from('QA.SECTOR.', SECTORS),
  ...from('QA.CRITERIA.', [...CRITERIA.suporte, ...CRITERIA.comercial]),
  ...from('QA.TAG.', TAGS),
  ...from('QA.STEP.', ['feito', 'nao_feito', 'nao_aplicavel', 'nao_verificavel']),
  ...from('METRICS.TIMING.', TIMINGS),
  ...from('METRICS.SAMPLE.', TIMINGS),
  ...from('METRICS.', ['UNATTENDED', 'UNANSWERED', 'OUT_OF_HOURS']),
  ...from('TRACKER.GROUP.', [...GROUPS, 'won_clinic', 'open_clinic']),
  ...from('TRACKER.SITUATION.', ['com_kanban', 'sem_kanban', 'open', 'won', 'lost']),
  ...from('TRACKER.EVENT.', [
    'click',
    'first_reply',
    ...GROUPS.filter(group => group !== 'open' && group !== 'customer'),
    'won_clinic',
  ]),
  ...from('TRACKER.STEP.', [
    'leads',
    'new_leads',
    'qualified',
    'scheduled',
    'sales',
    'sales_clinic',
  ]),
  ...from('TRACKER.NOTICE.', ['STALE', 'SHARED_ACCOUNT', 'MIXED_CURRENCY', 'TOO_MANY', 'CHAT_OFF']),
];

const placeholders = (text: string) => (text.match(/%\{\w+\}/g) ?? []).sort();

describe('Backoffice texts', () => {
  it('finds the keys used by the screens', () => {
    expect(fixedKeys.length).toBeGreaterThan(100);
  });

  it.each(Object.entries(LOCALES))('%s has every text the screens ask for', (_, texts) => {
    expect([...fixedKeys, ...builtKeys].filter(key => !texts[key])).toEqual([]);
  });

  it.each(Object.entries(LOCALES))('%s fills the same values as Portuguese', (_, texts) => {
    const different = Object.entries(LOCALES.pt_BR).filter(
      ([key, text]) =>
        JSON.stringify(placeholders(text)) !== JSON.stringify(placeholders(texts[key] ?? '')),
    );
    expect(different).toEqual([]);
  });
});
