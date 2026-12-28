// Abandoned cart capture → Supabase (same project as landing_dashboard).
// Saves what the customer typed in the checkout form (debounced), and marks it
// "ordered" when they confirm. Viewed in landing_dashboard → «سلات متروكة».

const AC_URL = import.meta.env.VITE_DASHBOARD_SUPABASE_URL || 'https://aetvhubmfizgklgvlays.supabase.co'
const AC_KEY = import.meta.env.VITE_DASHBOARD_SUPABASE_KEY || 'sb_publishable_ewMKrI3GLRrIZ6JGH1KzdQ_IP4IZNVM'
// v2: new key so tabs that already ordered with the old id start a fresh cart
const SID_KEY = 'ht_ac_sid2'

export function cartSessionId() {
  try {
    let id = sessionStorage.getItem(SID_KEY)
    if (!id) {
      id = (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`)
      sessionStorage.setItem(SID_KEY, id)
    }
    return id
  } catch {
    return `${Date.now()}-${Math.random().toString(36).slice(2)}`
  }
}

/** Fire-and-forget save. Never throws, never blocks the order. */
export function saveAbandonedCart(data) {
  try {
    const payload = {
      session_id: cartSessionId(),
      page_url: typeof location !== 'undefined' ? location.href : null,
      ...data,
      total: data.total != null ? String(data.total) : '',
    }
    fetch(`${AC_URL}/rest/v1/rpc/save_abandoned_cart`, {
      method: 'POST',
      keepalive: true,
      headers: {
        'Content-Type': 'application/json',
        apikey: AC_KEY,
        Authorization: `Bearer ${AC_KEY}`,
      },
      body: JSON.stringify({ p: payload }),
    }).catch(() => {})
  } catch {
    /* ignore */
  }
}

/** After an order: the next cart in this tab gets a new row (not merged into the ordered one). */
export function resetCartSession() {
  try { sessionStorage.removeItem(SID_KEY) } catch { /* ignore */ }
}

/** Worth saving once there's a phone we can call (or at least 8 digits typed). */
export function hasContact(phone) {
  return String(phone || '').replace(/\D/g, '').length >= 8
}
