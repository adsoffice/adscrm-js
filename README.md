# @adsoffice/adscrm

AdsCRM **Headless (Delivery) API** istemcisi — React ve Next.js projeleri için.

- ✅ **Salt okunur.** İçerik, sitemap, menü, slider, sayfa görünümleri, dil değişkenleri, arama.
- ✅ **Formlar** — şema + gönderim + 4 captcha sağlayıcısı (honeypot · math · reCAPTCHA · Turnstile).
- ✅ **Next.js App Router** — ISR (`revalidate`), cache etiketleri, `generateStaticParams`, `generateMetadata`.
- ✅ **Rota çözümü** — `/en/haberler/merhaba` gibi bir URL'i tek satırda içeriğe çevirir.
- ✅ **Sıfır bağımlılık, derleme adımı yok.** Saf ESM + elle yazılmış `.d.ts` (tam TypeScript desteği).

> Panel (Management) API'si — içerik yazma, kullanıcı/site yönetimi, süper admin uçları —
> **bu paketin kapsamı dışındadır.** Paket yalnızca site tokenıyla erişilen public uçları kullanır.

> 📖 **Yeni başlıyorsanız** adım adım frontend rehberi: [docs/GUIDE.tr.md](docs/GUIDE.tr.md)
> (Türkçe) · [docs/GUIDE.en.md](docs/GUIDE.en.md) (English). Bu README ise tam API referansıdır.

---

## Kurulum

```bash
npm i git+https://github.com/<kullanici>/adscrm-js.git
# belirli bir sürüm/etiket:
npm i git+https://github.com/<kullanici>/adscrm-js.git#v0.1.0
```

`.env.local`:

```bash
ADSCRM_URL=https://crm.adsoffice.net
ADSCRM_TOKEN=xxxxxxxxxxxxxxxx      # Panel → Ayarlar → API → Delivery token
```

> Token yalnızca okuma yetkilidir; yine de sunucu tarafında tutun (`NEXT_PUBLIC_` ile
> açmanız gerekirse, sitenizin izin verilen köken listesini panelden sınırlayın).

---

## Hızlı başlangıç

```js
// lib/cms.js
import { createCmsClient } from '@adsoffice/adscrm/next';

export const cms = createCmsClient({
  baseUrl: process.env.ADSCRM_URL,
  token: process.env.ADSCRM_TOKEN,
  locale: 'tr',          // varsayılan dil
  revalidate: 60,        // ISR (sn) — 0 ile kapatılır
  tags: ['cms'],         // revalidateTag('cms') ile topluca tazele
});
```

```jsx
// app/page.jsx  (React Server Component)
import { cms } from '@/lib/cms';

export default async function Home() {
  const { data: haberler } = await cms.list('haberler', { limit: 6 });

  return (
    <ul>
      {haberler.map((h) => (
        <li key={h.id}><a href={`/haberler/${h.slug}`}>{h.baslik}</a></li>
      ))}
    </ul>
  );
}
```

Next.js dışında (Vite, Remix, Node script) aynısı `@adsoffice/adscrm` girişiyle:

```js
import { createClient } from '@adsoffice/adscrm';
export const cms = createClient({ baseUrl: '…', token: '…' });
```

---

## Tüm siteyi tek rotayla sunmak

AdsCRM'de her bölümün her dildeki yolu (`/hakkimizda`, `/en/about`) API'den hazır gelir.
`cms.resolve()` bir URL'i bu haritayla eşleyip doğru veriyi çeker:

```jsx
// app/[[...slug]]/page.jsx
import { notFound } from 'next/navigation';
import { cms } from '@/lib/cms';
import { pageMetadata, staticSectionParams } from '@adsoffice/adscrm/next';

export async function generateStaticParams() {
  return staticSectionParams(cms);           // + staticItemParams(cms) alt sayfalar için
}

export async function generateMetadata({ params }) {
  const page = await cms.resolve(params.slug);
  return pageMetadata(page, { siteName: 'Acme' });
}

export default async function Page({ params }) {
  const page = await cms.resolve(params.slug);
  if (page.kind === 'notFound') notFound();

  switch (page.kind) {
    case 'home':                       // ana sayfa bölümü
    case 'section':
      return page.type.is_collection
        ? <Liste type={page.type} items={page.data} sayfa={page.page} meta={page.meta} />
        : <TekilSayfa icerik={page.page} />;   // /hakkimizda → içerik `page` altında
    case 'item':
      return <Detay type={page.type} item={page.data} />;
  }
}
```

`resolve()` dönüşü: `{ kind, locale, type, itemSlug, data, page, meta, seo }`.

| `kind` | Anlamı | Veri |
|--------|--------|------|
| `home` | Ana sayfa olarak işaretli bölüm (`/`, `/en`) | `data` = liste, `page` = sayfa içeriği |
| `section` | Koleksiyon listesi **veya** tekil sayfa | `data` = alt sayfalar (tekilde `[]`), `page` = sayfa içeriği |
| `item` | Koleksiyonun alt sayfası | `data` = kayıt |
| `notFound` | Eşleşme yok | — |

Yalnızca eşlemeyi isteyip veriyi kendiniz çekecekseniz `cms.route(path)` kullanın.

---

## İstemci API'si

Hepsi `Promise` döner ve son parametre olarak `{ locale, revalidate, tags, cache, signal, query }` alır.

### İçerik

