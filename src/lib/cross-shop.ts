import { baseProductName, type VariantProduct } from './variants'

export type CrossShopProduct = VariantProduct & {
  ean?: string | null
  brand?: string | null
  variantCount?: number
  shopCount?: number
}

/**
 * Same product in several shops becomes one card only when a checksum-valid
 * barcode and the names agree. Same shop is left to the variant grouper.
 * A weak or mismatched name stays as its own card.
 */
export function groupAcrossShops<T extends CrossShopProduct>(products: T[]): Array<T & { shopCount: number }> {
  const tagged: Array<T & { shopCount: number; sourceIndex: number }> = []
  const byEan = new Map<string, { product: T; index: number }[]>()

  products.forEach((product, index) => {
    if (!product.ean || !isReliableGtin(product.ean)) {
      tagged.push({ ...product, shopCount: 1, sourceIndex: index })
      return
    }
    const list = byEan.get(product.ean) ?? []
    list.push({ product, index })
    byEan.set(product.ean, list)
  })

  for (const items of byEan.values()) {
    for (const members of cluster(items.map((item) => item.product))) {
      const winner = [...members].sort(compareOffers)[0]
      const sourceIndex = items.find((item) => item.product === winner)?.index ?? 0
      const shops = new Set(members.map((item) => fold(item.merchant)))
      tagged.push({ ...winner, shopCount: shops.size, sourceIndex })
    }
  }

  return tagged
    .sort((left, right) => left.sourceIndex - right.sourceIndex)
    .map((item) => {
      const product: T & { shopCount: number; sourceIndex?: number } = { ...item }
      delete product.sourceIndex
      return product as T & { shopCount: number }
    })
}

export function isReliableGtin(value: string) {
  if (!/^\d{8}$|^\d{12}$|^\d{13}$|^\d{14}$/.test(value)) return false
  if (/^(\d)\1+$/.test(value)) return false
  return gtinCheckDigit(value)
}

export function productNamesAgree(left: string, right: string) {
  const a = baseProductName(left)
  const b = baseProductName(right)
  if (!a || !b) return false
  if (a === b && a.length >= 10) return true
  const leftTokens = significantTokens(a)
  const rightTokens = new Set(significantTokens(b))
  if (leftTokens.length < 2 || rightTokens.size < 2) return false
  const shared = leftTokens.filter((token) => rightTokens.has(token)).length
  const union = new Set([...leftTokens, ...rightTokens]).size
  return shared >= 2 && shared / union >= 0.75
}

function cluster<T extends CrossShopProduct>(items: T[]) {
  const used = new Set<number>()
  const groups: T[][] = []
  for (let index = 0; index < items.length; index += 1) {
    if (used.has(index)) continue
    const group = [items[index]]
    used.add(index)
    for (let other = index + 1; other < items.length; other += 1) {
      if (used.has(other)) continue
      if (group.every((member) => canPair(member, items[other]))) {
        group.push(items[other])
        used.add(other)
      }
    }
    groups.push(group)
  }
  return groups
}

function canPair(left: CrossShopProduct, right: CrossShopProduct) {
  if (fold(left.merchant) === fold(right.merchant)) return false
  if (!brandsAgree(left.brand, right.brand)) return false
  return productNamesAgree(left.name, right.name)
}

function brandsAgree(left?: string | null, right?: string | null) {
  if (!left || !right) return true
  return fold(left) === fold(right)
}

function significantTokens(name: string) {
  return name.split(' ').filter((token) => token.length >= 4)
}

function compareOffers(left: CrossShopProduct, right: CrossShopProduct) {
  if (left.currentPrice !== right.currentPrice) return left.currentPrice - right.currentPrice
  const scoreDiff = (right.score?.score ?? 0) - (left.score?.score ?? 0)
  if (scoreDiff) return scoreDiff
  return left.name.localeCompare(right.name, 'nb')
}

function fold(value: string) {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/æ/g, 'ae')
    .replace(/ø/g, 'o')
    .replace(/å/g, 'a')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

function gtinCheckDigit(digits: string) {
  const nums = digits.split('').map(Number)
  const check = nums.pop()
  if (check == null) return false
  let sum = 0
  for (let index = 0; index < nums.length; index += 1) {
    const fromRight = nums.length - index
    sum += nums[index] * (fromRight % 2 === 1 ? 3 : 1)
  }
  return (10 - (sum % 10)) % 10 === check
}
