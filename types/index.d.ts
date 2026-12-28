/**
 * @adsoffice/adscrm — tip tanımları.
 * Paket saf ESM JavaScript'tir; tipler elle yazılmıştır (derleme adımı yok).
 */

/* ─────────────────────────────────────────────────────────── veri tipleri */

export type Locale = string;

export interface SeoInfo {
    title: string | null;
    description: string | null;
    slug: string;
}

export interface TrackingCodes {
    google_analytics_id: string | null;
    google_tag_manager_id: string | null;
    google_ads_id: string | null;
    google_site_verification: string | null;
    meta_pixel_id: string | null;
    meta_domain_verification: string | null;
    head_html: string | null;
    body_html: string | null;
}

/** Sitenin sosyal medya platform anahtarları (bilinen markalar + yardımcılar). */
export type SocialPlatform =
    | 'facebook' | 'instagram' | 'x' | 'youtube' | 'linkedin' | 'tiktok'
    | 'whatsapp' | 'telegram' | 'pinterest' | 'threads' | 'snapchat' | 'github'
    | 'email' | 'phone' | 'website' | 'custom';

/** `GET /social` kaydı — yalnızca etkin bağlantılar döner. */
export interface SocialLink {
    platform: SocialPlatform | string;
    /** Görünen ad (özel etiket verilmemişse platformun varsayılan adı). */
    label: string;
    url: string;
    /** Panelde özel logo seçildiyse dolu; değilse `platform` ikonunu kullanın. */
    logo_url: string | null;
    /** Platformun marka rengi (hex) — kendi ikonunuzu boyamak için. */
    color: string;
}

export type CookiePosition = 'bottom' | 'top' | 'bottom-left' | 'bottom-right' | 'center';
/** @deprecated Renkler artık `colors` ile gelir. */
export type CookieTheme = 'light' | 'dark';

/** Çerez banner metinleri — istenen dile çözülmüş (eksik alan varsayılana düşer). */
export interface CookieTexts {
    title: string;
    message: string;
    /** "Kabul Et" butonu. */
    accept_label: string;
    /** "Reddet" butonu — Kabul Et kadar görünür olmalıdır (KVKK). */
    reject_label: string;
    /** "Çerez Politikası" bağlantısının metni. */
    policy_label: string;
    /** "Tercihler" butonu (`preferences: true` iken). */
    preferences_label: string;
    /** Tercihler panelinde "Seçimi Kaydet" butonu. */
    save_label: string;
    necessary_label: string;
    necessary_description: string;
    analytics_label: string;
    analytics_description: string;
    marketing_label: string;
    marketing_description: string;
}

/**
 * Bant renkleri. Kabul Et: `button` / `button_text` · Reddet: `reject_button` /
 * `reject_button_text` (panelde ayrı seçilir; seçilmediyse Kabul Et ile aynıdır).
 */
export interface CookieColors {
    bg: string;
    text: string;
    button: string;
    button_text: string;
    reject_button: string;
    reject_button_text: string;
}

export type CookieConsentCategory = 'necessary' | 'analytics' | 'marketing';

/** Ziyaretçinin seçimi (zorunlu çerezler her zaman açıktır). */
export interface CookieConsentChoice {
    analytics: boolean;
    marketing: boolean;
}

/** Onay altyapısı künyesi — tracking `head_html` ile gelen `window.AdsConsent`. */
export interface CookieConsentInfo {
    /** localStorage anahtarı: "cookie_consent" */
    storage_key: string;
    /** Global API adı: "AdsConsent" */
    api: string;
    /** Seçimde dataLayer'a basılan olay: "cookie_consent_update" */
    event: string;
    categories: CookieConsentCategory[];
}

/**
 * `GET /cookie` — çerez onay bandı ayarları (metinler + bağlantı diline çözülmüş).
 * KVKK açık rıza modeli: **Kabul Et** · **Reddet** (eşit görünürlükte) ·
 * `preferences` açıksa **Tercihler** + **Çerez Politikası bağlantısı**.
 * Butonlar `useCookieConsent()` / `acceptAllCookies()` / `rejectAllCookies()` ile bağlanır.
 */
export interface CookieBanner {
    enabled: boolean;
    /** "Tercihler" butonu gösterilsin mi (analiz / pazarlama ayrı seçilir). */
    preferences: boolean;
    position: CookiePosition;
    colors: CookieColors;
    /** @deprecated Eski yanıtlar için; yerine `colors`. */
    theme?: CookieTheme;
    /** Çerez Politikası sayfasının bağlantısı (istenen dile çözülmüş); yoksa null. */
    policy_link: string | null;
    texts: CookieTexts;
    consent: CookieConsentInfo;
}

/** Bakım sayfası metinleri (istenen dile çözülmüş). */
export interface MaintenanceTexts {
    title: string;
    message: string;
}

/**
 * `GET /maintenance` — **yayın şarteli** künyesi. `enabled: true` ise site
 * panelden pasife alınmıştır: içerik uçları 503 döner ve frontend bunun yerine
 * bakım sayfasını çizmelidir.
 */
export interface MaintenanceInfo {
    /** Bakım modu açık mı (site pasif)? */
    enabled: boolean;
    /** `Retry-After` için önerilen bekleme (saniye). */
    retry_after: number;
    texts: MaintenanceTexts;
}

