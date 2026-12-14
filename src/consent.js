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

/**
 * Onay başlangıç betiği — izleme kodlarını `cms.tracking().head_html` yerine ham
 * ID'lerden KENDİSİ kuran projeler için. `<head>`'e, gtag/GTM/Pixel'den ÖNCE,
 * satır içi `<script>` olarak basılır (yalnızca çerez bandı açıkken):
 *
 *   <script dangerouslySetInnerHTML={{ __html: consentBootstrapScript() }} />
 *
 * Yaptığı: Consent Mode v2 varsayılanı (4 sinyal `denied`, wait_for_update 500) ·
 * kayıtlı seçimi geri yükleme · `window.AdsConsent` API'si. Sunucudaki
 * `SiteCookie::consentScript()` ile aynı davranıştır (birlikte güncel tutulur).
 * Meta Pixel'i ayrıca `pixelConsentCommand()` ile `fbq('init')`'ten önce kapılayın.
 */
export function consentBootstrapScript() {
    const K = CONSENT_STORAGE_KEY;
    const E = CONSENT_EVENT;
    return (
        "window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}" +
        `(function(w){var K='${K}';` +
        "gtag('consent','default',{ad_storage:'denied',analytics_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',wait_for_update:500});" +
        "function map(c){var a=c.analytics?'granted':'denied',m=c.marketing?'granted':'denied';return{analytics_storage:a,ad_storage:m,ad_user_data:m,ad_personalization:m};}" +
        "function read(){try{var v=w.localStorage.getItem(K);if(!v)return null;if(v==='granted')return{analytics:true,marketing:true};if(v==='denied')return{analytics:false,marketing:false};var o=JSON.parse(v);return o&&typeof o==='object'?{analytics:!!o.analytics,marketing:!!o.marketing}:null;}catch(e){return null;}}" +
        "var saved=read();if(saved){gtag('consent','update',map(saved));}" +
        "w.AdsConsent={key:K,get:read,hasChoice:function(){return read()!==null;}," +
        "set:function(c){c={analytics:!!(c&&c.analytics),marketing:!!(c&&c.marketing)};var v=c.analytics&&c.marketing?'granted':(!c.analytics&&!c.marketing?'denied':JSON.stringify(c));" +
        "try{w.localStorage.setItem(K,v);}catch(e){}" +
        "gtag('consent','update',map(c));if(typeof w.fbq==='function'){w.fbq('consent',c.marketing?'grant':'revoke');}" +
        `w.dataLayer.push({event:'${E}',cookie_consent:c});return c;},` +
        "acceptAll:function(){return this.set({analytics:true,marketing:true});}," +
        "rejectAll:function(){return this.set({analytics:false,marketing:false});}};" +
        "})(window);"
    );
}

/**
 * Meta Pixel onay kapısı — Pixel betiğinde `fbq('init', …)`'ten HEMEN ÖNCE eklenir.
 * Pazarlama izni yoksa Pixel `revoke` ile başlar; olaylar izin gelene kadar bekletilir.
 */
export function pixelConsentCommand() {
    return "fbq('consent',(window.AdsConsent&&(window.AdsConsent.get()||{}).marketing)?'grant':'revoke');";
}

/** "Kabul Et" — analiz + pazarlama izinli. */
export const acceptAllCookies = () => setConsent({ analytics: true, marketing: true });

/** "Reddet" — yalnızca zorunlu çerezler; site çalışmaya devam eder. */
export const rejectAllCookies = () => setConsent({ analytics: false, marketing: false });
