/**
 * React katmanı duman testi — sunucu tarafında render ederek hook'ların ve
 * `Captcha` bileşeninin doğru çıktı verdiğini doğrular (ağ isteği yapmaz).
 *
 *   node scripts/react-smoke.mjs
 *
 * Not: `react` ve `react-dom` kurulu olmalıdır (paketin peer bağımlılığı).
 */
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import { createClient } from '../src/index.js';
import { AdsCrmProvider, Captcha, useAdsCrm, useAdsCrmQuery, useAdsForm } from '../src/react/index.js';
import {
    buildSubmitBody, fieldChoices, hasFiles, initialValues, normalizeCaptcha, optionLabel, toFormData, validateValues,
} from '../src/forms.js';

let failed = 0;
const check = (label, condition, extra = '') => {
    if (condition) console.log(`  ✓ ${label}`, extra);
    else {
        failed++;
        console.log(`  ✗ ${label}`, extra);
    }
};

const client = createClient({ baseUrl: 'https://example.test', token: 'sk_test' });

console.log('\n── saf yardımcılar ────────────────────────');
const schema = {
    name: 'İletişim',
    slug: 'iletisim',
    fields: [
        { name: 'ad', label: 'Ad', type: 'text', required: true },
        { name: 'eposta', label: 'E-posta', type: 'email', required: true },
        { name: 'kvkk', label: 'Onay', type: 'checkbox' },
    ],
    captcha: { enabled: true, provider: 'math', site_key: null, honeypot_field: '_gotcha' },
};

check('initialValues()', JSON.stringify(initialValues(schema)) === '{"ad":"","eposta":"","kvkk":false}');
check('validateValues() zorunlu alan', validateValues(schema, {}).ad === 'Ad zorunludur.');
check('validateValues() e-posta', validateValues(schema, { ad: 'A', eposta: 'yanlis' }).eposta?.includes('e-posta'));
check('validateValues() temiz', Object.keys(validateValues(schema, { ad: 'A', eposta: 'a@b.co' })).length === 0);
check('normalizeCaptcha()', normalizeCaptcha(schema).provider === 'math' && normalizeCaptcha(schema).honeypotField === '_gotcha');
check(
    'buildSubmitBody() honeypot',
    JSON.stringify(buildSubmitBody({ ad: 'A' }, { captcha: { provider: 'honeypot', field: '_gotcha' }, honeypot: '' }))
        === '{"data":{"ad":"A"},"_gotcha":""}',
);

// Çok dilli açılır liste: `options` kanonik değer, `option_labels` görünen metin.
const selectField = {
    name: 'konu', label: 'Subject', type: 'select',
    options: ['Genel', 'Destek', 'Satış'],
    option_labels: ['General', 'Support', ''], // son satır çevrilmemiş
};
check(
    'fieldChoices() değer/etiket eşlemesi',
    JSON.stringify(fieldChoices(selectField))
        === '[{"value":"Genel","label":"General"},{"value":"Destek","label":"Support"},{"value":"Satış","label":"Satış"}]',
);
check('fieldChoices() seçeneksiz alan', fieldChoices({ name: 'ad', type: 'text' }).length === 0);
check('optionLabel() çeviri', optionLabel(selectField, 'Destek') === 'Support');
check('optionLabel() çevrilmemiş satır', optionLabel(selectField, 'Satış') === 'Satış');
check('optionLabel() bilinmeyen değer', optionLabel(selectField, 'Yok') === 'Yok');
check(
    'fieldChoices() option_labels yoksa değere düşer',
    fieldChoices({ options: ['a', 'b'] }).every((o) => o.value === o.label),
);

// Dosya alanı: ön denetim + multipart gövde.
const fileSchema = {
    max_total_size: 250,
    fields: [
        { name: 'cv', label: 'CV', type: 'file', required: true, extensions: ['pdf'], max_size: 100, multiple: false, max_files: 1 },
        { name: 'ekler', label: 'Ekler', type: 'file', extensions: ['pdf'], max_size: 100, multiple: true, max_files: 2 },
    ],
};
const file = (name, size = 10) => new File(['x'.repeat(size)], name, { type: 'application/pdf' });
const fileErrors = (values) => validateValues(fileSchema, values);
check('initialValues() dosya', JSON.stringify(initialValues(fileSchema)) === '{"cv":null,"ekler":[]}');
check('dosya zorunlu', fileErrors({ cv: null }).cv === 'CV zorunludur.');
check('dosya türü', fileErrors({ cv: file('a.exe') }).cv?.includes('pdf'));
check('dosya boyutu', fileErrors({ cv: file('a.pdf', 101) }).cv?.includes('boyutu'));
check('dosya adedi', fileErrors({ cv: file('a.pdf'), ekler: [file('1.pdf'), file('2.pdf'), file('3.pdf')] }).ekler?.includes('2 dosya'));
check('toplam boyut', !!fileErrors({ cv: file('a.pdf', 100), ekler: [file('1.pdf', 100), file('2.pdf', 100)] }).ekler);
check('dosya temiz', Object.keys(fileErrors({ cv: file('A.PDF') })).length === 0);
check('hasFiles()', hasFiles({ a: 'x', cv: file('a.pdf') }) && !hasFiles({ a: 'x', b: [], c: null }));

