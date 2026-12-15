const SIZE_WORDS = new Set([
  'xxs', 'xs', 's', 'm', 'l', 'xl', 'xxl', 'xxxl', '2xl', '3xl', '4xl', '5xl',
  'small', 'medium', 'large', 'eu', 'uk', 'us', 'os', 'onesize', 'one', 'size',
  'junior', 'dame', 'herre', 'barn', 'unisex', 'kids', 'kid', 'youth', 'regular',
])

const COLOR_WORDS = new Set([
  'sort', 'hvit', 'bla', 'rod', 'gronn', 'gul', 'rosa', 'beige', 'brun', 'lilla',
  'oransje', 'marine', 'navy', 'black', 'white', 'blue', 'red', 'green', 'grey',
  'gray', 'gunmetal', 'cappuccino', 'sapphire', 'washed', 'dark', 'night', 'light',
  'mork', 'lys', 'gra', 'cream', 'sand', 'olive', 'khaki', 'pink', 'purple',
  'brown', 'yellow', 'orange', 'multi', 'multicolor', 'farge', 'mountain',
])

export type VariantProduct = {
  id: string
  name: string
  merchant: string
  currentPrice: number
  referencePrice?: number | null
  imageUrl?: string
  score?: { score: number }
}

export type GroupedVariant<T> = T & { variantCount: number }

export function baseProductName(name: string) {
  const parts = name.split(/\s+[-–|]\s+|\s*,\s*/).map((part) => part.trim()).filter(Boolean)
  while (parts.length > 1 && isVariantToken(parts[parts.length - 1])) parts.pop()
  return fold(parts.join(' '))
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

  const byBase = new Map<string, number>()
  const byImagePrice = new Map<string, number>()
  products.forEach((product, index) => {
    const baseKey = `${fold(product.merchant)}|${baseProductName(product.name)}`
    const previousBase = byBase.get(baseKey)
    if (previousBase == null) byBase.set(baseKey, index)
    else union(previousBase, index)

    if (product.imageUrl) {
      const imageKey = `${fold(product.merchant)}|${normalizeImage(product.imageUrl)}|${product.currentPrice}`
      const previousImage = byImagePrice.get(imageKey)
      if (previousImage == null) byImagePrice.set(imageKey, index)
      else union(previousImage, index)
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
    return { ...best, variantCount: members.length }
  })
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

function isVariantToken(token: string) {
  const folded = fold(token)
  if (!folded) return false
  const words = folded.split(' ')
  if (words.every((word) => SIZE_WORDS.has(word) || COLOR_WORDS.has(word) || /^\d+$/.test(word))) return true
  if (/^(eu|uk|us)\s*[a-z0-9]+$/.test(folded)) return true
  if (/^[a-z]{1,4}\(\d+\)$/.test(folded.replace(/\s/g, ''))) return true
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

function fold(value: string) {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}
