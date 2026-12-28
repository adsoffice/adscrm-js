/**
 * İlişki (relation) alanı yardımcıları.
 */

/**
 * İlişki değerini her zaman diziye çevirir: tekil künye → `[künye]`, çoklu seçim
 * dizisi → aynen, boş (`null`) → `[]`. Panelde "Çoklu seçim" açılıp kapansa da
 * site kodu değişmeden çalışır.
 */
export function toRelations(value) {
    const list = Array.isArray(value) ? value : [value];
    return list.filter((rel) => rel && typeof rel === 'object');
}
