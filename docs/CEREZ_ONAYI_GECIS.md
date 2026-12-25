# Çerez Onayı (KVKK) — Mevcut Projeleri Güncelleme Tarifi

> **Kime:** AdsCRM'e bağlı Next.js sitelerini güncelleyen yazılımcılar.
> **Nasıl kullanılır:** Projeyi kod asistanınızla açın ve şunu yazın:
> *"`node_modules/@adsoffice/adscrm/docs/CEREZ_ONAYI_GECIS.md` dosyasındaki tarifi
> bu projeye uygula."* (Paket güncellendikten sonra dosya orada olur; olmazsa bu
> dosyanın içeriğini yapıştırın.)
>
> Referans uygulama: **adsoffice** projesi (`components/layout/CookieConsent.tsx`,
> `components/layout/Tracking.tsx`, `components/layout/SiteShell.tsx`,
> `lib/content/tracking.ts`, `lib/content/cookie.ts`).

---

## Neden?

Eski çerez bandı KVKK'ya uygun değildi:

1. Metin "devam ederek kabul etmiş sayılırsınız" diyordu (örtülü onay). KVKK **açık
   rıza** ister: ziyaretçinin bilerek "Kabul Et"e basması gerekir.
2. **Reddet** butonu yoktu. Reddet, Kabul Et **kadar görünür** olmalı ve reddedince
   site çalışmaya devam etmeli.
3. Bant izleme kodlarına bağlı değildi: GA, GTM ve Meta Pixel, butona basılmadan
   sayfa açılır açılmaz çalışıyordu.

AdsCRM ve `@adsoffice/adscrm` buna göre güncellendi. Panelde çerez bandı açıksa:

- `cms.cookie()` → `texts.reject_label` (+ isteğe bağlı tercih metinleri) döner.
- `cms.tracking()` → `consent_mode: true` döner. `head_html` en başta Google Consent
  Mode v2 "denied" varsayılanını ve `window.AdsConsent` API'sini taşır.
- Seçim `localStorage.cookie_consent`'e yazılır (`"granted"` / `"denied"` /
  `{"analytics":…,"marketing":…}`) ve dataLayer'a `cookie_consent_update` olayı basılır.

> ⚠️ **Acil:** Panel güncellendiği andan itibaren `head_html` kullanan sitelerde
> izleme kodları "reddedildi" başlar. Bant güncellenmezse ziyaretçi Kabul'e bassa
> bile izin **hiç verilmez** (eski bant yeni sisteme haber vermez). Siteleri hemen
> güncelleyin.

---

## Kurallar (değişmez)

- **Tasarıma dokunulmaz** (projenin entegrasyon rehberi §2). Tek DOM eklemesi **Reddet
  butonudur**: Kabul Et butonunun **birebir aynı** sınıflarıyla, hemen yanına eklenir.
  Yalnızca renkleri panelden ayrı gelir (`colors.reject_button` / `reject_button_text`),
  bunlar da inline `style` ile bağlanır. Site stillerine yeni CSS yazılmaz (Tercihler paneli hariç, o da yalnızca bandın kendi modülüne).
- Yeni bağımlılık eklenmez; yalnızca `@adsoffice/adscrm` güncellenir.
- "Tercihler" paneli (analiz/reklam ayrı seçim) **kurulur**, ama yalnızca panelde
  `preferences` açıkken görünür. Kurulumu Adım 4.5'tedir; yeni stiller yalnızca bandın
  kendi bileşen stiline (örn. `CookieConsent.module.scss`) yazılır, site stillerine dokunulmaz.
- Kod yorumları ve commit mesajı Türkçe; faz başına tek commit.

---

## Adım 1 — Paketi güncelle

```bash
npm i github:adsoffice/adscrm-js
npm ls @adsoffice/adscrm          # en son commit görünmeli
```

`package-lock.json` **mutlaka commit'lenir**: Docker `npm ci` ile lock'taki commit'i kurar.
Paketin şu dışa aktarımları içerdiğini doğrula: `consentBootstrapScript`,
`pixelConsentCommand`, `acceptAllCookies`, `rejectAllCookies`, `hasConsentChoice`.

## Adım 2 — İzleme kodlarının nasıl basıldığını tespit et

```bash
grep -rn "head_html\|tracking()\|meta_pixel_id\|google_tag_manager_id\|fbq(" app components lib
```

İki olası yapı vardır:

