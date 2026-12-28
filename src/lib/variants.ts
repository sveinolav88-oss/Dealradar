const SIZE_WORDS = new Set([
  'xxs', 'xs', 's', 'm', 'l', 'xl', 'xxl', 'xxxl', '2xl', '3xl', '4xl', '5xl',
  'small', 'medium', 'large', 'eu', 'uk', 'us', 'os', 'onesize', 'one', 'size',
  'junior', 'dame', 'herre', 'barn', 'unisex', 'kids', 'kid', 'youth', 'regular',
  'str', 'storrelse',
])

const COLOR_WORDS = new Set([
  'sort', 'svart', 'hvit', 'hvitt', 'bla', 'blatt', 'rod', 'rodt', 'gronn', 'gront',
  'gul', 'gult', 'rosa', 'beige', 'brun', 'brunt', 'lilla',
  'oransje', 'marine', 'navy', 'black', 'white', 'blue', 'red', 'green', 'grey',
  'gray', 'gunmetal', 'cappuccino', 'sapphire', 'washed', 'dark', 'night', 'light',
  'mork', 'lys', 'gra', 'gratt', 'cream', 'sand', 'olive', 'khaki', 'pink', 'purple',
  'brown', 'yellow', 'orange', 'multi', 'multicolor', 'farge', 'mountain',
  'char', 'silence', 'silver', 'solv', 'gull', 'gold', 'natur', 'natural',
  'kobber', 'copper', 'vinrod', 'vinrodt', 'sandfarget', 'stovet', 'pudder',
  'korall', 'turkis', 'mint', 'antracit', 'antrasitt', 'ivory', 'elfenben',
  'bordeaux', 'burgunder', 'petrol', 'oliven', 'oker', 'curry', 'karri',
])

const STOP_WORDS = new Set([
  'med', 'av', 'til', 'og', 'for', 'the', 'of', 'with', 'fra', 'som',
])

const UNIT_WORDS = new Set([
  'cm', 'mm', 'dm', 'm', 'ml', 'cl', 'dl', 'l', 'kg', 'hg', 'g', 'pk', 'stk',
  'pak', 'pack', 'tomme', 'tommer', 'inch', 'liter',
])

export type VariantProduct = {
  id: string
  name: string
  merchant: string
  currentPrice: number
  referencePrice?: number | null
  imageUrl?: string
  productUrl?: string
  score?: { score: number }
  variantCount?: number
}

export type GroupedVariant<T> = T & { variantCount: number }

export function baseProductName(name: string) {
  const tokens = tokenize(name)
  const kept = tokens.filter((token, index) => !isNoiseToken(token, tokens[index - 1]))
  const stem = kept.length >= 2 ? kept : tokens
  return stem.join(' ')
}

/** Shared parent URL, ignoring query strings that only pick a size or colour. */
export function normalizeProductUrl(url: string) {
  try {
    const parsed = new URL(url)
    const path = parsed.pathname.replace(/\/+$/, '') || '/'
    return `${parsed.origin.toLowerCase()}${path.toLowerCase()}`
  } catch {
    return url.split('?')[0].replace(/\/+$/, '').toLowerCase()
  }
}

export function groupVariants<T extends VariantProduct>(products: T[]): GroupedVariant<T>[] {
  const parent = products.map((_, index) => index)
  const find = (index: number): number => {
    let root = index
    while (parent[root] !== root) root = parent[root]
    parent[index] = root
    return root
  }
  const union = (left: number, right: number) => {
    const leftRoot = find(left)
    const rightRoot = find(right)
    if (leftRoot !== rightRoot) parent[rightRoot] = leftRoot
  }
  const remember = (indexByKey: Map<string, number>, key: string, index: number) => {
    const previous = indexByKey.get(key)
    if (previous == null) indexByKey.set(key, index)
    else union(previous, index)
  }

  const byBase = new Map<string, number>()
  const byColorway = new Map<string, number>()
  const byUrl = new Map<string, number>()
  const byImagePrice = new Map<string, number>()
  products.forEach((product, index) => {
    const merchant = fold(product.merchant)
    const stem = baseProductName(product.name)
    if (stem) remember(byBase, `${merchant}|${stem}`, index)

    const signature = stemSignature(stem)
    if (signature) remember(byBase, `${merchant}|sig|${signature}`, index)

    const colorway = colorwayPrefix(stem)
    if (colorway) remember(byColorway, `${merchant}|${colorway}`, index)

    if (product.productUrl) {
      remember(byUrl, `${merchant}|${normalizeProductUrl(product.productUrl)}`, index)
    }

    if (product.imageUrl) {
      remember(byImagePrice, `${merchant}|${normalizeImage(product.imageUrl)}|${product.currentPrice}`, index)
    }
  })

  const groups = new Map<number, T[]>()
  products.forEach((product, index) => {
    const root = find(index)
    const members = groups.get(root) ?? []
    members.push(product)
    groups.set(root, members)
  })

  return [...groups.values()].map((members) => {
    const best = [...members].sort(compareVariants)[0]
    const variantCount = members.reduce((sum, member) => sum + variantSize(member), 0)
    return { ...best, variantCount }
  })
}

