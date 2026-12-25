/**
 * Form gönderimi ve captcha yardımcıları.
 *
 * AdsCRM dört sağlayıcı destekler:
 * - `honeypot` (varsayılan) — gizli alan dolu gelirse kayıt sessizce spam işaretlenir.
 * - `math`     — sunucu imzalı soru üretir (`forms/{slug}/captcha`), istemci cevabı gönderir.
 * - `recaptcha`— Google reCAPTCHA v2/v3, `site_key` şemadan gelir.
 * - `turnstile`— Cloudflare Turnstile, `site_key` şemadan gelir.
 *
 * Gönderim gövdesi: alan değerleri `data` altında, captcha alanları kökte.
 * Değerlerde dosya varsa aynı gövde `multipart/form-data` olarak gider.
 */

export const CAPTCHA_PROVIDERS = ['honeypot', 'math', 'recaptcha', 'turnstile'];

export const CAPTCHA_SCRIPTS = {
    recaptcha: 'https://www.google.com/recaptcha/api.js?render=explicit',
    turnstile: 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit',
};

/** Şemadaki captcha bloğunu normalize eder (eski yanıtlarda alan eksik olabilir). */
export function normalizeCaptcha(schema) {
    const captcha = schema?.captcha || {};
    return {
        enabled: captcha.enabled !== false && !!captcha.provider,
        provider: captcha.provider || 'honeypot',
        siteKey: captcha.site_key || null,
        honeypotField: captcha.honeypot_field || '_gotcha',
    };
}

/**
 * Gönderim gövdesini kurar.
 *
 * @param values   alan adı → değer
 * @param captcha  { provider, token?, answer?, expiresAt?, field? }
 * @param honeypot honeypot alanının değeri (normalde boş string)
 */
export function buildSubmitBody(values = {}, { captcha, honeypot } = {}) {
    const body = { data: { ...values } };
    if (!captcha) return body;

    const provider = captcha.provider || 'honeypot';

    if (provider === 'honeypot') {
        const field = captcha.field || captcha.honeypotField || '_gotcha';
        body[field] = honeypot ?? '';
        return body;
    }

    if (provider === 'math') {
        body.captcha_answer = captcha.answer ?? '';
        body.captcha_token = captcha.token ?? '';
        if (captcha.expiresAt ?? captcha.expires_at) {
            body.captcha_expires = captcha.expiresAt ?? captcha.expires_at;
        }
        return body;
    }

    // recaptcha / turnstile — widget'tan gelen token.
    body.captcha_token = captcha.token ?? '';
    return body;
}

/* ── Dosya alanları (`type: 'file'`) ── */

const isBlob = (value) => typeof Blob !== 'undefined' && value instanceof Blob;
const isFileList = (value) => typeof FileList !== 'undefined' && value instanceof FileList;

/** File · File[] · FileList · boş → her zaman dosya dizisi. */
export function toFiles(value) {
    if (isBlob(value)) return [value];
    if (Array.isArray(value) || isFileList(value)) return Array.from(value).filter(isBlob);
    return [];
}

/** Değerlerin içinde yüklenecek dosya var mı? (varsa gövde multipart olmalı) */
export function hasFiles(values = {}) {
    return Object.values(values || {}).some((value) => toFiles(value).length > 0);
}

/**
 * `buildSubmitBody()` çıktısını `FormData`'ya çevirir: alanlar `data[ad]`, çoklu
 * değerler `data[ad][]`, captcha alanları kökte. Kendi proxy'nize dosya
 * gönderirken de bunu kullanın; proxy gelen `FormData`'yı `submitForm`'a aynen verir.
 */
export function toFormData(body = {}) {
    const form = new FormData();
    const append = (key, value) => {
        if (value === undefined || value === null) return;
        if (isBlob(value)) form.append(key, value, value.name || 'dosya');
        else if (Array.isArray(value) || isFileList(value)) Array.from(value).forEach((v) => append(`${key}[]`, v));
        else if (typeof value === 'boolean') form.append(key, value ? '1' : '0');
        else if (typeof value === 'object' && !(value instanceof Date)) {
            Object.entries(value).forEach(([k, v]) => append(`${key}[${k}]`, v));
        } else form.append(key, value instanceof Date ? value.toISOString() : String(value));
    };
    Object.entries(body).forEach(([key, value]) => append(key, value));
    return form;
}

const megabytes = (bytes) => `${Math.round((bytes / 1048576) * 10) / 10} MB`;