| Durum | Nasıl anlaşılır | Yapılacak |
|---|---|---|
| **A — Hazır HTML** | `tracking.head_html` doğrudan `<head>`'e basılıyor | Adım 3A |
| **B — Kendi kurulumu** | `codes.google_tag_manager_id`, `codes.meta_pixel_id` vb. ile kendi `<Script>`'leri (gtag/GTM/fbq) yazılmış | Adım 3B |

Projelerin çoğu **B**'dir.

## Adım 3A — Hazır HTML kullanan projeler

- `head_html` **sunucuda** (SSR), `<head>` içinde basılmalıdır. İstemcide
  `useEffect`/`createContextualFragment` ile sonradan ekleniyorsa etiketler onaydan
  önce çalışabilir. Bu durumda Adım 3B'deki gibi `consentBootstrapScript()`'i ayrıca
  `<head>`'e satır içi basın.
- Başka değişiklik gerekmez; onay betiği ve Pixel kapısı sunucudan gelir.

## Adım 3B — İzleme kodlarını kendisi kuran projeler

**a) Onay modunu oku.** `cms.tracking()` yanıtındaki `consent_mode`. Mevcut
`getTracking()` yalnızca `codes` döndürüyorsa dönüş tipini **değiştirme**; aynı
(React `cache` ile tekilleştirilmiş) yanıttan ayrı bir `getConsentMode()` türet:

```ts
const getTrackingPayload = cache(async (locale: string) =>
  fromCms((c) => c.tracking({ locale, tags: cmsTag("tracking") }), "tracking"));

export const getTracking = cache(async (locale = DEFAULT_LOCALE) =>
  (await getTrackingPayload(locale))?.codes ?? null);

export const getConsentMode = cache(async (locale = DEFAULT_LOCALE) =>
  (await getTrackingPayload(locale))?.consent_mode === true);
```

**b) `<head>`'e onay betiği.** Kök layout ya da shell'de, `<head>` içinde, **diğer
tüm izleme betiklerinden önce**:

```tsx
import { consentBootstrapScript } from "@adsoffice/adscrm";

<head>
  {consentMode && <script dangerouslySetInnerHTML={{ __html: consentBootstrapScript() }} />}
  {/* … mevcut head içeriği aynen … */}
</head>
```

`next/script` (`afterInteractive`) ile yüklenen gtag/GTM bundan sonra çalışır ve
Consent Mode varsayılanına uyar; onlara dokunma.

**c) Meta Pixel kapısı.** Pixel betiğinde `fbq('init', …)`'ten **hemen önce**:

```tsx
import { pixelConsentCommand } from "@adsoffice/adscrm";
// …fbevents.js');${consent ? pixelConsentCommand() : ""}fbq('init','${pixel}');fbq('track','PageView');
```

**d) Pixel `<noscript><img>`'i** onay modunda basılmaz: `{pixel && !consent && (<noscript>…)}`.
GTM'in noscript iframe'i kalabilir.

**e)** Bileşene `consent` prop'u geçir: `<Tracking codes={tracking} consent={consentMode} />`.

## Adım 4 — Bant bileşeni

Bant genelde `components/layout/CookieConsent.tsx` ya da benzeri bir istemci bileşenidir.

1. **İçerik eşlemesine** (`lib/content/cookie.ts` vb.) `rejectLabel` ve Reddet
   renklerini ekle:
   `rejectLabel: text(texts.reject_label) || "Reddet"` · renk eşlemesine
   `rejectButton: colors.reject_button`, `rejectButtonText: colors.reject_button_text`
   (panelde ayrı seçilmediyse API bunları Kabul Et renkleriyle aynı döndürür).
2. **Eski anahtarı bırak.** Eski bant `localStorage`'a kendi anahtarını yazıyordu
   (`cookie-consent` vb.). O kayıt örtülü onayla alındığı için **geçersizdir**:
   mount'ta `localStorage.removeItem("<eski-anahtar>")` ile sil, bandın gösterilip
   gösterilmeyeceğine `hasConsentChoice()` ile karar ver.
3. **Butonlar:**
   ```tsx
   import { acceptAllCookies, hasConsentChoice, rejectAllCookies } from "@adsoffice/adscrm";

   const accept = () => { acceptAllCookies(); setVisible(false); };
   const reject = () => { rejectAllCookies(); setVisible(false); };

   <button className={/* Kabul Et'in AYNI sınıfları */} onClick={accept}>{texts.acceptLabel}</button>
   <button className={/* Kabul Et'in AYNI sınıfları */} style={rejectColors} onClick={reject}>{texts.rejectLabel}</button>
   ```
   Kabul Et'in renkleri bantta nasıl bağlanıyorsa (CSS değişkeni ya da inline
   `style`), Reddet'in renkleri de **aynı yöntemle ama yalnızca Reddet butonuna**
   bağlanır. Örn. bant `--btn-bg` gibi değişkenleri sarmalayıcıya basıyorsa, Reddet
   butonuna aynı değişkenleri `reject_button*` değerleriyle inline `style` olarak verin.
   Proje `AdsCrmProvider` + hook'larla çalışıyorsa bunun yerine
   `useCookieConsent()` → `{ ready, hasChoice, acceptAll, rejectAll }` kullanılabilir.