| Metot | Açıklama |
|-------|----------|
| `cms.site()` | Site künyesi: ad, diller, varsayılan dil, ana sayfa, izleme kodları, sosyal medya, çerez politikası |
| `cms.locales()` | **Diller**: etkin kodlar, varsayılan, dil başına ad/URL öneki/ana sayfa yolu |
| `cms.defaultLocale()` | Yalnızca varsayılan dil kodu |
| `cms.tracking()` | GA4/GTM/Pixel kimlikleri + hazır `head_html` / `body_html` |
| `cms.social()` | **Sosyal medya** bağlantıları (yalnızca etkin olanlar; footer için hazır) |
| `cms.cookie()` | **Çerez politikası** banner ayarları (metinler seçili dile çözülmüş) |
| `cms.images()` · `cms.imageMap()` | **Site görselleri** (logo, favicon…): `{ key, label, url }` / `key → url` haritası |
| `cms.maintenance()` | **Bakım modu (yayın şarteli)**: `{ enabled, retry_after, texts }` — site pasifse `enabled: true` |
| `cms.isLive()` | Site yayında mı? (bakım kapalıysa `true`) |
| `cms.guard(fn)` | Bir çağrıyı bakıma karşı korur: `{ ok, data, maintenance }` |
| `cms.contentTypes()` | Sitemap: tüm bölümler (`paths` ile birlikte) |
| `cms.urls()` | **Tüm public adresler**, her dildeki URL'siyle (sitemap.xml / hreflang) |
| `cms.urlMap()` | Aynısı, `ref → kayıt` haritası olarak |
| `cms.routes({ style })` | **Adres yapısı**: bölüm yolları + detay/kategori kalıpları (`/projeler/{slug}`), her dilde |
| `cms.routeMap()` · `cms.dynamicRoutes()` | Aynısı `yol → satır` haritası / yalnızca dinamik kalıplar |
| `cms.contentType(slug)` | Tek bölüm (herhangi bir dildeki slug ile) |
| `cms.list(tip, { page, limit })` | Bölümün alt sayfaları + `page` + `meta` |
| `cms.item(tip, slug)` | Tek alt sayfa (yoksa `AdsCrmNotFoundError`) |
| `cms.page(tip)` | Bölümün kendi sayfası (tekil sayfalarda içerik burada) |
| `cms.homepage()` | Ana sayfa bölümü |
| `cms.allItems(tip)` | Sayfalamayı otomatik dolaşır (`generateStaticParams` için) |
| `cms.search('metin')` | Yayındaki içeriklerde arama (min. 2 karakter) |

### Yapı