/** `GET /images` kaydı — panelde tanımlanan site görseli (logo, favicon vb.). */
export interface SiteImage {
    /** Dilden bağımsız anahtar: site_logo, site_footer_logo, site_logo_white, favicon, … */
    key: string;
    /** Tanım (görünen ad). */
    label: string;
    /** Görselin adresi (medya kütüphanesi URL'i). */
    url: string;
}

export interface Site {
    name: string;
    domain: string | null;
    locales: Locale[];
    default_locale: Locale;
    tracking: TrackingCodes;
    /** Sosyal medya bağlantıları (yalnızca etkin olanlar). */
    social: SocialLink[];
    /** Çerez politikası banner ayarları (metinler varsayılan dile çözülmüş). */
    cookie: CookieBanner;
    /** Site görselleri (logo, favicon vb.) — { key, label, url }. */
    images: SiteImage[];
    /** Yayın şarteli — `enabled: true` ise site bakım modunda (pasif). */
    maintenance: MaintenanceInfo;
    homepage: { name: string; slug: string; paths: Record<Locale, string> } | null;
}

export interface LocaleInfo {
    code: Locale;
    /** Dilin kendi dilindeki adı: Türkçe, English, Русский… */
    name: string;
    is_default: boolean;
    is_current: boolean;
    /** URL öneki — varsayılan dilde boş string, diğerlerinde `/en`. */
    prefix: string;
    /** O dilin ana sayfa yolu: `/` · `/en`. */
    home_path: string;
}

export interface LocalesResponse {
    locales: Locale[];
    default: Locale;
    /** `?locale=` ile çözülen dil (geçersizse varsayılana düşer). */
    current: Locale;
    items: LocaleInfo[];
}

export interface Tracking {
    codes: TrackingCodes;
    /**
     * Çerez bandı açıksa true: `head_html` Consent Mode v2 "denied" varsayılanı +
     * `window.AdsConsent` ile başlar, Meta Pixel onaya kadar `revoke` bekler.
     * `head_html` SUNUCUDA `<head>`'e basılmalıdır.
     */
    consent_mode: boolean;
    head_html: string;
    body_html: string;
}

export type FieldType =
    | 'text' | 'textarea' | 'richtext' | 'number' | 'boolean' | 'date' | 'datetime'
    | 'select' | 'multiselect' | 'image' | 'gallery' | 'file' | 'relation'
    | 'slug' | 'color' | 'json' | 'category';

export interface FieldDefinition {
    id: number;
    /**
     * item = alt sayfa alanı · page = bölümün kendi sayfasının alanı ·
     * category = bu bölümün kategorilerinde görünen ek alan (`cms.categories()` yanıtına eklenir).
     */
    group: 'item' | 'page' | 'category';
    name: string;
    slug: string;
    type: FieldType;
}

export interface ContentType {
    id: number;
    name: string;
    slug: string;
    path: string;
    paths: Record<Locale, string>;
    is_collection: boolean;
    is_homepage: boolean;
    icon: string | null;
    translations: Record<Locale, { name: string; slug: string }> | null;
    fields: FieldDefinition[];
    /** Bu bölümde kategoriler açık mı. */
    categories_enabled?: boolean;
    /** Dile göre kategori URL öneki: `{ tr: 'kategoriler', en: 'categories' }` (kapalıysa null). */
    category_prefixes?: Record<Locale, string> | null;
}

export type LinkKind = 'section' | 'page' | 'category';

/** `GET /urls` kaydı — bir hedefin tüm dillerdeki adresi. */
export interface SiteUrl {
    /** Dilden bağımsız kimlik: `s:12` (bölüm) · `p:101` (sayfa) · `c:3` (kategori). */
    ref: string;
    kind: LinkKind;
    /** Bağlı olduğu bölümün varsayılan dildeki slug'ı. */
    section: string;
    /** Panelde görünen grup adı (kategorilerde `… · Kategoriler`). */
    group: string;
    /** Dil kodu → URL. Varsayılan dil öneksiz, diğerleri `/en` önekli. */
    urls: Record<Locale, string>;
    /** Dil kodu → görünen ad. */
    labels: Record<Locale, string>;
    /** Yalnızca `page` kayıtlarında. */
    status?: ContentItem['status'];
    /** Yalnızca `section` kayıtlarında. */
    is_homepage?: boolean;
    is_collection?: boolean;
    published_at?: string | null;
    updated_at?: string | null;
}

/** `?flat=1` biçimi — dil başına bir satır. */
export interface SiteUrlFlat {
    ref: string;
    url: string;
    label: string;
    group: string;
    locale: Locale;
    kind: LinkKind;
}

export interface UrlsResponse<T = SiteUrl> {
    data: T[];
    meta: {
        locales: Locale[];
        default_locale: Locale;
        total: number;
        /** `limit` aşıldıysa liste kesilmiştir. */
        truncated: boolean;
    };
}

/** Dinamik segment biçimi: `{slug}` · `[slug]` · `:slug` · `(slug)`. */
export type RouteStyle = 'brace' | 'next' | 'colon' | 'paren';

