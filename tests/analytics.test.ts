import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

// Run the actual browser module with Vite's build-time configuration and a
// controlled DOM. Never send test conversions to Google.
function measurement(options: { consent?: string | null; path?: string; hash?: string; search?: string; fail?: boolean; brokenDom?: boolean; env?: Record<string, string> } = {}) {
  const env = {
    VITE_GA_MEASUREMENT_ID: 'G-TEST123',
    VITE_GOOGLE_ADS_ID: 'AW-123456',
    VITE_GOOGLE_ADS_LEAD_LABEL: 'form_label',
    VITE_GOOGLE_ADS_WHATSAPP_LABEL: 'whatsapp_label',
    VITE_GOOGLE_ADS_PHONE_LABEL: 'phone_label',
    ...options.env
  };
  const source = readFileSync(new URL('../src/utils/analytics.ts', import.meta.url), 'utf8')
    .replaceAll('import.meta.env', JSON.stringify(env));
  const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
  }).outputText;
  const values = new Map<string, string>();
  if (options.consent !== null) {
    values.set('alamin_measurement_consent_v1', options.consent ?? 'granted');
  }
  const scripts: any[] = [];
  const location = {
    origin: 'https://www.alaminpergolas.com',
    pathname: options.path || '/',
    hash: options.hash || '',
    search: options.search ?? '?phone=private&email=a@b.com&gclid=EAIaIQobChMI123&utm_source=google&utm_medium=cpc&utm_campaign=roof_eg'
  };
  const window: any = { location, dispatchEvent: () => {}, dataLayer: [] };
  if (options.fail) window.gtag = () => { throw new Error('tag blocked'); };
  const exports: any = {};
  runInNewContext(compiled, {
    exports,
    window,
    location,
    Event,
    URLSearchParams,
    localStorage: {
      getItem: (key: string) => values.get(key) || null,
      setItem: (key: string, value: string) => values.set(key, value)
    },
    URL,
    document: {
      createElement: () => {
        if (options.brokenDom) throw Error('DOM unavailable');
        return {};
      },
      head: { appendChild: (script: any) => scripts.push(script) }
    }
  });
  return {
    api: exports,
    window,
    scripts,
    events: () => Array.from(window.dataLayer as any[]).filter(item => item[0] === 'event'),
    conversions: () => Array.from(window.dataLayer as any[]).filter(item => item[0] === 'event' && item[1] === 'conversion'),
    consents: () => Array.from(window.dataLayer as any[]).filter(item => item[0] === 'consent')
  };
}

test('three customer actions use separate conversion labels; only confirmed forms have transaction IDs; ad attribution params preserved without PII', () => {
  const m = measurement();
  m.api.initializeMeasurement();
  m.api.trackEvent('whatsapp_click', { source: 'hero', phone: 'private' });
  m.api.trackEvent('phone_call_click', { source: 'contact' });
  m.api.trackEvent('generate_lead', { lead_id: 'saved-lead-123', name: 'private' });
  assert.deepEqual(m.conversions().map(item => item[2].send_to), [
    'AW-123456/whatsapp_label',
    'AW-123456/phone_label',
    'AW-123456/form_label'
  ]);
  assert.equal(m.conversions()[0][2].transaction_id, undefined);
  assert.equal(m.conversions()[2][2].transaction_id, 'saved-lead-123');
  const serialized = JSON.stringify(m.events());
  assert.equal(serialized.includes('private'), false);
  assert.equal(serialized.includes('a@b.com'), false);
  assert.equal(serialized.includes('gclid=EAIaIQobChMI123'), true);
  assert.equal(serialized.includes('utm_source=google'), true);
  assert.equal(serialized.includes('utm_campaign=roof_eg'), true);
});