4. Bandın görünüm, konum, animasyon ve renk mantığına dokunma.

### Adım 4.5 — Tercihler paneli (panelde `preferences` açıkken)

Referans: adsoffice `components/layout/CookieConsent.tsx` + `CookieConsent.module.scss`.

1. İçerik eşlemesine `preferences: raw.preferences === true` ve metinleri ekle:
   `preferences_label`, `save_label`, `necessary_label/description`,
   `analytics_label/description`, `marketing_label/description`.
2. Bantta, Reddet'in yanına **"Tercihler"** düğmesi (politika bağlantısıyla aynı
   sessiz dilde); yalnızca `preferences` true iken basılır.
3. Tıklanınca bant içinde panel açılır (yeni sayfa/modal açılmaz):
   - **Zorunlu** — işaretli ve kapatılamaz (`disabled`).
   - **Analiz** ve **Reklam** — varsayılan **işaretsiz** (KVKK: önceden işaretli kutu rıza sayılmaz).
   - **"Seçimi Kaydet"** → `setConsent({ analytics, marketing })`, bant kapanır.
4. Kabul Et / Reddet panel açıkken de çalışmaya devam eder.
5. Stiller yalnızca bandın kendi modülüne; renkler sitenin değişkenlerinden
   (checkbox için `accent-color: var(--<buton-rengi-değişkeni>)`).

## Adım 5 — Kontrol

```bash
npx tsc --noEmit
npm run build
git diff --stat -- scss/ css/ styles/ public/ images/ fonts/ '*.css' '*.scss'   # yalnızca bandın kendi modülü (ör. CookieConsent.module.scss) görünebilir
git diff -U0 -- components/ app/ | grep -E '^[+-].*(class(Name)?=|<div|<section|<span)' | grep -v '^[+-][+-]'
# ↑ yalnızca Reddet <button> satırı çıkmalı
```

Tarayıcıda (gizli pencere, panelde çerez bandı **açık**):

- [ ] Sayfa kaynağında `<head>` içinde `gtag('consent','default'` var ve GTM/gtag'den önce.
- [ ] Konsolda `window.AdsConsent` tanımlı; `dataLayer[0]` → `consent default … denied`.
- [ ] Bant görünüyor; Kabul Et ve Reddet aynı görünümde.
- [ ] **Reddet** → `localStorage.cookie_consent === "denied"`, Ağ sekmesinde
      `facebook.com/tr` isteği yok, site normal çalışıyor, bant tekrar çıkmıyor.
- [ ] Depolamayı temizle → **Kabul Et** → `"granted"`, dataLayer'da
      `cookie_consent_update`, Pixel istekleri başlıyor.
- [ ] Panelde bant **kapalıyken** davranış eskisiyle aynı (onay betiği yok, kodlar
      hemen çalışıyor).

## Adım 6 — Commit

```
Çerez onayı: Reddet butonu ve Consent Mode v2 (KVKK açık rıza)
```

Commit'e `package-lock.json` dahil edilir.

---

## Panel ve GTM tarafı (site başına bir kez, yazılımcı ya da site yöneticisi)

- **Panel → Ayarlar → Çerez Politikası:** metinde "devam ederek kabul…" varsa
  değiştirin ya da alanı boş bırakın (uygun varsayılan metin kullanılır; panel bu
  durumda uyarı gösterir). Her dil için "Reddet butonu" metnini kontrol edin.
- **GTM (canlıya çıktıktan sonra):** Meta ve diğer reklam etiketlerinde *Etiket
  Ayarları → İzin Ayarları → Ek izin gerekli* → `ad_storage` (analiz etiketlerinde
  `analytics_storage`). Google etiketleri Consent Mode'u kendiliğinden uygular.
- Panelin serbest "Özel Kod" (head/body HTML) alanına elle eklenen betikler bu
  kapıya **tabi değildir**; varsa GTM'e taşınmalı ya da kaldırılmalıdır.