/** Bir bölümün tek bir dildeki yolları. */
export interface SectionRoutePaths {
    name: string;
    slug: string;
    /** Bölümün **sabit** yolu — kalıp değil: `/projeler` · `/en/projects`. */
    section: string;
    /** Detay sayfası kalıbı. Tekil (koleksiyon olmayan) bölümlerde `null`. */
    page: string | null;
    /** Kategori listesi kalıbı. Kategoriler kapalıysa `null`. */
    category: string | null;
    category_prefix: string | null;
}

/** `GET /routes` → `data.sections[]`. */
export interface SectionRoutes {
    /** `/urls` ile aynı kimlik: `s:12`. */
    ref: string;
    id: number;
    /** Varsayılan dildeki ad ve slug. */
    name: string;
    slug: string;
    is_homepage: boolean;
    is_collection: boolean;
    categories_enabled: boolean;
    /** Bölümün kendi (is_index) sayfası oluşturulmuş mu. */
    has_index_page: boolean;
    /** Yayındaki alt sayfa sayısı — somut adresler için `urls()`. */
    page_count: number;
    /** Dil kodu → o dildeki yollar. */
    locales: Record<Locale, SectionRoutePaths>;
}

/** `GET /routes` → `data.routes[]` (düz liste: dil × tür başına bir satır). */
export interface SiteRoute {
    kind: LinkKind;
    locale: Locale;
    ref: string;
    /** Bağlı olduğu bölümün varsayılan dildeki slug'ı. */
    section: string;
    /** `/projeler` · `/projeler/{slug}` · `/en/projects/categories/{slug}` */
    path: string;
    /** Kalıptaki değişken adları — şimdilik `['slug']` ya da boş. */
    params: string[];
    is_dynamic: boolean;
}

export interface RoutesResponse {
    data: {
        locales: Locale[];
        default_locale: Locale;
        /** Dil kodu → ana sayfa yolu (`/`, `/en`). */
        homepage: Record<Locale, string>;
        sections: SectionRoutes[];
        routes: SiteRoute[];
    };
    meta: {
        locales: Locale[];
        default_locale: Locale;
        /** Kullanılan biçim (tanınmayan değer `brace`'e düşer). */
        style: RouteStyle;
        styles: RouteStyle[];
        sections: number;
        total: number;
    };
}

export interface RoutesOptions extends RequestOptions {
    /** Dinamik segment biçimi (öntanımlı `brace`). */
    style?: RouteStyle;
    /** Düz `routes` listesini süzer. */
    kind?: LinkKind | LinkKind[] | string;
    /** Yalnızca bir bölüm (herhangi bir dildeki slug). `homepage`'i etkilemez. */
    type?: string;
}

export interface UrlsOptions extends RequestOptions {
    kind?: LinkKind | LinkKind[] | string;
    /** Yalnızca bir bölüm (herhangi bir dildeki slug). */
    type?: string;
    /** Bölüm başına alt sayfa üst sınırı (öntanımlı 2000). */
    limit?: number;
    /** Dil başına bir satır döndürür. */
    flat?: boolean;
}

export interface GalleryValue {
    id: number;
    name: string;
    slug: string;
    images: Array<{ id: number; url: string; alt: string | null }>;
}

export interface CategoryValue {
    id: number;
    name: string;
    slug: string;
    parent_id: number | null;
}

/**
 * Sayfa hedefli `relation` değeri — ilişkili sayfanın künyesi. `type` + `slug`
 * ile ilişkili içerik `cms.item(type, slug)` ile çekilebilir.
 */
export interface ItemRelationValue {
    id: number;
    /** Hedef türü. Eski panel sürümleri göndermez; yoksa sayfa ilişkisidir. */
    kind?: 'item';
    slug: string;
    /** İlişkili sayfanın bağlı olduğu bölümün slug'ı. */
    type: string | null;
    /** İlişkili sayfanın başlığı (ilk metin alanı). */
    title: string | null;
}

/**
 * Kategori hedefli `relation` değeri — istenen dile çözülmüş kategori künyesi.
 * `path` doğrudan bağlantı olarak kullanılabilir; ek kategori alanları için
 * `cms.category(slug, { type })`.
 */
export interface CategoryRelationValue {
    id: number;
    kind: 'category';
    slug: string;
    /** Kategori adı. */
    title: string;
    /** Kategorinin bağlı olduğu bölümün slug'ı (bölüme bağlı değilse null). */
    type: string | null;
    /** Public kategori yolu: `/cozumler/kategoriler/yapay-zeka` (bölüme bağlı değilse null). */
    path: string | null;
    description: string | null;
    image: string | null;
}

/**
 * `relation` alanının değeri. Alan panelde bir sitemap bölümüne (sayfa) ya da
 * kategorilere bağlanır; hangisi olduğu `kind` ile ayırt edilir. İlişki yoksa,
 * hedef silinmişse ya da kategorinin bölümünde kategoriler kapalıysa `null`.
 * Alanda "Çoklu seçim" açıksa değer `MultiRelationValue` olur.
 */
export type RelationValue = ItemRelationValue | CategoryRelationValue;