test('first-time visitors enable Consent Mode v2 ad_user_data by default until opted out', () => {
  const fresh = measurement({ consent: null });
  fresh.api.initializeMeasurement();
  assert.equal(fresh.scripts.length, 1);
  assert.equal(fresh.consents()[0][2].ad_user_data, 'granted');
  assert.equal(fresh.consents()[0][2].ad_personalization, 'denied');
  fresh.api.trackEvent('phone_call_click', { source: 'mobile_sticky_bar' });
  assert.equal(fresh.conversions().length, 1);
});

test('rejecting or withdrawing consent prevents conversion events', () => {
  const denied = measurement({ consent: 'denied' });
  denied.api.initializeMeasurement();
  denied.api.trackEvent('whatsapp_click');
  assert.equal(denied.scripts.length, 0);
  assert.equal(denied.events().length, 0);
  const m = measurement();
  m.api.initializeMeasurement();
  m.api.setConsent('denied');
  assert.equal(m.consents().at(-1)[2].ad_user_data, 'denied');
  m.api.trackEvent('generate_lead');
  assert.equal(m.events().length, 0);
});

test('blocked Google tags cannot break startup, consent choices, links or form success', () => {
  const m = measurement({ fail: true });
  assert.doesNotThrow(() => m.api.initializeMeasurement());
  assert.doesNotThrow(() => m.api.setConsent('granted'));
  for (const event of ['whatsapp_click', 'phone_call_click', 'generate_lead']) {
    assert.doesNotThrow(() => m.api.trackEvent(event));
  }
  const loaded = measurement();
  loaded.api.initializeMeasurement();
  loaded.window.gtag = () => { throw Error('late tag failure'); };
  assert.doesNotThrow(() => loaded.api.trackEvent('generate_lead', { lead_id: 'saved' }));
  const broken = measurement({ brokenDom: true });
  assert.doesNotThrow(() => broken.api.initializeMeasurement());
  assert.equal(broken.events().length, 0);
});

test('admin routes and hash navigation never send conversion events', () => {
  for (const config of [{ path: '/admin' }, { hash: '#admin' }]) {
    const m = measurement(config);
    m.api.initializeMeasurement();
    m.api.trackEvent('whatsapp_click');
    assert.equal(m.scripts.length, 0);
    assert.equal(m.events().length, 0);
  }
  const m = measurement();
  m.api.initializeMeasurement();
  m.window.location.hash = '#admin';
  m.api.trackEvent('generate_lead');
  assert.equal(m.events().length, 0);
});

test('tags load once and button/unknown events cannot invent form conversions', () => {
  const m = measurement();
  m.api.initializeMeasurement();
  m.api.setConsent('granted');
  m.api.initializeMeasurement();
  assert.equal(m.scripts.length, 1);
  m.api.trackEvent('quote_request_click');
  m.api.trackEvent('unknown');
  assert.equal(m.conversions().length, 0);
});

test('missing or invalid Ads labels do not send a conversion to another action', () => {
  const m = measurement({ env: { VITE_GOOGLE_ADS_WHATSAPP_LABEL: '', VITE_GOOGLE_ADS_PHONE_LABEL: 'invalid/label' } });
  m.api.initializeMeasurement();
  m.api.trackEvent('whatsapp_click');
  m.api.trackEvent('phone_call_click');
  assert.equal(m.conversions().length, 0);
  assert.equal(m.events().length, 2);
});

test('Vercel measurement strips private URLs and rechecks consent even after load', () => {
  const m = measurement();
  const clean = m.api.filterPageView({ url: '/roof-pergolas?phone=test#contact' });
  assert.equal(clean.url, 'https://www.alaminpergolas.com/roof-pergolas');
  for (const url of ['/admin', '/#admin', '/unknown', 'https://example.invalid/']) {
    assert.equal(m.api.filterPageView({ url }), null);
  }
  m.api.setConsent('denied');
  assert.equal(m.api.filterPageView({ url: '/' }), null);
  assert.equal(measurement({ hash: '#admin' }).api.filterPageView({ url: '/' }), null);
});