/** Dosya alanını şemadaki tür / boyut / adet kurallarıyla denetler; sorun yoksa `null`. */
export function validateFiles(field, value) {
    const files = toFiles(value);
    const maxFiles = field.multiple ? field.max_files : 1;
    if (maxFiles && files.length > maxFiles) return `En fazla ${maxFiles} dosya yüklenebilir.`;

    for (const file of files) {
        const extension = String(file.name || '').split('.').pop().toLowerCase();
        if (field.extensions?.length && !field.extensions.includes(extension)) {
            return `İzin verilen dosya türleri: ${field.extensions.join(', ')}.`;
        }
        if (field.max_size && file.size > field.max_size) {
            return `Dosya boyutu en fazla ${megabytes(field.max_size)} olabilir.`;
        }
    }
    return null;
}

/**
 * Açılır liste seçenekleri `{ value, label }` çiftleri olarak.
 *
 * Çok dilli sitede `options` **gönderilecek kanonik değerdir** (her dilde aynı),
 * kullanıcıya gösterilecek metinler index'i eşleşen `option_labels` dizisindedir.
 * Çevirisi girilmemiş satırlarda ikisi aynıdır.
 *
 * ```jsx
 * {fieldChoices(field).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
 * ```
 */
export function fieldChoices(field) {
    const options = field?.options;
    if (!Array.isArray(options)) return [];

    const labels = Array.isArray(field.option_labels) ? field.option_labels : [];

    return options.map((value, i) => ({
        value,
        label: labels[i] || value,
    }));
}

/**
 * Kanonik değerin görünen etiketi — gönderim özetini/onay ekranını kullanıcının
 * dilinde göstermek için. Eşleşme yoksa değerin kendisi döner.
 */
export function optionLabel(field, value) {
    const match = fieldChoices(field).find((o) => o.value === value);
    return match ? match.label : (value ?? '');
}

/** Form alanları için boş başlangıç değerleri (checkbox → false, çoklu → [], dosya → null). */
export function initialValues(schema) {
    const out = {};
    for (const field of schema?.fields || []) {
        if (field.type === 'checkbox' || field.type === 'boolean') out[field.name] = false;
        else if (field.type === 'multiselect') out[field.name] = [];
        else if (field.type === 'file') out[field.name] = field.multiple ? [] : null;
        else out[field.name] = field.default ?? '';
    }
    return out;
}

/** Sunucuya gitmeden önce zorunlu alan / e-posta / dosya kontrolü (sunucu yine doğrular). */
export function validateValues(schema, values = {}) {
    const errors = {};
    let totalSize = 0;
    for (const field of schema?.fields || []) {
        const value = values[field.name];
        const isFile = field.type === 'file';
        const empty = isFile
            ? !toFiles(value).length
            : value === undefined || value === null || value === '' || (Array.isArray(value) && !value.length);

        if (field.required && empty) {
            errors[field.name] = `${field.label || field.name} zorunludur.`;
            continue;
        }
        if (!empty && field.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value))) {
            errors[field.name] = 'Geçerli bir e-posta adresi girin.';
        }
        if (!empty && isFile) {
            const problem = validateFiles(field, value);
            totalSize += toFiles(value).reduce((sum, file) => sum + file.size, 0);
            if (problem) errors[field.name] = problem;
            else if (schema.max_total_size && totalSize > schema.max_total_size) {
                errors[field.name] = `Dosyaların toplam boyutu en fazla ${megabytes(schema.max_total_size)} olabilir.`;
            }
        }
    }
    return errors;
}

/** Tarayıcıda captcha sağlayıcısının script'ini bir kez yükler. */
export function loadCaptchaScript(provider) {
    const src = CAPTCHA_SCRIPTS[provider];
    if (!src) return Promise.resolve(null);
    if (typeof document === 'undefined') return Promise.resolve(null);

    const globalName = provider === 'turnstile' ? 'turnstile' : 'grecaptcha';
    if (globalThis[globalName]) return Promise.resolve(globalThis[globalName]);

    const existing = document.querySelector(`script[data-adscrm-captcha="${provider}"]`);
    if (existing && existing.__adscrmPromise) return existing.__adscrmPromise;

    const script = existing || document.createElement('script');
    const promise = new Promise((resolve, reject) => {
        script.addEventListener('load', () => resolve(globalThis[globalName]));
        script.addEventListener('error', () => reject(new Error(`${provider} script yüklenemedi.`)));
    });
    script.__adscrmPromise = promise;

    if (!existing) {
        script.src = src;
        script.async = true;
        script.defer = true;
        script.dataset.adscrmCaptcha = provider;
        document.head.appendChild(script);
    }

    return promise;
}