/**
 * Çoklu seçimli `relation` alanının değeri (`config.multiple: true`): künyeler
 * seçim sırasıyla gelir, silinmiş/gizli kayıtlar düşer; seçim yoksa `[]`.
 */
export type MultiRelationValue = RelationValue[];

export type FieldValue =
    | string | number | boolean | null
    | string[] | GalleryValue | CategoryValue[] | RelationValue | MultiRelationValue
    | Record<string, unknown> | unknown[];

/**
 * Kayda özgü serbest özel alan — şema alanlarından bağımsız, çok dilli.
 * Delivery yanıtında `label`/`value` istenen (`?locale=`) dile çözülmüş string'tir
 * (o dilde değer yoksa ilk dolu değere düşer).
 */
export interface CustomField {
    /** Dilden bağımsız kimlik (API anahtarı). */
    key: string;
    /** İstenen dile çözülmüş etiket (tanım). */
    label: string;
    /** İstenen dile çözülmüş değer. */
    value: string;
}

/** İçerik kaydı: sabit alanlar + alan slug'ları → değer. */
export interface ContentItem {
    id: number;
    slug: string;
    status: 'published' | 'draft' | 'scheduled' | 'archived';
    order: number | null;
    published_at: string | null;
    seo: SeoInfo;
    /** Kayda özel serbest alanlar (sıralı) — ör. proje istatistikleri. */
    custom_fields: CustomField[];
    [field: string]: FieldValue | SeoInfo | CustomField[] | undefined;
}

export interface ListResponse<T = ContentItem> {
    data: T[];
    /** Bölümün kendi sayfası (tekil sayfada içerik burada). */
    page: ContentItem | null;
    meta: { total: number; page: number; last_page: number; per_page: number };
}

export interface SearchResponse {
    data: Array<ContentItem & { _type: { name: string; slug: string } }>;
    meta: { query: string; total: number };
}

/**
 * Dile çözülmüş kategori. Standart alanların yanında, bölümde tanımlı ek
 * kategori alanları `alan_slug → değer` olarak aynı nesnede gelir.
 */
export interface Category {
    id: number;
    parent_id: number | null;
    name: string;
    slug: string;
    /** Standart açıklama (istenen dile çözülür). */
    description: string | null;
    /** Standart görsel adresi (medya kütüphanesinden; tüm dillerde ortak). */
    image: string | null;
    /** Bağlı olduğu bölümün, istenen dildeki slug'ı. */
    type: string;
    /** Kategorinin public yolu: `/hizmetler/kategoriler/tadilat`. */
    path: string;
    /** Bölümde tanımlı ek alanlar (metin alanları dile göre, görsel/galeri ortak). */
    [field: string]: unknown;
}

/** `categoryTree()` çıktısı — alt kategoriler `children` altında. */
export interface CategoryNode extends Category {
    children: CategoryNode[];
}

export interface CategoriesOptions extends RequestOptions {
    /** Yalnızca bir bölümün kategorileri (bölümün herhangi bir dildeki slug'ı). */
    type?: string;
}

export interface MenuItem {
    id: number;
    label: string;
    url: string;
    /** Öğeye bağlanan görselin adresi (medya kütüphanesinden); görsel yoksa null. */
    image_url: string | null;
    target: '_self' | '_blank';
    children: MenuItem[];
}

export interface Menu {
    id: number;
    name: string;
    slug: string;
    items: MenuItem[];
}

/** `menus/tree` yanıtındaki menü — `locales: 'all'` isteğinde `items_by_locale` gelir. */
export interface MenuTreeEntry {
    id: number;
    name: string;
    slug: string;
    items?: MenuItem[];
    items_by_locale?: Record<Locale, MenuItem[]>;
}

export interface MenuTreeResponse {
    data: MenuTreeEntry[];
    meta: {
        locale?: Locale;
        locales?: Locale[];
        default_locale: Locale;
        total: number;
    };
}

export interface Slide {
    id: number;
    type: 'image' | 'video';
    media_url: string;
    poster_url: string | null;
    title: string | null;
    subtitle: string | null;
    link: string | null;
    [extra: string]: unknown;
}

export interface Slider {
    name: string;
    slug: string;
    settings: Record<string, unknown>;
    slides: Slide[];
}

export type ViewBlockType = 'slider' | 'content_list' | 'category_items' | 'page' | 'item' | 'form' | 'menu';

export interface ViewBlock {
    key: string;
    type: ViewBlockType;
    label: string;
    data: unknown;
}

export interface View {
    name: string;
    slug: string;
    blocks: ViewBlock[];
    strings?: Record<string, string>;
}

export type StringMap = Record<string, string>;
export type StringMatrix = Record<string, Record<Locale, string>>;

/* ────────────────────────────────────────────────────────────── formlar */

export type CaptchaProvider = 'honeypot' | 'math' | 'recaptcha' | 'turnstile';

export interface FormChoice {
    /** Gönderilecek kanonik değer — her dilde aynı. */
    value: string;
    /** Kullanıcıya gösterilecek metin (istenen dilde). */
    label: string;
}

