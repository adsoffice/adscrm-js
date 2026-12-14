/**
 * Çerez onayı (KVKK açık rıza) — tarayıcı yardımcıları.
 *
 * Panelde çerez bandı açıksa `cms.tracking()` → `head_html` en başta Google Consent
 * Mode v2 "denied" varsayılanını ve `window.AdsConsent` API'sini getirir. Bu
 * yardımcılar o API'yi çağırır; `head_html` henüz yüklenmemişse (ya da hiç
 * basılmamışsa) seçimi aynı biçimde localStorage'a yazar ve gtag/fbq'yu kendisi
 * günceller — davranış iki durumda da aynıdır.
 *
 * Saklama: `localStorage.cookie_consent` = "granted" | "denied" |
 * `{"analytics":bool,"marketing":bool}`.
 */

export const CONSENT_STORAGE_KEY = 'cookie_consent';
export const CONSENT_EVENT = 'cookie_consent_update';

const isBrowser = () => typeof window !== 'undefined';

function parse(value) {
    if (!value) return null;
    if (value === 'granted') return { analytics: true, marketing: true };
    if (value === 'denied') return { analytics: false, marketing: false };
    try {
        const o = JSON.parse(value);
        return o && typeof o === 'object' ? { analytics: !!o.analytics, marketing: !!o.marketing } : null;
    } catch {
        return null;
    }
}

/** Seçimi Consent Mode sinyallerine çevirir. */
export function consentSignals(choice) {
    const a = choice?.analytics ? 'granted' : 'denied';
    const m = choice?.marketing ? 'granted' : 'denied';
    return { analytics_storage: a, ad_storage: m, ad_user_data: m, ad_personalization: m };
}

/** Kayıtlı seçim (yoksa / sunucuda null). */
export function getConsent() {
    if (!isBrowser()) return null;
    if (window.AdsConsent?.get) return window.AdsConsent.get();
    try {
        return parse(window.localStorage.getItem(CONSENT_STORAGE_KEY));
    } catch {
        return null;
    }
}

/** Ziyaretçi daha önce bir seçim yaptı mı? (true ise bant gösterilmez) */
export function hasConsentChoice() {
    return getConsent() !== null;
}

/** Seçimi kaydeder ve izleme etiketlerine iletir. */
export function setConsent(choice) {
    if (!isBrowser()) return null;
    const c = { analytics: !!choice?.analytics, marketing: !!choice?.marketing };
    if (window.AdsConsent?.set) return window.AdsConsent.set(c);

    const value = c.analytics && c.marketing ? 'granted' : !c.analytics && !c.marketing ? 'denied' : JSON.stringify(c);
    try {
        window.localStorage.setItem(CONSENT_STORAGE_KEY, value);
    } catch {
        /* özel mod vb. — sessizce geç */
    }
    window.dataLayer = window.dataLayer || [];
    // gtag komutları dataLayer'a `arguments` nesnesi olarak girmelidir (dizi tanınmaz).
    if (typeof window.gtag !== 'function') {
        window.gtag = function gtag() {
            window.dataLayer.push(arguments); // eslint-disable-line prefer-rest-params
        };
    }
    window.gtag('consent', 'update', consentSignals(c));
    if (typeof window.fbq === 'function') window.fbq('consent', c.marketing ? 'grant' : 'revoke');
    window.dataLayer.push({ event: CONSENT_EVENT, cookie_consent: c });
    return c;
}

/** "Kabul Et" — analiz + pazarlama izinli. */
export const acceptAllCookies = () => setConsent({ analytics: true, marketing: true });

/** "Reddet" — yalnızca zorunlu çerezler; site çalışmaya devam eder. */
export const rejectAllCookies = () => setConsent({ analytics: false, marketing: false });