function variantSize(product: VariantProduct) {
  return product.variantCount && product.variantCount > 0 ? product.variantCount : 1
}

function compareVariants<T extends VariantProduct>(left: T, right: T) {
  const scoreDiff = (right.score?.score ?? 0) - (left.score?.score ?? 0)
  if (scoreDiff) return scoreDiff
  return discount(right) - discount(left) || left.name.localeCompare(right.name, 'nb')
}

function discount(product: VariantProduct) {
  if (!product.referencePrice || product.referencePrice <= product.currentPrice) return 0
  return 1 - product.currentPrice / product.referencePrice
}

/**
 * Colourway names such as "Char" / "Silence" are not in the colour list.
 * Products that share a long stem and differ only in the last token are treated
 * as the same model. Short titles stay apart so two books do not collapse.
 */
/** Same words in another order, such as "Lateks overmadrass" and "Overmadrass av lateks". */
function stemSignature(stem: string) {
  const tokens = [...new Set(stem.split(' ').filter((token) => token.length >= 3))].sort()
  if (tokens.length < 3) return ''
  const signature = tokens.join(' ')
  return signature.length >= 16 ? signature : ''
}

function colorwayPrefix(stem: string) {
  const tokens = stem.split(' ').filter(Boolean)
  if (tokens.length < 4) return null
  const last = tokens[tokens.length - 1]
  if (!last || last.length < 3 || /^\d+$/.test(last)) return null
  const prefix = tokens.slice(0, -1).join(' ')
  return prefix.length >= 16 ? prefix : null
}

function tokenize(name: string) {
  const normalized = fold(name)
    .replace(/\b\d+(?:\.\d+)?(?:\s*[x]\s*\d+(?:\.\d+)?){1,2}(?:\s*(?:cm|mm|m))?\b/g, ' ')
    .replace(/\b\d+(?:\.\d+)?\s*(?:cm|mm|dm|ml|cl|dl|kg|hg|g|l|m|pk|stk|tommer|tomme|inch)\b/g, ' ')
    .replace(/\b\d+(?:\.\d+)?(?:cm|mm|ml|cl|kg)\b/g, ' ')
    .replace(/\b(?:str|storrelse|size)\s*[a-z0-9]+\b/g, ' ')
  return normalized.split(' ').filter(Boolean)
}

function isNoiseToken(token: string, previous?: string) {
  if (SIZE_WORDS.has(token) || COLOR_WORDS.has(token) || UNIT_WORDS.has(token) || STOP_WORDS.has(token)) return true
  if (/^\d+(?:\.\d+)?(?:cm|mm|ml|cl|kg|g|l|m)$/.test(token)) return true
  if (/^o\d+(?:\.\d+)?$/.test(token)) return true
  if (token === 'x' && previous && (COLOR_WORDS.has(previous) || SIZE_WORDS.has(previous))) return true
  return false
}

function normalizeImage(url: string) {
  try {
    const parsed = new URL(url)
    return `${parsed.origin}${parsed.pathname}`
  } catch {
    return url.split('?')[0]
  }
}

export function fold(value: string) {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/æ/g, 'ae')
    .replace(/ø/g, 'o')
    .replace(/å/g, 'a')
    .replace(/(\d),(\d)/g, '$1.$2')
    .replace(/[^a-z0-9.]+/g, ' ')
    .replace(/\.(?!\d)/g, ' ')
    .trim()
}