export interface FormField {
    name: string;
    /** İstenen dilde. */
    label: string;
    type: string;
    required?: boolean;
    /** Açılır liste değerleri — **kanonik**, dilden bağımsız. */
    options?: string[];
    /** `options` ile aynı sıradaki, istenen dildeki etiketler. */
    option_labels?: string[];
    /** `useAdsForm` tarafından eklenir: `options` + `option_labels` çiftleri. */
    choices?: FormChoice[];
    placeholder?: string;
    default?: unknown;

    /* ── Yalnızca `type: 'file'` ── */
    /** İzin verilen uzantılar (noktasız): `['pdf', 'jpg', 'jpeg']`. */
    extensions?: string[];
    /** `<input type="file" accept>` için hazır değer: `.pdf,.jpg,.jpeg`. */
    accept?: string;
    /** Dosya başına üst sınır (MB). */
    max_size_mb?: number;
    /** Dosya başına üst sınır (bayt) — sunucunun gerçekte uyguladığı. */
    max_size?: number;
    multiple?: boolean;
    max_files?: number;
}

export interface FormSchema {
    name: string;
    slug: string;
    description: string | null;
    /** Şemanın çözüldüğü dil (istenen dil sitede etkin değilse varsayılan). */
    locale?: Locale;
    fields: FormField[];
    /** Dosya alanı olan formlarda tek gönderimin toplam dosya sınırı (bayt). */
    max_total_size?: number;
    captcha: {
        enabled: boolean;
        provider: CaptchaProvider;
        site_key: string | null;
        honeypot_field: string;
    };
}

export interface CaptchaChallenge {
    enabled: boolean;
    provider: CaptchaProvider;
    /** math: "3 + 4" */
    question?: string;
    /** math: imzalı token */
    token?: string;
    /** math: unix zaman damgası */
    expires_at?: number;
    /** recaptcha/turnstile */
    site_key?: string;
    /** honeypot alan adı */
    field?: string;
}

export interface SubmitResult {
    message: string;
    id: number;
}

export interface CaptchaPayload {
    provider?: CaptchaProvider;
    token?: string;
    answer?: string | number;
    expiresAt?: number;
    field?: string;
    honeypotField?: string;
}

/* ───────────────────────────────────────────────────────── istemci */

export interface RequestOptions {
    /** Bu çağrı için dil (istemci varsayılanını ezer). */
    locale?: Locale | null;
    /** Next.js ISR süresi (sn). `0` → önbelleklenmez. */
    revalidate?: number | false;
    /** Next.js cache etiketleri. */
    tags?: string[];
    cache?: RequestCache;
    signal?: AbortSignal;
    headers?: Record<string, string>;
    /** Ek sorgu parametreleri. */
    query?: Record<string, string | number | boolean | undefined>;
    /** Zaman aşımı (ms); istemci ayarını ezer. Dosyalı form gönderiminde öntanımlı 120000. */
    timeout?: number;
    retries?: number;
}

export interface ClientOptions {
    /** `https://crm.adsoffice.net` ya da tam delivery adresi. */
    baseUrl: string;
    /** Sitenin Delivery API tokenı (Panel → Ayarlar → API). */
    token?: string;
    /** Varsayılan dil; verilmezse sunucunun varsayılanı kullanılır. */
    locale?: Locale;
    /**
     * Bakım modu önizleme anahtarı (Panel → Ayarlar → Site Durumu). Verilirse her
     * isteğe `?preview=` olarak eklenir ve site pasifken de içerik döner.
     */
    previewKey?: string;
    /** Tüm GET istekleri için varsayılan ISR süresi (sn). */
    revalidate?: number | false;
    /** Tüm GET istekleri için varsayılan cache etiketleri. */
    tags?: string[];
    /** Zaman aşımı (ms), varsayılan 15000. */
    timeout?: number;
    /** GET yeniden deneme sayısı, varsayılan 2. */
    retries?: number;
    retryDelay?: number;
    headers?: Record<string, string>;
    fetch?: typeof fetch;
}

export type RouteKind = 'home' | 'section' | 'item' | 'notFound';

export interface RouteMatch {
    kind: RouteKind;
    locale: Locale;
    prefixed: boolean;
    type: ContentType | null;
    itemSlug: string | null;
    segments: string[];
    site?: Site;
}

export interface ResolvedPage extends RouteMatch {
    /** `item` → tek kayıt · `section`/`home` → liste. */
    data: ContentItem | ContentItem[] | null;
    page: ContentItem | null;
    meta: ListResponse['meta'] | null;
    seo: SeoInfo | null;
}

export interface AdsCrmClient {
    readonly config: Required<Pick<ClientOptions, 'baseUrl'>> & ClientOptions & { base: string };

    withLocale(locale: Locale): AdsCrmClient;
    clearMemo(): void;
    raw<T = unknown>(path: string, options?: RequestOptions & { method?: string; body?: unknown }): Promise<T>;

