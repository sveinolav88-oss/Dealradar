import { baseProductName, type VariantProduct } from './variants'

export type CrossShopProduct = VariantProduct & {
  ean?: string | null
  brand?: string | null
  variantCount?: number
  shopCount?: number
}

/**
 * Same product in several shops becomes one card when a checksum-valid
 * barcode and the names agree, or when the normalised title stem is the same.
 * Same shop is left to the variant grouper.
 */
export function groupAcrossShops<T extends CrossShopProduct>(products: T[]): Array<T & { shopCount: number }> {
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

  const byEan = new Map<string, number[]>()
  const byStem = new Map<string, number[]>()
  products.forEach((product, index) => {
    if (product.ean && isReliableGtin(product.ean)) {
      const list = byEan.get(product.ean) ?? []
      list.push(index)
      byEan.set(product.ean, list)
    }
    const stem = baseProductName(product.name)
    if (stem.length >= 12) {
      const list = byStem.get(stem) ?? []
      list.push(index)
      byStem.set(stem, list)
    }
  })

  for (const indexes of byEan.values()) mergeCluster(products, indexes, union, true)
  for (const indexes of byStem.values()) mergeCluster(products, indexes, union, false)

  const groups = new Map<number, number[]>()
  products.forEach((_, index) => {
    const root = find(index)
    const members = groups.get(root) ?? []
    members.push(index)
    groups.set(root, members)
  })

  return [...groups.values()].map((indexes) => {
    const members = indexes.map((index) => products[index])
    const winner = [...members].sort(compareOffers)[0]
    const shops = new Set(members.map((item) => fold(item.merchant)))
    const variantCount = members.reduce((sum, member) => sum + (member.variantCount && member.variantCount > 0 ? member.variantCount : 1), 0)
    const sourceIndex = Math.min(...indexes)
    return { product: { ...winner, shopCount: shops.size, variantCount }, sourceIndex }
  })
    .sort((left, right) => left.sourceIndex - right.sourceIndex)
    .map((entry) => entry.product)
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

function mergeCluster<T extends CrossShopProduct>(
  products: T[],
  indexes: number[],
  union: (left: number, right: number) => void,
  requireNameAgree: boolean,
) {
  for (let left = 0; left < indexes.length; left += 1) {
    for (let right = left + 1; right < indexes.length; right += 1) {
      const a = products[indexes[left]]
      const b = products[indexes[right]]
      if (canPair(a, b, requireNameAgree)) union(indexes[left], indexes[right])
    }
  }
}

function canPair(left: CrossShopProduct, right: CrossShopProduct, requireNameAgree: boolean) {
  if (fold(left.merchant) === fold(right.merchant)) return false
  if (!brandsAgree(left.brand, right.brand)) return false
  if (requireNameAgree) return productNamesAgree(left.name, right.name)
  const stem = baseProductName(left.name)
  return stem.length >= 12 && stem === baseProductName(right.name)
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
