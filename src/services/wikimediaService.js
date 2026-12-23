import { fetchJson, getCached, setCached } from './apiClient.js';

function isDirectImageUrl(url) {
  if (!url || typeof url !== 'string') return false;
  if (!/^https?:\/\/.+\.(jpg|jpeg|png|webp)(\?.*)?$/i.test(url)) return false;
  // Exclude Wikipedia / Wikimedia Commons HTML File/Fichier viewer pages
  if (/wikipedia\.org\/wiki\/|commons\.wikimedia\.org\/wiki\//i.test(url)) {
    return false;
  }
  return true;
}

/**
 * Retrieve a real place thumbnail from Wikipedia/Wikimedia Commons
 * using OSM tags (`wikipedia`, `image`, `wikimedia_commons`) without fabricating anything.
 */
export async function fetchPlaceImage(place, signal) {
  if (!place) return null;

  // Direct image URL only if it is an actual image asset (not a wiki viewer page)
  if (isDirectImageUrl(place.imageTag)) {
    return place.imageTag;
  }

  if (place.wikipedia) {
    const cacheKey = `wiki_img:${place.wikipedia}`;
    const cached = getCached(cacheKey);
    if (cached !== null) return cached || null;

    try {
      const parts = place.wikipedia.split(':');
      const lang = parts.length > 1 ? parts[0] : 'en';
      const title = parts.length > 1 ? parts.slice(1).join(':') : place.wikipedia;
      const encodedTitle = encodeURIComponent(title.replace(/\s+/g, '_'));
      const url = `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodedTitle}`;

      const data = await fetchJson(url, { timeoutMs: 6000, signal });
      const imgUrl = data?.thumbnail?.source || data?.originalimage?.source || '';
      setCached(cacheKey, imgUrl, 30 * 60 * 1000);
      if (imgUrl) return imgUrl;
    } catch {
      setCached(cacheKey, '', 5 * 60 * 1000);
    }
  }

  // Fallback: if OSM imageTag is a File: / Fichier: name, resolve via Wikimedia Special:FilePath
  if (place.imageTag && /(File:|Fichier:|Datei:)/i.test(place.imageTag)) {
    const match = place.imageTag.match(/(?:File|Fichier|Datei):([^?#]+)/i);
    if (match?.[1]) {
      return `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(match[1])}?width=640`;
    }
  }

  return null;
}