    site(options?: RequestOptions): Promise<Site>;
    /** Etkin diller + varsayılan dil (dil seçici / hreflang). */
    locales(options?: RequestOptions): Promise<LocalesResponse>;
    /** Yalnızca varsayılan dil kodu. */
    defaultLocale(options?: RequestOptions): Promise<Locale>;
    tracking(options?: RequestOptions): Promise<Tracking>;
    /** Sosyal medya bağlantıları (yalnızca etkin olanlar; footer için hazır). */
    social(options?: RequestOptions): Promise<SocialLink[]>;
    /** Çerez politikası banner ayarları; metinler istenen dile çözülür. */
    cookie(options?: RequestOptions): Promise<CookieBanner>;
    /**
     * Yayın şarteli künyesi — site pasifse `enabled: true` ve bakım metinleri.
     * Bu uç bakım modunda da açıktır.
     */
    maintenance(options?: RequestOptions): Promise<MaintenanceInfo>;
    /** Site yayında mı? (bakım modu kapalıysa `true`). */
    isLive(options?: RequestOptions): Promise<boolean>;
    /**
     * Bir çağrıyı bakım moduna karşı korur: site pasifse hata fırlatmak yerine
     * `{ ok: false, maintenance }` döner.
     */
    guard<T>(factory: () => Promise<T>): Promise<{ ok: true; data: T; maintenance: null } | { ok: false; data: null; maintenance: MaintenanceInfo }>;
    /** Site görselleri (logo, favicon vb.) — { key, label, url }. */
    images(options?: RequestOptions): Promise<SiteImage[]>;
    /** Aynı veri, `key → url` haritası olarak. */
    imageMap(options?: RequestOptions): Promise<Record<string, string>>;

    contentTypes(options?: RequestOptions): Promise<ContentType[]>;
    contentType(slug: string, options?: RequestOptions): Promise<ContentType | null>;

    /** Sitenin tüm public adresleri, her dilde (sitemap.xml / hreflang). */
    urls(options?: UrlsOptions & { flat?: false }): Promise<UrlsResponse<SiteUrl>>;
    urls(options: UrlsOptions & { flat: true }): Promise<UrlsResponse<SiteUrlFlat>>;
    /** Aynı veri, `ref → kayıt` haritası olarak. */
    urlMap(options?: UrlsOptions): Promise<Record<string, SiteUrl>>;

    /** Sitenin adres **yapısı**: bölüm yolları + detay/kategori kalıpları, her dilde. */
    routes(options?: RoutesOptions): Promise<RoutesResponse>;
    /** Aynı veri, `yol → satır` haritası olarak. */
    routeMap(options?: RoutesOptions): Promise<Record<string, SiteRoute>>;
    /** Yalnızca dinamik kalıplar (detay + kategori). */
    dynamicRoutes(options?: RoutesOptions): Promise<SiteRoute[]>;

    list(typeSlug: string, options?: RequestOptions & { page?: number; limit?: number }): Promise<ListResponse>;
    item(typeSlug: string, itemSlug: string, options?: RequestOptions): Promise<ContentItem>;
    page(typeSlug: string, options?: RequestOptions): Promise<ContentItem | null>;
    homepage(options?: RequestOptions & { limit?: number }): Promise<ListResponse>;
    allItems(typeSlug: string, options?: RequestOptions & { limit?: number; max?: number }): Promise<ContentItem[]>;
    search(q: string, options?: RequestOptions & { limit?: number }): Promise<SearchResponse>;

    /** Kategorileri açık bölümlerin kategorileri, dile çözülmüş (+ ek alanlar). */
    categories(options?: CategoriesOptions): Promise<Category[]>;
    /** Aynı veri, `slug → kategori` haritası olarak. */
    categoryMap(options?: CategoriesOptions): Promise<Record<string, Category>>;
    /** Kategoriler ağaç olarak (`children`); yalnızca kökler döner. */
    categoryTree(options?: CategoriesOptions): Promise<CategoryNode[]>;
    /** Tek kategori — slug ile; bulunamazsa `null`. */
    category(slug: string, options?: CategoriesOptions): Promise<Category | null>;

    menus(options?: RequestOptions): Promise<Array<{ id: number; name: string; slug: string }>>;
    /** Tüm menüler + ağaçları tek istekte. `locales: 'all'` → `items_by_locale`. */
    menuTree(options?: RequestOptions & { locales?: 'all' }): Promise<MenuTreeResponse>;
    /** Aynı veri, `slug → menü` haritası olarak. */
    menuMap(options?: RequestOptions & { locales?: 'all' }): Promise<Record<string, MenuTreeEntry>>;
    /** Tek menü — slug ya da id ile. */
    menu(slugOrId: string | number, options?: RequestOptions): Promise<Menu>;
    sliders(options?: RequestOptions): Promise<Array<{ id: number; name: string; slug: string }>>;
    slider(slug: string, options?: RequestOptions): Promise<Slider>;

    view(slug: string, options?: RequestOptions): Promise<View>;
    blocks(slug: string, options?: RequestOptions): Promise<Record<string, unknown>>;

    strings(options?: RequestOptions & { keys?: string[] | string; group?: string; locales?: 'all' }): Promise<StringMap | StringMatrix>;
    string(key: string, options?: RequestOptions): Promise<string>;
    viewStrings(slug: string, options?: RequestOptions & { locales?: 'all' }): Promise<StringMap | StringMatrix>;

    form(slug: string, options?: RequestOptions): Promise<FormSchema>;
    formCaptcha(slug: string, options?: RequestOptions): Promise<CaptchaChallenge>;
    submitForm(
        slug: string,
        /** Dosya içeren değerler ya da hazır `FormData` multipart olarak gider. */
        values: Record<string, unknown> | FormData,
        options?: RequestOptions & { captcha?: CaptchaPayload; honeypot?: string },
    ): Promise<SubmitResult>;

