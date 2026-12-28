import { shippingFee, shippingLabel, shippingMode } from './shipping.js'
import { flavorData, defaultFlavorsForGroup } from './flavorCatalog.js'
import { flavorImageById } from './flavorImages.js'
import { createContext, useContext, useEffect, useMemo, useState } from 'react'

export const OffersPreviewContext = createContext(null)

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY
const CACHE_PREFIX = 'ht_offers_v3_'
const TIMEOUT_MS = 6000

// Light REST reader (no supabase-js download): same public data, one request.
export async function restSelect(path, signal) {
  if (!SUPABASE_URL || !SUPABASE_KEY) return { data: null, error: 'not-configured' }
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` },
      signal,
    })
    if (!res.ok) return { data: null, error: res.status }
    return { data: await res.json(), error: null }
  } catch (error) {
    return { data: null, error }
  }
}

// Cola site combo offers ("2 سبريد … + 30 كانز …") saved without bundle components in the
// dashboard: build them here so the customer picks the spread jars AND distributes the cans.
function autoComboSelection(row, site) {
  if (site !== 'cola' || row.selection) return null
  const name = String(row.name || '')
  const spread = name.match(/(\d+)\s*(?:برطمان\s*)?سبريد/)
  if (!spread) return null
  const cans = name.match(/(\d+)\s*كان[زس]/)
  const spreadQty = Number(spread[1])
  const cansQty = Number(cans?.[1] || row.units) || 0
  if (!spreadQty) return null
  const items = [{ key: 'spread', label: 'سبريد', qty: spreadQty, choose: spreadQty, group: 'spread' }]
  if (cansQty) items.push({ key: 'cola', label: 'كانز كولا', qty: cansQty, choose: cansQty, group: 'cola' })
  return { version: 1, mode: 'components', items }
}

function withFlavorImages(list, selection) {
  const base = Array.isArray(list) ? list.filter(f => f && typeof f === 'object') : []
  const groups = (selection?.items || []).map(i => i.group)
  const out = base.map(f => ({ ...f, group: f.group || 'cola' }))
  // the dashboard list for these offers only has cola flavors → add the spread flavors
  for (const g of groups) {
    if (!out.some(f => f.group === g)) out.push(...defaultFlavorsForGroup(g))
  }
  return out.map(f => ({ ...f, image: f.image || flavorImageById[f.group]?.[f.id] }))
}

export function mapOffer(row, local, site = row.site) {
  const price = Number(row.price)
  const originalPrice = Number(row.original_price)
  const shared = Boolean(row.shared_id && row.shared_id !== row.id)

  return {
    id: row.slug,
    name: row.name,
    badge: row.badge || '',
    description: row.description || '',
    note: row.note || '',
    price,
    originalPrice,
    saving: Math.max(0, originalPrice - price),
    units: row.units,
    unitsLabel: row.units_label || `${row.units} قطعة`,
    ...(() => {
      const auto = autoComboSelection(row, site)
      const selection = row.selection || auto
      const raw = auto || row.selection ? withFlavorImages(row.flavors, selection) : row.flavors
      return flavorData(raw, site, row.slug, local, selection, shared)
    })(),
    image: row.image_url || local?.image || null,
    accent: row.accent,
    deliveryNote: shippingLabel(row, site),
    shippingFee: shippingFee(row, site),
    shippingMode: shippingMode(row, site),
    freeShipping: shippingFee(row, site) === 0,
  }
}

function readCache(site) {
  try {
    const parsed = JSON.parse(localStorage.getItem(CACHE_PREFIX + site))
    return Array.isArray(parsed) ? parsed : null
  } catch {
    return null
  }
}

// Keep localBundles stable at module scope. Cache raw rows so local image URLs
// always come from the current build, including after a deployment.
export function useOffers(site, localBundles) {
  const preview = useContext(OffersPreviewContext)
  const previewRows = preview?.site === site ? preview.rows : null
  const [rows, setRows] = useState(() => previewRows ? null : readCache(site))
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (previewRows) return
    let cancelled = false
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)

    ;(async () => {
      try {
        const { data, error } = await restSelect(
          `offers?select=*&site=eq.${encodeURIComponent(site)}&is_active=eq.true&order=sort_order.asc`,
          controller.signal,
        )
        if (cancelled || error || !Array.isArray(data)) return
        setRows(data)
        try {
          localStorage.setItem(CACHE_PREFIX + site, JSON.stringify(data))
        } catch { /* Storage can be disabled or full. */ }
      } catch {
        // Keep cached or local offers if configuration or the request fails.
      } finally {
        clearTimeout(timer)
        if (!cancelled) setReady(true)
      }
    })()

    return () => {
      cancelled = true
      clearTimeout(timer)
      controller.abort()
    }
  }, [site, previewRows])

  const bundles = useMemo(() => {
    const selectedRows = previewRows || rows
    if (!selectedRows) return localBundles.map(b => ({ ...b, ...flavorData(b.flavors, site, b.id, b, b.selection) }))
    const localBySlug = Object.fromEntries(localBundles.map((b) => [b.id, b]))
    return selectedRows.map((row) => mapOffer(row, localBySlug[row.slug], site))
  }, [rows, previewRows, localBundles, site])

  return { bundles, ready: Boolean(previewRows) || ready }
}