| Metot | Açıklama |
|-------|----------|
| `cms.categories({ type })` | **Kategoriler** (dile çözülmüş): ad, adres, açıklama, görsel, ek alanlar, `path` |
| `cms.categoryTree({ type })` | Aynısı ağaç olarak (`children`); yalnızca kökler döner |
| `cms.categoryMap()` · `cms.category(slug)` | `slug → kategori` haritası / tek kategori |
| `cms.menus()` | Menü künyeleri (id, name, slug) |
| `cms.menuTree()` | **Tüm menüler + ağaçları** tek istekte (`{ locales: 'all' }` → her dil) |
| `cms.menuMap()` | Aynısı, `slug → menü` haritası olarak |
| `cms.menu(slug \| id)` | Tek menünün hiyerarşik ağacı (slug ya da menü id'si) |
| `cms.sliders()` · `cms.slider(slug)` | Slider listesi / slaytlar |
| `cms.view(slug)` | Sayfa görünümü — bir sayfanın tüm blokları tek istekte |
| `cms.blocks(slug)` | Aynısı, `key → data` haritası olarak |
| `cms.strings({ group, keys })` | Dil değişkenleri sözlüğü (`locales: 'all'` → tüm diller) |
| `cms.string(key)` · `cms.viewStrings(slug)` | Tek değişken / görünüme bağlı değişkenler |

### Yönlendirmeler (bağlantı yöneticisi)

| Metot | Açıklama |
|-------|----------|
| `cms.redirects()` | Yayındaki tüm kurallar, eşleşme gücüne göre sıralı (önbelleklenebilir) |
| `cms.matchRedirect(yol)` | Kuralları **yerelde** eşleştirir — middleware için; tıklama saymaz |
| `cms.resolveRedirect(yol, { missing })` | Adresi **sunucuda** çözer: tıklama sayar, `missing` ile 404 günlüğüne yazar |
| `redirectFor(cms, request)` | `/next` girişi — middleware kararı, mutlak hedefle |
| `notFoundRedirect(cms, yol)` | `/next` girişi — 404 sayfası için son çare |

Ayrıntı ve kurulum: [Yönlendirmeler (404 → yeni adres)](#yönlendirmeler-404--yeni-adres).

### Tüm URL'ler (sitemap.xml · hreflang)

`cms.urls()` sitedeki her adresi, her dildeki karşılığıyla verir — bölümler, **yayındaki**
alt sayfalar ve kategoriler:

```js
const { data, meta } = await cms.urls();
// data[0] = {
//   ref: 'p:101', kind: 'page', section: 'haberler',
//   urls:   { tr: '/haberler/kalem', en: '/en/news/pen' },
//   labels: { tr: 'Kalem', en: 'Pen' },
//   updated_at: '2026-07-12T11:20:00+00:00',
// }
```

`ref` dilden bağımsız kimliktir (`s:` bölüm · `p:` sayfa · `c:` kategori); aynı hedefin
diller arası eşlemesi bununla yapılır.

```js
// app/sitemap.js — Next.js
import { cms } from '@/lib/cms';

export default async function sitemap() {
  const { data, meta } = await cms.urls();
  const origin = 'https://site.com';

  return data.map((entry) => ({
    url: origin + entry.urls[meta.default_locale],
    lastModified: entry.updated_at ?? undefined,
    alternates: {
      languages: Object.fromEntries(meta.locales.map((l) => [l, origin + entry.urls[l]])),
    },
  }));
}
```

Seçenekler: `{ kind: 'page' }` (ya da dizi), `{ type: 'haberler' }`, `{ limit }`,
`{ flat: true }` (dil başına bir satır: `{ ref, url, label, group, locale, kind }`).
İstemci bileşenlerinde: `const { urls, byRef } = useUrls()`.

### Adres yapısı (route şeması)

`cms.urls()` **somut** adresleri verir (`/projeler/villa-a`); `cms.routes()` onların
türetildiği **kalıbı** — içerik sayısından bağımsız, her dilde:

```js
const { data, meta } = await cms.routes();          // ?style=brace (öntanımlı)

data.homepage;                    // { tr: '/', en: '/en' }
data.sections[0].locales.tr;      // {
                                  //   name: 'Projeler', slug: 'projeler',
                                  //   section:  '/projeler',
                                  //   page:     '/projeler/{slug}',
                                  //   category: '/projeler/kategoriler/{slug}',
                                  //   category_prefix: 'kategoriler',
                                  // }
data.routes[1];                   // { kind: 'page', locale: 'tr', ref: 's:12',
                                  //   section: 'projeler', path: '/projeler/{slug}',
                                  //   params: ['slug'], is_dynamic: true }
```

- `sections[]` bölüm bazlı ağaç, `routes[]` aynı bilginin düz hali (dil × tür başına bir satır).
- Tekil (koleksiyon olmayan) bölümde `page`, kategorisi kapalı bölümde `category` → `null`.
- `ref` (`s:<id>`) `urls()` ile aynı kimliktir; iki uç bununla eşleşir.
- Delivery yolları birebir aynıdır — `path`'i doğrudan `cms.raw(path)` ile çağırabilirsiniz.

Seçenekler: `{ style }` → `brace` `{slug}` (öntanımlı) · `next` `[slug]` · `colon` `:slug` ·
`paren` `(slug)`; `{ kind: 'page' }` (düz listeyi süzer), `{ type: 'projeler' }`.
İstemci bileşenlerinde: `const { sections, routes, byPath } = useRoutes()`.

```js
// Next.js — dinamik rotaları şemadan üret
const dynamic = await cms.dynamicRoutes({ style: 'next' });
// [{ path: '/projeler/[slug]', locale: 'tr', section: 'projeler', … }, …]
```

### Navigasyon (menüler)

Tüm menüleri tek istekte çekip layout'ta dağıtın:

```jsx
// app/layout.jsx
const { header, footer } = await cms.menuMap();      // slug → menü

<nav>{header?.items.map(renderItem)}</nav>
```

```jsx
function renderItem(item) {
  return (
    <li key={item.id}>
      <a href={item.url} target={item.target}>{item.label}</a>
      {item.children.length > 0 && <ul>{item.children.map(renderItem)}</ul>}
    </li>
  );
}
```

- `cms.menuTree()` → `{ data: [{ id, name, slug, items }], meta }`.
- `cms.menuTree({ locales: 'all' })` → her menü `items` yerine `items_by_locale`
  taşır; sözlüğü bir kez çekip dili istemcide değiştirmek için.
- `cms.menu('header')` ya da `cms.menu(1)` → tek menü (slug **veya** id).
- `url` alanları dile göre çözülmüş gelir (`/hizmetler` · `/en/services`).
- Bir dilde hiç öğe yoksa varsayılan dilin menüsüne düşülür — navigasyon boş kalmaz.

İstemci bileşenlerinde: `const { bySlug } = useMenuTree()` · `useMenu('header')`.

### Kategoriler

Kategoriler panelde bir sitemap bölümüne bağlanır. Ad ve adresin yanında **açıklama**
ve **görsel** standart olarak gelir; bölüme özel ek alanlar (tek satır, çok satır,
zengin metin, görsel, galeri) panelden tanımlanır ve aynı nesnede `alan_slug → değer`
olarak döner.

```jsx
const cats = await cms.categories({ type: 'hizmetler' });

<ul>
  {cats.map((c) => (
    <li key={c.id}>
      <a href={c.path}>
        {c.image && <img src={c.image} alt="" />}
        <h3>{c.name}</h3>
        <p>{c.description}</p>
        {c.kisa_slogan && <small>{c.kisa_slogan}</small>}   {/* panelden eklenen ek alan */}
      </a>
    </li>
  ))}
</ul>
```

- `path` kategorinin public yoludur (`/hizmetler/kategoriler/tadilat`) — `cms.urls()`
  ve `cms.routes()` ile aynı adres.
- Alt kategoriler için `cms.categoryTree()`: her kayda `children` eklenir, yalnızca
  kökler döner.
- Metin alanları istenen dile çözülür; görsel/galeri alanları tüm dillerde ortaktır.
- Kategorileri **kapalı** bölümlerin kategorileri hiç dönmez.
- Hangi ek alanların tanımlı olduğunu `cms.contentTypes()` yanıtındaki
  `fields` dizisinde `group: 'category'` satırlarından okuyabilirsiniz.

### Dil

```js
const en = cms.withLocale('en');        // sabit dilli yeni istemci
await cms.list('haberler', { locale: 'en' });   // ya da çağrı bazında
```

Dil sitede etkin değilse sunucu **varsayılan dile** düşer. Çeviri boşsa alan değeri
varsayılan dildeki değere düşer — sayfada asla boş alan görünmez.

**Hangi diller etkin?** `cms.locales()` dil seçici için gereken her şeyi verir:

```js
const { locales, default: def, current, items } = await cms.locales();
// locales: ['tr','en'] · default: 'tr' · current: 'tr'
// items: [{ code:'tr', name:'Türkçe', is_default:true, prefix:'',    home_path:'/'   },
//         { code:'en', name:'English', is_default:false, prefix:'/en', home_path:'/en' }]
```

```jsx
// Dil seçici — bulunduğunuz sayfanın karşılıkları için cms.alternates() ile birleştirin
const { items } = await cms.locales();
const alt = await cms.alternates(page.type, page.kind === 'item' ? page.data : undefined);

{items.map((l) => <a key={l.code} href={alt[l.code] ?? l.home_path}>{l.name}</a>)}
```

`prefix` varsayılan dilde boş stringtir (AdsCRM varsayılan dili öneksiz yayınlar);
kendi URL'lerinizi kurarken bunu kullanın. İstemci bileşenlerinde: `useLocales()`.

### Yollar

```js
cms.path(type, 'en');            // /en/products
cms.itemPath(type, item, 'en');  // /en/products/chair
await cms.alternates(type, item);// { tr: '/urunler/sandalye', en: '/en/products/chair' }
```

---

## Sosyal medya ve çerez politikası

Her ikisi de panelden (**Ayarlar → Sosyal Medya** / **Çerez Politikası**) site bazında
yönetilir; buradan yalnızca okunur. Çerez metinleri çok dillidir ve istemcinin diline
çözülür (eksik dil varsayılana düşer). İkisi de `cms.site()` künyesinde de gelir.

### Footer'da sosyal medya

`cms.social()` yalnızca **etkin** bağlantıları, marka rengiyle döner. Özel logo
seçilmişse `logo_url` doludur; değilse `platform` anahtarıyla kendi ikonunuzu basarsınız.

```jsx
const links = await cms.social();
// [{ platform: 'instagram', label: 'Instagram', url: 'https://…', logo_url: null, color: '#E4405F' }]

<ul>
  {links.map((l) => (
    <li key={l.url}>
      <a href={l.url} target="_blank" rel="noreferrer" style={{ color: l.color }}>
        {l.logo_url ? <img src={l.logo_url} alt={l.label} width={20} /> : <MyIcon name={l.platform} />}
        <span>{l.label}</span>
      </a>
    </li>
  ))}
</ul>
```

İstemci bileşenlerinde: `const { links } = useSocial()`.

### Çerez onay bandı

**KVKK açık rıza modeli.** `cms.cookie()` bandın ayarlarını + seçili dile çözülmüş
metinleri verir. Bantta **Kabul Et · Reddet** (eşit görünürlükte; renkler panelde ayrı:
`colors.button*` / `colors.reject_button*`)
· `preferences` açıksa **Tercihler** · **Çerez Politikası bağlantısı** bulunur.
"Devam ederek kabul etmiş sayılırsınız" türü örtülü onay geçerli değildir.

Bant panelde açıksa `cms.tracking()` → `head_html` (`consent_mode: true`) en başta
Google Consent Mode v2 **"denied"** varsayılanını ve `window.AdsConsent` API'sini getirir;
Meta Pixel onaya kadar `revoke` ile bekler. **`head_html` sunucuda `<head>`'e basılmalıdır**
— istemcide sonradan eklenirse etiketler onaydan önce çalışabilir.

```jsx
"use client";
import { useCookie, useCookieConsent } from '@adsoffice/adscrm/react';

export function CookieBanner() {
  const { enabled, banner } = useCookie();
  const { ready, hasChoice, acceptAll, rejectAll } = useCookieConsent();
  if (!enabled || !ready || hasChoice) return null;   // seçim varsa bant yok

  const { texts, colors, policy_link } = banner;
  const accept = { background: colors.button, color: colors.button_text };
  const reject = { background: colors.reject_button, color: colors.reject_button_text };
  return (
    <div style={{ background: colors.bg, color: colors.text }}>
      <p>{texts.message} {policy_link && <a href={policy_link}>{texts.policy_label}</a>}</p>
      <button style={accept} onClick={acceptAll}>{texts.accept_label}</button>
      <button style={reject} onClick={rejectAll}>{texts.reject_label}</button>  {/* aynı boyut, Kabul kadar görünür */}
    </div>
  );
}
```

Tercihler panelinde: `set({ analytics: true, marketing: false })`. React dışında:
`acceptAllCookies()` · `rejectAllCookies()` · `setConsent({...})` · `getConsent()` ·
`hasConsentChoice()` (ana paketten). Seçim `localStorage.cookie_consent`'e
(`"granted"` / `"denied"` / `{"analytics":…,"marketing":…}`) yazılır ve dataLayer'a
`cookie_consent_update` olayı basılır.

> **GTM:** Meta ve diğer reklam etiketlerinde *İzin Ayarları → Ek izin gerekli* →
> `ad_storage` ekleyin (analiz etiketlerinde `analytics_storage`).

**İzleme kodlarını `head_html` yerine ham ID'lerden (`codes.*`) kendisi kuran projeler**
sunucu tarafındaki onay kapısından yararlanamaz; aynı davranışı iki yardımcıyla kurar:

```tsx
import { consentBootstrapScript, pixelConsentCommand } from '@adsoffice/adscrm';
const { consent_mode } = await cms.tracking();

// 1) <head> içinde, gtag/GTM/Pixel'den ÖNCE (yalnızca consent_mode true iken):
{consent_mode && <script dangerouslySetInnerHTML={{ __html: consentBootstrapScript() }} />}

// 2) Pixel betiğinde fbq('init', …)'ten hemen önce:
`…fbevents.js');${consent_mode ? pixelConsentCommand() : ''}fbq('init','${pixel}');…`

// 3) consent_mode true iken Pixel'in <noscript><img> fallback'ini basmayın.
```

### Bakım modu (yayın şarteli)

Panelde **Ayarlar → Site Durumu** altında her sitenin bir **yayın şarteli** vardır.
Şartel öntanımlı **açıktır** (site yayında). Müşteri şarteli kapatınca site pasife
alınır: Delivery API'nin **içerik uçları `503`** döner ve yanıtta bakım künyesi
(başlık + mesaj, istenen dile çözülmüş) gelir. Metinler panelden değiştirilebilir;
girilmezse hazır varsayılanlar kullanılır.

Bakımda da **açık kalan** uçlar — bakım sayfasının logosunu, dilini ve sabit
metinlerini çekebilesiniz diye: `site` · `locales` · `images` · `social` · `cookie` ·
`tracking` · `strings` · `maintenance`.

**En kısa yol — sayfanın en üstünde tek kontrol:**

```jsx
// app/layout.jsx (ya da her sayfanın başı)
import { cms } from '@/lib/cms';

export default async function Layout({ children }) {
  const m = await cms.maintenance();
  if (m.enabled) {
    return (
      <html><body>
        <main className="maintenance">
          <h1>{m.texts.title}</h1>
          <p>{m.texts.message}</p>
        </main>
      </body></html>
    );
  }
  return <html><body>{children}</body></html>;
}
```

**Alternatif — hatayı yakalayarak** (ekstra istek yok; içerik çağrısı zaten 503 döner):

```jsx
import { isMaintenance } from '@adsoffice/adscrm';

try {
  const { data } = await cms.list('haberler');
  return <Haberler items={data} />;
} catch (error) {
  if (isMaintenance(error)) return <Maintenance {...error.texts} />;   // { title, message }
  throw error;
}
```

**`guard()` ile try/catch yazmadan:**

```jsx
const { ok, data, maintenance } = await cms.guard(() => cms.list('haberler'));
if (!ok) return <Maintenance {...maintenance.texts} />;
return <Haberler items={data.data} />;
```

İstemci bileşenlerinde: `const { enabled, texts } = useMaintenance()`.

**Doğru HTTP durumu döndürün.** Bakım sayfası `200` ile dönerse arama motorları onu
sitenin gerçek içeriği sanar. Next.js'te:

```js
// app/maintenance-headers.js — route handler / middleware içinde
return new Response(html, {
  status: 503,
  headers: { 'Retry-After': String(m.retry_after), 'Content-Type': 'text/html; charset=utf-8' },
});
```

**Bakımdayken siteyi görüntülemek (önizleme).** Panel her siteye bir önizleme
anahtarı üretir. Anahtarı istemciye verirseniz site pasifken de içerik döner:

```js
export const cms = createCmsClient({
  baseUrl: process.env.ADSCRM_URL,
  token: process.env.ADSCRM_TOKEN,
  previewKey: process.env.ADSCRM_PREVIEW_KEY,   // Panel → Ayarlar → Site Durumu
});
```

Anahtar verildiğinde her isteğe `?preview=…` olarak eklenir. Ziyaretçiye göre
açıp kapatmak isterseniz (örn. `?preview=` çerezi olanlara), istemciyi istek başına
kurun; anahtarı **istemci tarafı JS'e sızdırmayın** (`NEXT_PUBLIC_` kullanmayın).

> Şartelin anlık çalışması için `maintenance()` yanıtı yalnızca 5 sn bellek içinde
> tutulur. Next.js Data Cache kullanıyorsanız bu çağrıya `{ revalidate: 0 }` verin
> ya da sitenin CRM önbelleğini kısa tutun.

### Site görselleri

`cms.images()` panelde tanımlanan görselleri (`{ key, label, url }`) verir; `cms.imageMap()`
ise `key → url` haritası döndürür. Hazır anahtarlar: `site_logo`, `site_footer_logo`,
`site_logo_white`, `favicon` (ayrıca özel anahtarlar eklenebilir).

```jsx
const img = await cms.imageMap();
<img src={img.site_logo} alt="Logo" />
```

İstemci bileşenlerinde: `const { byKey } = useSiteImages()` → `byKey.site_logo`.

---

## Yönlendirmeler (404 → yeni adres)

Panelde **Bağlantı Yöneticisi** ile tanımlanan kurallar: taşınmış ya da kaldırılmış
adresleri yeni hedeflerine gönderir. Kaynak adres olduğu gibi saklanır
(`/Urunler/Eski_Sayfa.php?id=12`), eşleşme büyük/küçük harfe duyarsızdır.

| `match` | Kaynak | Yakaladığı |
|---|---|---|
| `exact` | `/eski-sayfa.php` | yalnızca o adres |
| `prefix` | `/blog` | `/blog` ve altındaki her şey (`/blog/2019/yazi` → `/haberler/2019/yazi`) |
| `wildcard` | `/urun/*/detay` | `*` yerine geleni yakalar; hedefte `$1`, `$2` |
| `regex` | `^/haber-(\d+)\.html$` | kalıp; gruplar hedefte `$1`, `$2` |

İki kurulum yolu var; **ikisini birlikte** kullanmak en iyisidir.

### 1) Middleware — her istekte, ağ gecikmesi olmadan

Kural listesi önbelleklenir, eşleştirme `@adsoffice/adscrm` içindeki motorla
yerelde yapılır (sunucudakiyle birebir aynı mantık).

```js
// middleware.js
import { NextResponse } from 'next/server';
import { redirectFor } from '@adsoffice/adscrm/next';
import { cms } from './lib/cms';

export async function middleware(request) {
  const hit = await redirectFor(cms, request);
  if (hit) return NextResponse.redirect(hit.target, hit.status);
  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next|api|favicon.ico|images).*)'],
};
```

`redirectFor` yalnızca "her zaman çalışsın" kurallarını uygular; panelde
**"Yalnızca sayfa bulunamazsa (404) çalışsın"** işaretli kurallar burada atlanır —
onlar var olan sayfaları bozmasın diye 404 akışında çözülür.

### 2) 404 sayfası — son çare (joker/regex + yalnızca-404 kuralları)

Bu çağrı sunucuda çözülür: **tıklama sayılır** ve eşleşme yoksa adres panelin
**"Bulunamayan Adresler"** günlüğüne yazılır — site yöneticisi hangi eski
bağlantıların hâlâ istendiğini görüp tek tıkla kural tanımlar.

```jsx
// app/not-found.jsx
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { notFoundRedirect } from '@adsoffice/adscrm/next';
import { cms } from '@/lib/cms';

export default async function NotFound() {
  const path = (await headers()).get('x-adscrm-path') || '/';
  const target = await notFoundRedirect(cms, path);
  if (target) redirect(target);

  return <h1>Sayfa bulunamadı</h1>;
}
```

> `not-found.jsx` istenen yolu doğrudan bilmez. Middleware'de bir başlık geçirmek
> en temiz yol: `const headers = new Headers(request.headers); headers.set('x-adscrm-path', request.nextUrl.pathname + request.nextUrl.search); return NextResponse.next({ request: { headers } });`

### Kuralları kendiniz eşleştirmek

```js
const rules = await cms.redirects();                  // sıralı liste
const hit = await cms.matchRedirect('/blog/2019/eski-yazi', { rules });
// → { rule, source: '/blog', target: '/haberler/2019/eski-yazi', type: 'internal', status: 301 }

// Ya da tek adres, sunucuda (tıklama sayar):
const resolved = await cms.resolveRedirect('/kayip/sayfa', { missing: true });
// → null  (eşleşme yok — adres panelin 404 günlüğüne yazıldı)
```

Saf yardımcılar da dışa açıktır: `findRedirect`, `matchesRedirect`,
`buildRedirectTarget`, `normalizeRedirectPath`, `sortRedirects`.

---

## Önbellek ve tazeleme (Next.js)

`revalidate` ve `tags` doğrudan Next'in `fetch` önbelleğine geçer:

```js
await cms.list('haberler', { revalidate: 300, tags: ['cms:haberler'] });
await cms.item('haberler', slug, { revalidate: 0 });        // her istekte taze
```

Panelde içerik değişince tazelemek için bir webhook rotası:

```js
// app/api/revalidate/route.js
import { revalidateTag } from 'next/cache';

export async function POST(request) {
  const { secret, tag } = await request.json();
  if (secret !== process.env.REVALIDATE_SECRET) return new Response('nope', { status: 401 });
  revalidateTag(tag || 'cms');
  return Response.json({ ok: true });
}
```

> AdsCRM'in kendi Delivery önbelleği de vardır (Panel → Ayarlar → Önbellek). İki katman
> bağımsızdır: panelden içerik kaydedilince sunucu önbelleği otomatik düşer, Next'in
> önbelleği ise `revalidate` süresi dolunca ya da `revalidateTag` ile tazelenir.

---

## React hook'ları (istemci bileşenleri)

Sunucu bileşenlerinde hook'a gerek yoktur — doğrudan `await cms.…` kullanın.
Hook'lar arama kutusu, sonsuz liste, dil değiştirici gibi **etkileşimli** parçalar içindir.

```jsx
// app/providers.jsx
'use client';
import { AdsCrmProvider } from '@adsoffice/adscrm/react';
import { cms } from '@/lib/cms';

export function Providers({ locale, children }) {
  return <AdsCrmProvider client={cms} locale={locale}>{children}</AdsCrmProvider>;
}
```

```jsx
'use client';
import { useSearch, useList, useStrings } from '@adsoffice/adscrm/react';

function Arama() {
  const [q, setQ] = useState('');
  const { results, isLoading } = useSearch(q);          // 300 ms debounce
  const { t } = useStrings({ group: 'ui' });

  return (
    <>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('search_placeholder')} />
      {isLoading ? '…' : results.map((r) => <a key={r.id} href={`/${r._type.slug}/${r.slug}`}>{r.baslik}</a>)}
    </>
  );
}
```

Mevcut hook'lar: `useSite` · `useLocales` · `useSocial` · `useCookie` · `useCookieConsent` · `useMaintenance` · `useSiteImages` · `useContentTypes` · `useUrls` ·
`useRoutes` · `useList` · `useItem` · `usePage` · `useCategories` · `useMenu` · `useMenuTree` · `useSlider` · `useView` · `useBlocks` ·
`useStrings` · `useSearch` · `useAdsForm` — ve her şey için genel `useAdsCrmQuery(key, fetcher)`.

Hepsi `{ data, error, isLoading, isFetching, refetch }` döner; aynı anahtar için istekler
tekilleştirilir ve 30 sn taze sayılır (`staleTime` ile ayarlanır, `invalidateAdsCrm()` ile düşer).

---

## Formlar ve captcha

Form alanları ve captcha ayarı panelde tanımlanır; istemci şemayı çekip formu kendisi kurar.
`useAdsForm` tüm akışı yönetir: şema → değerler → captcha → gönderim → hata/başarı.

```jsx
'use client';
import { useAdsForm, Captcha } from '@adsoffice/adscrm/react';

export function IletisimFormu() {
  const form = useAdsForm('iletisim');

  if (form.loading) return <p>Yükleniyor…</p>;
  if (form.submitted) return <p>{form.message}</p>;

  return (
    <form onSubmit={form.onSubmit}>
      {form.fields.map((field) => (
        <label key={field.name}>
          {field.label}{field.required && ' *'}
          {field.type === 'select' ? (
            <select
              value={form.values[field.name] ?? ''}
              onChange={(e) => form.setValue(field.name, e.target.value)}
            >
              <option value="">—</option>
              {field.choices.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          ) : field.type === 'file' ? (
            <input
              type="file"
              accept={field.accept}
              multiple={field.multiple}
              onChange={(e) => form.setValue(field.name, e.target.files)}
            />
          ) : (
            <input
              type={field.type === 'email' ? 'email' : 'text'}
              value={form.values[field.name] ?? ''}
              onChange={(e) => form.setValue(field.name, e.target.value)}
            />
          )}
          {form.errors[field.name] && <span role="alert">{form.errors[field.name]}</span>}
        </label>
      ))}

      <Captcha form={form} />

      <button disabled={form.submitting}>{form.submitting ? 'Gönderiliyor…' : 'Gönder'}</button>
      {form.error && <p role="alert">{form.error.message}</p>}
    </form>
  );
}
```

### Dosya alanları

Panelde alana **Dosya yükleme** tipi verilince izin verilen türler, dosya boyutu ve adet de
orada ayarlanır; şema bunları hazır getirir:

| Alan | Anlamı |
|------|--------|
| `accept` | `<input accept>` için hazır değer (`.pdf,.jpg,.jpeg`) |
| `extensions` | İzin verilen uzantılar |
| `max_size` / `max_size_mb` | Dosya başına sınır (bayt / MB) |
| `multiple`, `max_files` | Çoklu dosya ve azami adet |

Formun kökündeki `max_total_size` tek gönderimin toplam dosya sınırıdır (bayt).

- `form.setValue(ad, e.target.files)` yeterlidir; hook tekli/çoklu ayrımını yapar ve
  türü, boyutu, adedi göndermeden denetler (sunucu yine doğrular).
- Değerlerde `File`/`Blob` varsa `submitForm` gövdeyi **multipart** gönderir; yoksa JSON kalır.
- Dosyalar herkese açık değildir; panelde Gelen Kutusu'ndan indirilir ve bildirim e-postasına eklenir.
- Dosyalı gönderimin zaman aşımı 120 sn'dir; `submitForm(…, { timeout })` ile değişir.
- Kendi proxy'nizi kullanıyorsanız gelen gövdeyi aynen iletin: `cms.submitForm(slug, await request.formData())`
  (tam örnek: [GUIDE.tr.md §13](docs/GUIDE.tr.md#dosya-yükleme)).

### Çok dilli formlar

Form adı, açıklaması, alan etiketleri ve açılır liste seçenekleri panelde dile göre
girilebilir. İstemcinin dili (`createClient({ locale })` ya da `AdsCrmProvider`/`setLocale`)
her isteğe otomatik eklenir, dolayısıyla **ek bir şey yapmanız gerekmez** — şema o dilde gelir.

Tek incelik açılır listelerde: `field.options` **gönderilecek kanonik değerdir** ve her dilde
aynıdır; kullanıcıya gösterilecek metinler `field.option_labels` içindedir. `useAdsForm`
bunları sizin için `field.choices` olarak eşler:

```jsx
{field.choices.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
```

Böylece form hangi dilde doldurulursa doldurulsun panele **aynı değer** düşer; raporlar ve
gelen kutusu dillere bölünmez. Hook dışında aynı eşlemeyi `fieldChoices(field)` verir,
kaydedilmiş bir değerin görünen karşılığını `optionLabel(field, value)` (hook içinde
`form.labelFor(name, value)`) döndürür. Çevirisi girilmemiş satırlarda etiket = değer.

Gönderim yanıtındaki `form.message` de aktif dilde döner (panelde o dil için başarı mesajı
girilmişse); dil bilgisini paket gönderimle birlikte iletir.

### Sağlayıcılar

| Sağlayıcı | İstemcinin yaptığı | `<Captcha>` neyi basar |
|-----------|--------------------|------------------------|
| `honeypot` (öntanımlı) | Gizli alanı boş bırakır | Ekranda görünmeyen input |
| `math` | `forms/{slug}/captcha` ucundan **imzalı** soruyu alır, cevabı gönderir | "3 + 4 = [ ]" |
| `recaptcha` | Google script'ini yükler, widget'ı basar, token'ı gönderir | reCAPTCHA v2 kutusu |
| `turnstile` | Cloudflare script'ini yükler, widget'ı basar | Turnstile kutusu |

- **Anahtarlar panelden gelir** — `site_key` şemayla birlikte döner, `secret_key` asla dışarı çıkmaz.
- **math** sağlayıcısında soruyu istemci üretemez (imza sunucu anahtarıyla atılır); paket bunu
  otomatik olarak `GET /forms/{slug}/captcha` ucundan alır, gönderim sonrası tazeler.
- Kendi arayüzünüzü çizecekseniz `<Captcha>` yerine `form.captcha` alanlarını kullanın
  (`question`, `answer/setAnswer`, `token/setToken`, `widgetRef`, `honeypot/setHoneypot`).
  reCAPTCHA **v3** kullanıyorsanız token'ı kendiniz üretip `form.captcha.setToken(token)` deyin.

### Formu sunucudan göndermek

```js
const schema = await cms.form('iletisim');            // istemcinin dilinde
await cms.submitForm('iletisim', { ad: 'Ali', eposta: 'a@x.com', mesaj: '…' });

// Tek seferlik başka dil:
await cms.form('iletisim', { locale: 'en' });
await cms.submitForm('iletisim', values, { locale: 'en' }); // yanıttaki `message` de İngilizce
```

Gövde `{ data: { … } }` biçiminde (dosya varsa aynı yapıda multipart) gider; captcha alanları kökte taşınır. Gönderim sınırı
**10 istek/dk**'dır (`AdsCrmRateLimitError`).

---

## Hata yönetimi

```js
import { isNotFound, isValidationError, AdsCrmError } from '@adsoffice/adscrm';

try {
  const item = await cms.item('haberler', slug);
} catch (error) {
  if (isNotFound(error)) notFound();          // 404 → Next notFound()
  throw error;
}
```

| Sınıf | Ne zaman |
|-------|----------|
| `AdsCrmNotFoundError` | 404 — yayında değil / yok |
| `AdsCrmValidationError` | 422 — form doğrulaması veya captcha (`error.fieldErrors()`) |
| `AdsCrmRateLimitError` | 429 — Delivery 120/dk, form 10/dk |
| `AdsCrmMaintenanceError` | 503 — site bakım modunda; `error.texts` bakım başlığı/mesajı (`isMaintenance(error)`) |
| `AdsCrmNetworkError` | Ağ hatası / zaman aşımı (GET'ler 2 kez yeniden denenir) |

---

## Alan tipleri → JSON

| Alan tipi | Değer |
|-----------|-------|
| `text`, `textarea`, `slug`, `select`, `color`, `date`, `datetime` | `string` |
| `richtext` | HTML `string` (panelde temizlenmiş) |
| `number` / `boolean` | `number` / `boolean` |
| `multiselect` / `json` | `string[]` / `object`\|`array` |
| `image`, `file` | URL `string` |
| `gallery` | `{ id, name, slug, images: [{ id, url, alt }] }` |
| `category` | `[{ id, name, slug, parent_id, description, image }]` — kategorinin tüm alanları için `cms.categories()` |
| `relation` | Sayfa hedefli: `{ id, kind: 'item', slug, type, title }` — `cms.item(type, slug)` ile çekilir · Kategori hedefli: `{ id, kind: 'category', slug, title, type, path, description, image }` — `path` doğrudan bağlantıdır (yoksa `null`) · Alanda **Çoklu seçim** açıksa bu künyelerin **dizisi** (yoksa `[]`) |

**İlişki alanı — sayfa mı, kategori mi?** Panelde ilişki alanının hedefi bir sitemap
bölümü (sayfa) ya da kategoriler (tüm kategoriler veya bir bölümün kategorileri)
olabilir. Hangisi olduğunu `kind` söyler:

```jsx
const rel = post.ilgili; // relation alanı

if (rel?.kind === 'category') {
  // Kategori: künye istenen dile çözülmüş gelir, path doğrudan bağlantıdır.
  return <a href={rel.path}>{rel.title}</a>;
}
if (rel) {
  // Sayfa: ilişkili kaydın tamamı gerekirse ayrıca çekilir.
  const target = await cms.item(rel.type, rel.slug);
}
```

**Çoklu seçim.** Panelde ilişki alanında "Çoklu seçim" açıksa değer tek künye değil,
seçim sırasıyla künye **dizisidir** (seçim yoksa `[]`, silinen kayıtlar düşer).
`toRelations()` iki biçimi de diziye çevirir; ayar sonradan değişse de kod çalışır:

```jsx
import { toRelations } from '@adsoffice/adscrm';

const related = toRelations(post.ilgili); // null → [] · künye → [künye] · dizi → aynen

{related.length > 0 && (
  <ul>
    {related.map((rel) => (
      <li key={`${rel.kind}:${rel.id}`}>{rel.title}</li>
    ))}
  </ul>
)}
```

Çok dilli sitelerde ilişki alanını panelde **Ortak alan** yapın: seçim tüm dillerde
geçerli olur, künye her dilde o dilin adı ve adresiyle döner.

Her kayıt ayrıca `seo: { title, description, slug }` taşır — `toMetadata()` bunu doğrudan
Next metadata nesnesine çevirir.

### Özel alanlar (`custom_fields`)

Her kayıt, şema alanlarından bağımsız, kayda özgü serbest alanlar taşıyabilir
(ör. proje istatistikleri). `label` ve `value` istenen dile çözülmüş `string`'tir;
`key` dilden bağımsız API anahtarıdır. Yoksa `[]` gelir.

```jsx
const proje = await cms.item('projeler', 'venn02', { locale: 'en' });

<dl>
  {proje.custom_fields.map((f) => (
    <div key={f.key}>
      <dt>{f.label}</dt>   {/* "Completion" */}
      <dd>{f.value}</dd>   {/* "80%" */}
    </div>
  ))}
</dl>
```

---

## Sürüm ve uyumluluk

- Node **18+** (yerleşik `fetch`), React **18+** (yalnızca `/react` girişi için).
- Paket ESM'dir; Next.js App Router, Vite ve modern bundler'larla doğrudan çalışır.
- AdsCRM Delivery API `v1` ile uyumludur.

## Lisans

MIT
