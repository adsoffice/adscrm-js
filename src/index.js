/**
 * @adsoffice/adscrm — AdsCRM Headless (Delivery) API istemcisi.
 *
 * Salt okunur: içerik, menü, slider, görünüm, dil değişkenleri ve arama.
 * Tek yazma ucu form gönderimidir (public, captcha korumalı).
 * Panel/Management API (yazma, süper admin) bu paketin kapsamı DIŞINDADIR.
 */

export { createClient } from './client.js';

export {
    AdsCrmError,
    AdsCrmNotFoundError,
    AdsCrmValidationError,
    AdsCrmRateLimitError,
    AdsCrmMaintenanceError,
    AdsCrmNetworkError,
    isNotFound,
    isValidationError,
    isRateLimited,
    isMaintenance,
} from './errors.js';

export {
    toSegments,
    joinPath,
    sectionPath,
    itemPath,
    alternatePaths,
    splitLocale,
    resolveRoute,
    toMetadata,
} from './routing.js';

export { toRelations } from './relations.js';

export {
    normalizeRedirectPath,
    sortRedirects,
    matchesRedirect,
    buildRedirectTarget,
    findRedirect,
    isExternalTarget,
    redirectSpecificity,
} from './redirects.js';

export {
    CAPTCHA_PROVIDERS,
    CAPTCHA_SCRIPTS,
    normalizeCaptcha,
    buildSubmitBody,
    fieldChoices,
    optionLabel,
    initialValues,
    validateValues,
    validateFiles,
    toFiles,
    hasFiles,
    toFormData,
    loadCaptchaScript,
} from './forms.js';

export {
    CONSENT_STORAGE_KEY,
    CONSENT_EVENT,
    consentSignals,
    consentBootstrapScript,
    pixelConsentCommand,
    getConsent,
    hasConsentChoice,
    setConsent,
    acceptAllCookies,
    rejectAllCookies,
} from './consent.js';
