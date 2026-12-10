/**
 * Resolves active gallery images, available colors/designs/sizes, price, SKU, and stock
 * for any combination of Color + Design + Size on a variable product.
 */
export function resolveProductVariation(product, selectedColorId = null, selectedDesignId = null, selectedSizeId = null) {
  if (!product) {
    return {
      images: ['/images/logo.png'],
      price: 0,
      compareAtPrice: null,
      stock: 0,
      sku: '',
      matchedVariant: null,
      availableSizes: [],
      availableColors: [],
    }
  }

  const colors = (product.colors || []).filter((c) => c.isActive !== false)
  const designs = (product.designs || []).filter((d) => d.isActive !== false)
  const sizes = (product.sizes || []).filter((s) => s.isActive !== false)
  const combos = (product.combinations || []).filter((v) => v.isActive !== false)

  const activeColor = colors.find((c) => c.id === selectedColorId) || colors[0] || null
  const activeDesign = designs.find((d) => d.id === selectedDesignId) || designs[0] || null

  // Find matching combinations for selected design & color
  const matchingCombos = combos.filter((v) => {
    const colorMatch = !activeColor || !v.colorId || v.colorId === activeColor.id
    const designMatch = !activeDesign || !v.designId || v.designId === activeDesign.id
    return colorMatch && designMatch
  })

  // Available sizes for current color + design
  const availableSizes = sizes.map((sz) => {
    const comboForSize = matchingCombos.find((v) => !v.sizeId || v.sizeId === sz.id)
    const inStock = combos.length === 0 ? product.stock > 0 : Boolean(comboForSize && comboForSize.stock > 0)
    return {
      ...sz,
      available: combos.length === 0 ? true : Boolean(comboForSize),
      inStock,
      stock: comboForSize ? comboForSize.stock : product.stock,
      variant: comboForSize || null,
    }
  })

  const activeSizeObj =
    availableSizes.find((s) => s.id === selectedSizeId && s.available) ||
    availableSizes.find((s) => s.inStock) ||
    availableSizes[0] ||
    null

  const matchedVariant =
    combos.find(
      (v) =>
        (!activeColor || !v.colorId || v.colorId === activeColor.id) &&
        (!activeDesign || !v.designId || v.designId === activeDesign.id) &&
        (!activeSizeObj || !v.sizeId || v.sizeId === activeSizeObj.id)
    ) ||
    matchingCombos[0] ||
    null

  // Resolve images: Variant image -> Color images -> Design images -> Product images
  let images = []
  if (matchedVariant?.imageUrl) images.push(matchedVariant.imageUrl)
  if (activeColor?.images?.length) images.push(...activeColor.images)
  if (activeDesign?.images?.length) images.push(...activeDesign.images)
  if (activeDesign?.thumbnailUrl && !images.includes(activeDesign.thumbnailUrl)) {
    images.push(activeDesign.thumbnailUrl)
  }
  if (!images.length && product.images?.length) images.push(...product.images)
  if (!images.length) images = ['/images/logo.png']
  images = [...new Set(images)]

  // Resolve independent pricing
  let price = Number(product.price || 0)
  if (activeDesign?.priceOverride !== null && activeDesign?.priceOverride !== undefined) {
    price = Number(activeDesign.priceOverride)
  }
  if (activeColor?.priceOverride !== null && activeColor?.priceOverride !== undefined) {
    price = Number(activeColor.priceOverride)
  }
  if (activeSizeObj?.priceAdjustment) {
    price += Number(activeSizeObj.priceAdjustment)
  }
  if (matchedVariant && matchedVariant.price > 0) {
    price = Number(matchedVariant.price)
  }

  const compareAtPrice = matchedVariant?.compareAtPrice
    ? Number(matchedVariant.compareAtPrice)
    : product.compareAtPrice
    ? Number(product.compareAtPrice)
    : null

  const stock = matchedVariant ? Number(matchedVariant.stock) : Number(product.stock || 0)
  const sku = matchedVariant?.sku || product.sku || ''

  return {
    images,
    price,
    compareAtPrice,
    stock,
    sku,
    matchedVariant,
    activeColor,
    activeDesign,
    activeSize: activeSizeObj,
    availableSizes,
  }
}