    /** Yayındaki yönlendirme kuralları — eşleşme gücüne göre sıralı. */
    redirects(options?: RequestOptions): Promise<RedirectRule[]>;
    /** Kuralları yerelde eşleştirir (middleware) — tıklama saymaz. */
    matchRedirect(
        path: string,
        options?: RequestOptions & { missing?: boolean; rules?: RedirectRule[] },
    ): Promise<RedirectMatch | null>;
    /** Adresi sunucuda çözer: tıklama sayar, `missing` ile 404 günlüğüne yazar. */
    resolveRedirect(
        path: string,
        options?: RequestOptions & { missing?: boolean; query?: string },
    ): Promise<ResolvedRedirect | null>;

    route(path: string | string[]): Promise<RouteMatch>;
    resolve(path: string | string[], options?: RequestOptions & { limit?: number }): Promise<ResolvedPage>;

    path(type: ContentType, locale?: Locale): string;
    itemPath(type: ContentType, item: ContentItem | string, locale?: Locale): string;
    alternates(type: ContentType, item?: ContentItem): Promise<Record<Locale, string>>;
    segments(path: string | string[]): string[];
}

export function createClient(options: ClientOptions): AdsCrmClient;

/* ───────────────────────────────────────────────────────────── hatalar */

export class AdsCrmError extends Error {
    status: number;
    url: string;
    body: unknown;
    constructor(message: string, meta?: { status?: number; url?: string; body?: unknown; cause?: unknown });
}
export class AdsCrmNotFoundError extends AdsCrmError {}
export class AdsCrmValidationError extends AdsCrmError {
    errors: Record<string, string[]>;
    fieldError(field: string): string | undefined;
    fieldErrors(): Record<string, string>;
}
export class AdsCrmRateLimitError extends AdsCrmError {
    retryAfter: number | null;
}
/** 503 — site bakım modunda (yayın şarteli kapalı). */
export class AdsCrmMaintenanceError extends AdsCrmError {
    maintenance: MaintenanceInfo | null;
    retryAfter: number | null;
    readonly texts: MaintenanceTexts | null;
}
export class AdsCrmNetworkError extends AdsCrmError {}

export function isNotFound(error: unknown): boolean;
export function isValidationError(error: unknown): boolean;
export function isRateLimited(error: unknown): boolean;
/** Site bakım modunda mı? Bakım sayfasını göstermeden önce kullanın. */
export function isMaintenance(error: unknown): boolean;

/* ─────────────────────────────────────────────────────── yönlendirmeler */

export type RedirectMatchType = 'exact' | 'prefix' | 'wildcard' | 'regex';

/** Panelde tanımlı bir yönlendirme kuralı (`GET /links` satırı). */
export interface RedirectRule {
    /** Kaynak adres, olduğu gibi: "/blog/eski-yazi.php?id=12" · "/urunler/*" */
    source: string;
    match: RedirectMatchType;
    type: 'external' | 'internal';
    /** Hedef. Joker/regex kurallarında `$1`, `$2` yakalamaları geçebilir. */
    target: string;
    status: 301 | 302 | 307 | 308;
    /** true ise kural yalnızca sayfa 404 verdiğinde uygulanır. */
    only_when_missing: boolean;
    /** Gelen sorgu parametreleri hedefe taşınır. */
    keep_query: boolean;
    /** Önek/joker eşleşmesinde kalan yol hedefin sonuna eklenir. */
    append_remainder: boolean;
    code: string;
    short_url: string;
}

/** Yerel eşleşme sonucu (`matchRedirect` / `findRedirect`). */
export interface RedirectMatch {
    rule: RedirectRule;
    source: string;
    /** Gidilecek adres — yakalamalar yerleştirilmiş, sorgu taşınmış hali. */
    target: string;
    type: 'external' | 'internal';
    status: number;
}

/** Sunucu çözümü (`resolveRedirect`) — panel tıklamayı sayar. */
export interface ResolvedRedirect {
    source: string;
    match: RedirectMatchType;
    type: 'external' | 'internal';
    target: string;
    status: number;
}

/** İstek yolunu karşılaştırılabilir hale getirir (sorgu korunur). */
export function normalizeRedirectPath(value: string): string;
/** Kuralları eşleşme gücüne göre sıralar (sunucu zaten sıralı verir). */
export function sortRedirects(rules: RedirectRule[]): RedirectRule[];
/** Kural bu yola uyuyor mu? Uyuyorsa yakalamalar + kalan yol. */
export function matchesRedirect(
    rule: RedirectRule,
    path: string,
    query?: string,
): { captures: string[]; remainder: string } | null;
/** Hedefi kurar ($1…$9, kalan yol, sorgu taşıma, döngü koruması). */
export function buildRedirectTarget(
    rule: RedirectRule,
    captures?: string[],
    remainder?: string,
    query?: string,
): string | null;
/** İlk uyan kuralı bulur ve hedefi üretir. */
export function findRedirect(
    rules: RedirectRule[],
    path: string,
    options?: { missing?: boolean },
): RedirectMatch | null;
export function isExternalTarget(url: string): boolean;
export function redirectSpecificity(rule: RedirectRule): number;

