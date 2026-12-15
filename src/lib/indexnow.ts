import { SITE_URL } from './site'

/** Public by design. The matching file is served from /public. */
export const INDEXNOW_KEY = '51d3b14f5971c36c9abab92a520ba948'

export function indexNowPayload(urls: string[]) {
  const urlList = [...new Set(urls.filter((url) => url.startsWith(SITE_URL)))].slice(0, 10000)
  return {
    host: 'www.dealradar.no',
    key: INDEXNOW_KEY,
    keyLocation: `${SITE_URL}/${INDEXNOW_KEY}.txt`,
    urlList,
  }
}

export async function pingIndexNow(urls: string[]) {
  const payload = indexNowPayload(urls)
  if (payload.urlList.length === 0) return { ok: false, skipped: true, submitted: 0 }

  const response = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'content-type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(15000),
  })

  return { ok: response.ok, status: response.status, submitted: payload.urlList.length, skipped: false }
}
