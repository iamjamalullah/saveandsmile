import crypto from 'node:crypto'

const BUCKET = process.env.SUPABASE_STORAGE_BUCKET || 'product-media'

function getSupabaseConfig() {
  const url = (process.env.SUPABASE_URL || '').replace(/\/$/, '')
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || ''
  return { url, key }
}

/**
 * Uploads a WebP (base64 data URL) image directly to Supabase Storage.
 * Enforces .webp extension and safe folder path.
 */
export async function uploadWebpToSupabase(dataUrl, folder = 'general') {
  const { url, key } = getSupabaseConfig()
  if (!url || !key) {
    throw new Error('Supabase Storage is not configured (missing SUPABASE_URL or service key).')
  }

  const match = String(dataUrl || '').match(/^data:(image\/webp|image\/png|image\/jpeg);base64,(.+)$/i)
  if (!match) {
    throw new Error('Invalid image payload. Expected base64 WebP image.')
  }

  const buffer = Buffer.from(match[2], 'base64')
  const safeFolder = String(folder || 'general').replace(/[^a-z0-9_-]/gi, '').toLowerCase() || 'general'
  const fileName = `${safeFolder}/${Date.now()}_${crypto.randomBytes(5).toString('hex')}.webp`

  const uploadEndpoint = `${url}/storage/v1/object/${BUCKET}/${fileName}`
  const res = await fetch(uploadEndpoint, {
    method: 'POST',
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'image/webp',
      'x-upsert': 'true',
    },
    body: buffer,
  })

  if (!res.ok) {
    const errText = await res.text()
    throw new Error(`Supabase Storage upload failed (${res.status}): ${errText}`)
  }

  return `${url}/storage/v1/object/public/${BUCKET}/${fileName}`
}

/**
 * Permanently deletes an uploaded image from Supabase Storage if it belongs to this bucket.
 */
export async function deleteFromSupabase(publicUrl) {
  if (!publicUrl) return false
  const { url, key } = getSupabaseConfig()
  if (!url || !key) return false

  const marker = `/storage/v1/object/public/${BUCKET}/`
  const idx = String(publicUrl).indexOf(marker)
  if (idx === -1) return false

  const objectPath = publicUrl.slice(idx + marker.length)
  if (!objectPath) return false

  try {
    const res = await fetch(`${url}/storage/v1/object/${BUCKET}/${objectPath}`, {
      method: 'DELETE',
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
      },
    })
    return res.ok
  } catch {
    return false
  }
}