/* ──────────────────────────────────────────────────── yol yardımcıları */

export function toSegments(path: string | string[]): string[];
export function joinPath(...parts: Array<string | string[]>): string;
export function sectionPath(type: ContentType, locale: Locale): string;
export function itemPath(type: ContentType, item: ContentItem | string, locale: Locale): string;
export function alternatePaths(type: ContentType, locales: Locale[], item?: ContentItem): Record<Locale, string>;
export function splitLocale(path: string | string[], site: Site): { locale: Locale; rest: string[]; prefixed: boolean };
export function resolveRoute(path: string | string[], context: { site: Site; types: ContentType[] }): RouteMatch;

export interface MetadataOptions {
    siteName?: string;
    url?: string;
    image?: string;
    locale?: Locale;
    alternates?: Record<string, string>;
    titleTemplate?: string;
    title?: string;
    description?: string;
    type?: string;
}

/** İlişki değerini her zaman diziye çevirir (tekil → `[künye]`, çoklu → aynen, boş → `[]`). */
export function toRelations<T extends RelationValue = RelationValue>(value: T | T[] | null | undefined): T[];
export function toMetadata(entity: { seo?: SeoInfo } | null, options?: MetadataOptions): Record<string, unknown>;

/* ─────────────────────────────────────────────────────── form yardımcıları */

export const CAPTCHA_PROVIDERS: CaptchaProvider[];
export const CAPTCHA_SCRIPTS: Record<string, string>;

export function normalizeCaptcha(schema: FormSchema | null): {
    enabled: boolean;
    provider: CaptchaProvider;
    siteKey: string | null;
    honeypotField: string;
};
export function buildSubmitBody(
    values: Record<string, unknown>,
    options?: { captcha?: CaptchaPayload; honeypot?: string },
): Record<string, unknown>;
/** Açılır liste seçenekleri `{ value, label }` çiftleri olarak (çok dilli formlar). */
export function fieldChoices(field: FormField | null | undefined): FormChoice[];
/** Kanonik değerin görünen etiketi; eşleşme yoksa değerin kendisi. */
export function optionLabel(field: FormField | null | undefined, value: unknown): string;
export function initialValues(schema: FormSchema | null): Record<string, unknown>;
export function validateValues(schema: FormSchema | null, values: Record<string, unknown>): Record<string, string>;
/** Dosya alanını şemadaki kurallarla denetler; sorun yoksa `null`. */
export function validateFiles(field: FormField, value: unknown): string | null;
/** File · File[] · FileList · boş → dosya dizisi. */
export function toFiles(value: unknown): Blob[];
export function hasFiles(values: Record<string, unknown>): boolean;
/** `buildSubmitBody()` çıktısını multipart gövdeye çevirir (`data[ad]`, kökte captcha). */
export function toFormData(body: Record<string, unknown>): FormData;
export function loadCaptchaScript(provider: CaptchaProvider): Promise<unknown>;

/* ── Çerez onayı (tarayıcı) ─────────────────────────────────────── */

export const CONSENT_STORAGE_KEY: 'cookie_consent';
export const CONSENT_EVENT: 'cookie_consent_update';
/** Seçimi Consent Mode v2 sinyallerine çevirir. */
export function consentSignals(choice: Partial<CookieConsentChoice> | null): {
    analytics_storage: 'granted' | 'denied';
    ad_storage: 'granted' | 'denied';
    ad_user_data: 'granted' | 'denied';
    ad_personalization: 'granted' | 'denied';
};
/**
 * Onay başlangıç betiği (Consent Mode v2 "denied" + kayıtlı seçim + window.AdsConsent).
 * İzleme kodlarını ham ID'lerden kendisi kuran projeler, çerez bandı açıkken bunu
 * `<head>`'e gtag/GTM/Pixel'den ÖNCE satır içi `<script>` olarak basar.
 */
export function consentBootstrapScript(): string;
/** `fbq('init')`'ten hemen önce eklenecek Pixel onay komutu (izin yoksa revoke). */
export function pixelConsentCommand(): string;
/** Kayıtlı seçim; yoksa (veya sunucuda) null. */
export function getConsent(): CookieConsentChoice | null;
export function hasConsentChoice(): boolean;
/** Seçimi kaydeder, gtag + fbq'yu günceller, dataLayer'a olay basar. */
export function setConsent(choice: Partial<CookieConsentChoice>): CookieConsentChoice | null;
/** "Kabul Et" */
export function acceptAllCookies(): CookieConsentChoice | null;
/** "Reddet" */
export function rejectAllCookies(): CookieConsentChoice | null;

declare global {
    interface Window {
        /** Tracking `head_html` ile gelen onay API'si (çerez bandı açıksa). */
        AdsConsent?: {
            key: string;
            get(): CookieConsentChoice | null;
            hasChoice(): boolean;
            set(choice: Partial<CookieConsentChoice>): CookieConsentChoice;
            acceptAll(): CookieConsentChoice;
            rejectAll(): CookieConsentChoice;
        };
    }
}