const sent = [];
const uploader = createClient({
    baseUrl: 'https://example.test',
    token: 'sk_test',
    headers: { 'content-type': 'application/json' },
    fetch: async (url, init) => {
        sent.push(init);
        return new Response('{"message":"ok","id":1}', { status: 201 });
    },
});
await uploader.submitForm('kariyer', { ad: 'Ali', kvkk: true, bos: null, cv: file('cv.pdf'), ekler: [file('1.pdf'), file('2.pdf')] }, {
    captcha: { provider: 'honeypot', field: '_gotcha' }, honeypot: '',
});
const parts = [...sent[0].body.entries()].map(([k, v]) => `${k}=${v.name ?? v}`).join('&');
check(
    'submitForm() dosyayla multipart',
    parts === 'data[ad]=Ali&data[kvkk]=1&data[cv]=cv.pdf&data[ekler][]=1.pdf&data[ekler][]=2.pdf&_gotcha=',
    parts,
);
check('multipart Content-Type fetch\'e bırakılır', !Object.keys(sent[0].headers).some((k) => k.toLowerCase() === 'content-type'));
const incoming = toFormData(buildSubmitBody({ cv: file('cv.pdf') }));
await uploader.submitForm('kariyer', incoming);
check('submitForm() hazır FormData', sent[1].body === incoming);
await uploader.submitForm('iletisim', { ad: 'Ali' });
check('submitForm() dosyasız JSON', sent[2].body === '{"data":{"ad":"Ali"}}');

console.log('\n── bileşen render ─────────────────────────');

function CaptchaProbe({ provider }) {
    const form = {
        captcha: {
            enabled: true,
            provider,
            honeypotField: '_gotcha',
            honeypot: '',
            setHoneypot: () => {},
            question: '3 + 4',
            answer: '',
            setAnswer: () => {},
            widgetRef: { current: null },
            error: null,
        },
    };
    return createElement(Captcha, { form, className: 'captcha' });
}

const honeypotHtml = renderToStaticMarkup(createElement(CaptchaProbe, { provider: 'honeypot' }));
check('Captcha honeypot gizli input', honeypotHtml.includes('name="_gotcha"') && honeypotHtml.includes('aria-hidden'), honeypotHtml.slice(0, 60) + '…');

const mathHtml = renderToStaticMarkup(createElement(CaptchaProbe, { provider: 'math' }));
check('Captcha math soru', mathHtml.includes('3 + 4') && mathHtml.includes('<input'), mathHtml.slice(0, 70) + '…');

const widgetHtml = renderToStaticMarkup(createElement(CaptchaProbe, { provider: 'turnstile' }));
check('Captcha widget kabı', widgetHtml.includes('class="captcha"'), widgetHtml);

console.log('\n── provider + hook ────────────────────────');

function Consumer() {
    const { locale, client: scoped } = useAdsCrm();
    const query = useAdsCrmQuery(['probe'], () => Promise.resolve('x'), { enabled: false });
    return createElement('span', null, `${locale}|${scoped.config.base.endsWith('/sk_test')}|${query.isLoading}`);
}

const providerHtml = renderToStaticMarkup(
    createElement(AdsCrmProvider, { client, locale: 'en' }, createElement(Consumer)),
);
check('AdsCrmProvider dili aktarır', providerHtml.includes('en|true'), providerHtml);

function FormProbe() {
    const form = useAdsForm('iletisim');
    return createElement('span', null, String(form.loading));
}
const formHtml = renderToStaticMarkup(createElement(AdsCrmProvider, { client }, createElement(FormProbe)));
check('useAdsForm ilk render', formHtml.includes('true'), formHtml);

let threw = false;
try {
    renderToStaticMarkup(createElement(Consumer));
} catch (error) {
    threw = /AdsCrmProvider/.test(error.message);
}
check('provider dışında anlamlı hata', threw);

console.log(failed ? `\n${failed} kontrol başarısız.\n` : '\nTüm kontroller geçti.\n');
process.exit(failed ? 1 : 0);
