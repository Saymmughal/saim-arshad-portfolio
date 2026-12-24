import type { Config, Context } from '@netlify/functions'
import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js'

type Json = Record<string, unknown>

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
  'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
}

function env(name: string): string {
  return Netlify.env.get(name) || process.env[name] || ''
}

function json(data: unknown, status = 200) {
  return Response.json({ success: status < 400, data }, { status, headers: corsHeaders })
}

function fail(message: string, status = 400) {
  return Response.json(
    { success: false, error: { message }, message },
    { status, headers: corsHeaders },
  )
}

function dbFail(error: { message: string; code?: string }) {
  if (error.code === '23505') return fail('This record already exists.', 409)
  return fail(error.message, 500)
}

function text(value: unknown) {
  return String(value || '').trim()
}

function isEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= 254
}

function normalizedEmail(value: unknown) {
  return text(value).toLowerCase()
}

const TESTIMONIAL_IMAGE_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}

function testimonialAvatarPrefix() {
  return `${env('SUPABASE_URL')}/storage/v1/object/public/uploads/testimonials/`
}

function isStoredTestimonialAvatar(url: string) {
  return !url || url.startsWith(testimonialAvatarPrefix())
}

function pick(body: Json, keys: string[]) {
  const payload: Json = {}
  for (const key of keys) {
    if (key in body) payload[key] = body[key]
  }
  return payload
}

async function findDuplicate(
  supabase: SupabaseClient,
  table: string,
  filters: Record<string, string>,
  excludeId?: string,
) {
  let query = supabase.from(table).select('id')
  for (const [column, value] of Object.entries(filters)) {
    query = query.ilike(column, value)
  }
  if (excludeId) query = query.neq('id', excludeId)
  const { data } = await query.limit(1)
  return Boolean(data?.length)
}

function getSupabase(token?: string | null): SupabaseClient {
  const url = env('SUPABASE_URL')
  const key = env('SUPABASE_ANON_KEY')
  if (!url || !key) {
    throw new Error('Supabase environment variables are missing.')
  }
  return createClient(url, key, {
    global: token ? { headers: { Authorization: `Bearer ${token}` } } : undefined,
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

function bearer(req: Request): string | null {
  const header = req.headers.get('authorization') || ''
  if (!header.toLowerCase().startsWith('bearer ')) return null
  return header.slice(7).trim() || null
}

async function requireAdmin(req: Request): Promise<{ supabase: SupabaseClient; user: User } | Response> {
  const token = bearer(req)
  if (!token) return fail('Authentication required.', 401)
  const supabase = getSupabase(token)
  const { data, error } = await supabase.auth.getUser(token)
  if (error || !data.user) return fail('Invalid or expired session.', 401)
  const { data: admin } = await supabase
    .from('admin_users')
    .select('user_id')
    .eq('user_id', data.user.id)
    .maybeSingle()
  if (!admin) return fail('Admin access required.', 403)
  return { supabase, user: data.user }
}

function pathParts(url: URL): string[] {
  return url.pathname
    .replace(/^\/\.netlify\/functions\/api\/?/, '')
    .replace(/^\/api\/?/, '')
    .split('/')
    .filter(Boolean)
}

async function readJson(req: Request): Promise<Json> {
  try {
    return (await req.json()) as Json
  } catch {
    return {}
  }
}

function sanitizeRecord(table: string, body: Json): Json {
  if (table === 'skills') {
    return {
      name: text(body.name),
      level: Number(body.level || 0),
      category: body.category === 'soft' ? 'soft' : 'technical',
      sort_order: Number(body.sort_order || 0),
    }
  }
  if (table === 'projects') {
    const technologies = Array.isArray(body.technologies)
      ? body.technologies.map((item) => text(item)).filter(Boolean)
      : text(body.technologies)
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean)
    return {
      title: text(body.title),
      description: text(body.description),
      technologies,
      image_url: text(body.image_url),
      app_store_url: text(body.app_store_url),
      play_store_url: text(body.play_store_url),
      github_url: text(body.github_url),
      featured: Boolean(body.featured),
      sort_order: Number(body.sort_order || 0),
    }
  }
  if (table === 'experiences') {
    return {
      type: body.type === 'education' ? 'education' : 'work',
      title: text(body.title),
      company: text(body.company),
      location: text(body.location),
      start_date: text(body.start_date) || null,
      end_date: text(body.end_date) || null,
      current: Boolean(body.current),
      description: text(body.description),
      sort_order: Number(body.sort_order || 0),
    }
  }
  if (table === 'certificates') {
    return {
      title: text(body.title),
      issuer: text(body.issuer),
      issue_date: text(body.issue_date) || null,
      credential_id: text(body.credential_id),
      credential_url: text(body.credential_url),
      image_url: text(body.image_url),
      sort_order: Number(body.sort_order || 0),
    }
  }
  if (table === 'testimonials') {
    return {
      name: text(body.name),
      title: text(body.title),
      company: text(body.company),
      content: text(body.content),
      rating: Number(body.rating || 5),
      avatar_url: text(body.avatar_url),
      email: normalizedEmail(body.email),
      status: text(body.status) || 'pending',
    }
  }
  return body
}

async function duplicateMessage(
  supabase: SupabaseClient,
  table: string,
  payload: Json,
  excludeId?: string,
) {
  if (table === 'skills') {
    const exists = await findDuplicate(
      supabase,
      'skills',
      { name: text(payload.name), category: text(payload.category) },
      excludeId,
    )
    return exists ? 'A skill with this name and category already exists.' : ''
  }
  if (table === 'projects') {
    const exists = await findDuplicate(supabase, 'projects', { title: text(payload.title) }, excludeId)
    return exists ? 'A project with this title already exists.' : ''
  }
  if (table === 'experiences') {
    let query = supabase
      .from('experiences')
      .select('id')
      .eq('type', text(payload.type) || 'work')
      .ilike('title', text(payload.title))
      .ilike('company', text(payload.company))
    if (excludeId) query = query.neq('id', excludeId)
    const { data } = await query.limit(1)
    return data?.length ? 'This experience or education entry already exists.' : ''
  }
  if (table === 'certificates') {
    let query = supabase
      .from('certificates')
      .select('id')
      .ilike('title', text(payload.title))
      .ilike('issuer', text(payload.issuer))
    if (excludeId) query = query.neq('id', excludeId)
    const { data } = await query.limit(1)
    return data?.length ? 'A certificate with this title and issuer already exists.' : ''
  }
  if (table === 'testimonials') {
    const email = normalizedEmail(payload.email)
    if (!email) return ''
    let query = supabase.from('testimonials').select('id').ilike('email', email)
    if (excludeId) query = query.neq('id', excludeId)
    const { data } = await query.limit(1)
    return data?.length ? 'A testimonial with this email already exists.' : ''
  }
  return ''
}

export default async (req: Request, _context: Context) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders })
  }

  try {
    const url = new URL(req.url)
    const parts = pathParts(url)
    const resource = parts[0] || ''
    const id = parts[1]
    const action = parts[2]
    const supabase = getSupabase()

    if (resource === 'health' && req.method === 'GET') {
      return json({ status: 'ok' })
    }

    if (resource === 'auth' && id === 'login' && req.method === 'POST') {
      const body = await readJson(req)
      const email = String(body.email || '')
      const password = String(body.password || '')
      const authClient = getSupabase()
      const { data, error } = await authClient.auth.signInWithPassword({ email, password })
      if (error || !data.session || !data.user) return fail('Invalid email or password.', 401)
      const adminClient = getSupabase(data.session.access_token)
      const { data: admin } = await adminClient
        .from('admin_users')
        .select('user_id')
        .eq('user_id', data.user.id)
        .maybeSingle()
      if (!admin) return fail('This account is not an admin.', 403)
      return json({
        token: data.session.access_token,
        user: { id: data.user.id, email: data.user.email },
      })
    }

    if (resource === 'auth' && id === 'logout' && req.method === 'POST') {
      return json({ ok: true })
    }

    if (resource === 'auth' && id === 'me' && req.method === 'GET') {
      const admin = await requireAdmin(req)
      if (admin instanceof Response) return admin
      return json({ id: admin.user.id, email: admin.user.email })
    }

    if (resource === 'auth' && id === 'password' && req.method === 'POST') {
      const admin = await requireAdmin(req)
      if (admin instanceof Response) return admin
      const body = await readJson(req)
      const currentPassword = String(body.current_password || '')
      const newPassword = String(body.new_password || '')
      if (newPassword.length < 8) return fail('New password must be at least 8 characters.')
      if (currentPassword === newPassword) return fail('New password must be different from the current password.')
      const email = admin.user.email || ''
      const check = await getSupabase().auth.signInWithPassword({ email, password: currentPassword })
      if (check.error) return fail('Current password is incorrect.', 401)
      const token = bearer(req)
      const response = await fetch(`${env('SUPABASE_URL')}/auth/v1/user`, {
        method: 'PUT',
        headers: {
          apikey: env('SUPABASE_ANON_KEY'),
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ password: newPassword, current_password: currentPassword }),
      })
      if (!response.ok) {
        const payload = (await response.json().catch(() => ({}))) as { msg?: string; error_description?: string }
        return fail(payload.msg || payload.error_description || 'Could not update password.', 400)
      }
      return json({ ok: true })
    }

    if (resource === 'auth' && id === 'forgot' && req.method === 'POST') {
      const body = await readJson(req)
      const email = text(body.email)
      if (!email) return fail('Email is required.')
      const origin = req.headers.get('origin') || new URL(req.url).origin
      await getSupabase().auth.resetPasswordForEmail(email, { redirectTo: `${origin}/admin` })
      return json({ ok: true })
    }

    if (resource === 'auth' && id === 'recover' && req.method === 'POST') {
      const body = await readJson(req)
      const accessToken = String(body.access_token || '')
      const newPassword = String(body.new_password || '')
      if (!accessToken) return fail('Recovery session is missing.', 401)
      if (newPassword.length < 8) return fail('New password must be at least 8 characters.')
      const recoveryClient = getSupabase(accessToken)
      const { data: userData, error: userError } = await recoveryClient.auth.getUser(accessToken)
      if (userError || !userData.user) return fail('Recovery session is invalid or expired.', 401)
      const { data: admin } = await recoveryClient
        .from('admin_users')
        .select('user_id')
        .eq('user_id', userData.user.id)
        .maybeSingle()
      if (!admin) return fail('This account is not an admin.', 403)
      const response = await fetch(`${env('SUPABASE_URL')}/auth/v1/user`, {
        method: 'PUT',
        headers: {
          apikey: env('SUPABASE_ANON_KEY'),
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ password: newPassword }),
      })
      if (!response.ok) {
        const payload = (await response.json().catch(() => ({}))) as { msg?: string; error_description?: string }
        return fail(payload.msg || payload.error_description || 'Could not reset password.', 400)
      }
      return json({ ok: true })
    }

    if (resource === 'profile' && req.method === 'GET') {
      const { data, error } = await supabase.from('profile').select('*').limit(1).maybeSingle()
      if (error) return fail(error.message, 500)
      return json(data)
    }

    if (resource === 'cv' && req.method === 'GET') {
      const { data, error } = await supabase.from('profile').select('name, cv_url, cv_name').limit(1).maybeSingle()
      if (error) return fail(error.message, 500)
      const cvUrl = text(data?.cv_url)
      if (!cvUrl) return fail('Resume is not available.', 404)
      const drive = cvUrl.match(/drive\.google\.com\/file\/d\/([^/]+)/)
      const source = drive ? `https://drive.google.com/uc?export=download&id=${drive[1]}` : cvUrl
      const file = await fetch(source)
      if (!file.ok) return fail('Resume could not be downloaded.', 502)
      const bytes = await file.arrayBuffer()
      const type = file.headers.get('content-type') || 'application/octet-stream'
      if (type.includes('text/html')) return fail('Resume could not be downloaded.', 502)
      const signature = new Uint8Array(bytes.slice(0, 4))
      const isPdf = signature[0] === 0x25 && signature[1] === 0x50 && signature[2] === 0x44 && signature[3] === 0x46
      const storedName = text(data?.cv_name)
      const fromUrl = decodeURIComponent(cvUrl.split('/').pop()?.split('?')[0] || '')
      const filename = /\.pdf$/i.test(storedName)
        ? storedName
        : /\.pdf$/i.test(fromUrl)
          ? fromUrl
          : `${text(data?.name).replace(/\s+/g, '-') || 'Resume'}-CV.pdf`
      const inline = url.searchParams.get('view') === '1'
      const safeName = filename.replace(/"/g, '').replace(/[\r\n]/g, '')
      return new Response(bytes, {
        status: 200,
        headers: {
          ...corsHeaders,
          'Content-Type': isPdf ? 'application/pdf' : type,
          'Content-Disposition': `${inline ? 'inline' : 'attachment'}; filename="${safeName}"`,
        },
      })
    }

    if (resource === 'profile' && req.method === 'PUT') {
      const admin = await requireAdmin(req)
      if (admin instanceof Response) return admin
      const body = await readJson(req)
      const { data: current } = await admin.supabase.from('profile').select('id').limit(1).maybeSingle()
      const payload = { ...body, updated_at: new Date().toISOString() }
      const query = current
        ? admin.supabase.from('profile').update(payload).eq('id', current.id).select('*').single()
        : admin.supabase.from('profile').insert(payload).select('*').single()
      const { data, error } = await query
      if (error) return fail(error.message, 500)
      return json(data)
    }

    if (resource === 'skills' && req.method === 'GET' && !id) {
      const { data, error } = await supabase.from('skills').select('*').order('sort_order')
      if (error) return fail(error.message, 500)
      return json(data || [])
    }

    if (resource === 'projects' && req.method === 'GET' && !id) {
      let query = supabase.from('projects').select('*').order('sort_order')
      const featured = url.searchParams.get('featured')
      if (featured === 'true') query = query.eq('featured', true)
      const { data, error } = await query
      if (error) return fail(error.message, 500)
      return json(data || [])
    }

    if (resource === 'experiences' && id === 'summary' && req.method === 'GET') {
      const { data, error } = await supabase.rpc('total_work_experience')
      if (error) return fail(error.message, 500)
      const summary = Array.isArray(data) ? data[0] : data
      return json(summary || { as_of: null, years: 0, months: 0, days: 0, label: '0+ Years' })
    }

    if (resource === 'experiences' && req.method === 'GET' && !id) {
      const { data, error } = await supabase.from('experiences').select('*').order('sort_order')
      if (error) return fail(error.message, 500)
      return json(data || [])
    }

    if (resource === 'certificates' && req.method === 'GET' && !id) {
      const { data, error } = await supabase.from('certificates').select('*').order('sort_order')
      if (error) return fail(error.message, 500)
      return json(data || [])
    }

    if (resource === 'testimonials' && req.method === 'GET' && !id) {
      const { data, error } = await supabase
        .from('testimonials')
        .select('id, name, title, company, content, rating, avatar_url, status, created_at')
        .eq('status', 'approved')
        .order('created_at', { ascending: false })
      if (error) return fail(error.message, 500)
      return json(data || [])
    }

    if (resource === 'testimonials' && id === 'all' && req.method === 'GET') {
      const admin = await requireAdmin(req)
      if (admin instanceof Response) return admin
      let query = admin.supabase.from('testimonials').select('*').order('created_at', { ascending: false })
      const status = url.searchParams.get('status')
      if (status && status !== 'all') query = query.eq('status', status)
      const { data, error } = await query
      if (error) return fail(error.message, 500)
      return json(data || [])
    }

    if (resource === 'testimonials' && id === 'avatar' && req.method === 'POST') {
      const form = await req.formData()
      const file = form.get('file')
      if (!(file instanceof File)) return fail('Image file is required.')
      const ext = TESTIMONIAL_IMAGE_TYPES[file.type]
      if (!ext) return fail('Please upload a PNG, JPG, or WebP image.')
      if (file.size > 2 * 1024 * 1024) return fail('Image must be 2 MB or smaller.')
      const path = `testimonials/testimonials_${Date.now()}.${ext}`
      const buffer = Buffer.from(await file.arrayBuffer())
      const { error } = await supabase.storage.from('uploads').upload(path, buffer, {
        contentType: file.type,
        upsert: false,
      })
      if (error) return fail(error.message, 500)
      const { data } = supabase.storage.from('uploads').getPublicUrl(path)
      return json({ url: data.publicUrl })
    }

    if (resource === 'testimonials' && req.method === 'POST' && !id) {
      const body = await readJson(req)
      const avatarUrl = text(body.avatar_url)
      if (!isStoredTestimonialAvatar(avatarUrl)) return fail('Testimonial image must be uploaded with the form.')
      const payload = {
        name: text(body.name),
        title: text(body.title),
        company: text(body.company),
        email: normalizedEmail(body.email),
        content: text(body.content),
        rating: Number(body.rating || 5),
        avatar_url: avatarUrl,
        status: 'pending',
      }
      if (!payload.name || !payload.title || !payload.company || !payload.email || !payload.content) {
        return fail('Name, title, company, email, and testimonial text are required.')
      }
      if (!isEmail(payload.email)) return fail('Please enter a valid email address.')
      if (payload.content.trim().split(/\s+/).length > 250) return fail('Your experience must be 250 words or fewer.')
      const { error } = await supabase.from('testimonials').insert(payload)
      if (error?.code === '23505') return fail('A testimonial with this email already exists.', 409)
      if (error) return dbFail(error)
      return json({ ok: true }, 201)
    }

    if (resource === 'contacts' && req.method === 'POST' && !id) {
      const body = await readJson(req)
      const payload = {
        name: text(body.name),
        email: text(body.email),
        subject: text(body.subject),
        message: text(body.message),
      }
      if (!payload.name || !payload.email || !payload.message) return fail('Name, email, and message are required.')
      const { error } = await supabase.from('contacts').insert(payload)
      if (error?.code === '23505') return fail('This message was already sent.', 409)
      if (error) return dbFail(error)
      return json({ ok: true }, 201)
    }

    const adminResources = ['skills', 'projects', 'experiences', 'certificates', 'contacts']
    if (adminResources.includes(resource) || resource === 'testimonials' || resource === 'admin' || resource === 'upload') {
      const admin = await requireAdmin(req)
      if (admin instanceof Response) return admin

      if (resource === 'admin' && id === 'stats' && req.method === 'GET') {
        const [projects, skills, certificates, testimonials, pending, contacts] = await Promise.all([
          admin.supabase.from('projects').select('id', { count: 'exact', head: true }),
          admin.supabase.from('skills').select('id', { count: 'exact', head: true }),
          admin.supabase.from('certificates').select('id', { count: 'exact', head: true }),
          admin.supabase.from('testimonials').select('id', { count: 'exact', head: true }),
          admin.supabase.from('testimonials').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
          admin.supabase.from('contacts').select('id', { count: 'exact', head: true }),
        ])
        return json({
          projects: projects.count || 0,
          skills: skills.count || 0,
          certificates: certificates.count || 0,
          testimonials: testimonials.count || 0,
          pendingTestimonials: pending.count || 0,
          contacts: contacts.count || 0,
        })
      }

      if (resource === 'contacts' && req.method === 'GET' && !id) {
        const { data, error } = await admin.supabase.from('contacts').select('*').order('created_at', { ascending: false })
        if (error) return fail(error.message, 500)
        return json(data || [])
      }

      if (resource === 'contacts' && id && req.method === 'DELETE') {
        const { error } = await admin.supabase.from('contacts').delete().eq('id', id)
        if (error) return fail(error.message, 500)
        return json({ ok: true })
      }

      if (resource === 'testimonials' && id && action === 'status' && req.method === 'PUT') {
        const body = await readJson(req)
        const status = String(body.status || 'pending')
        if (status === 'rejected') {
          const { error } = await admin.supabase.from('testimonials').delete().eq('id', id)
          if (error) return fail(error.message, 500)
          return json({ ok: true })
        }
        const { data, error } = await admin.supabase
          .from('testimonials')
          .update({ status })
          .eq('id', id)
          .select('*')
          .single()
        if (error) return fail(error.message, 500)
        return json(data)
      }

      if (resource === 'upload' && req.method === 'POST') {
        const form = await req.formData()
        const file = form.get('file')
        const folder = String(form.get('folder') || 'uploads')
        if (!(file instanceof File)) return fail('File is required.')
        if (folder === 'avatar') {
          if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
            return fail('Please upload a PNG, JPG, or WebP image.')
          }
          if (file.size > 5 * 1024 * 1024) return fail('Profile picture must be 5 MB or smaller.')
        }
        if (folder === 'cv') {
          const extName = file.name.split('.').pop()?.toLowerCase() || ''
          if (file.type !== 'application/pdf' && extName !== 'pdf') {
            return fail('Please upload a PDF resume.')
          }
          if (file.size > 10 * 1024 * 1024) return fail('Resume must be 10 MB or smaller.')
        }
        const ext = file.name.split('.').pop() || 'bin'
        const path = `${folder}/${folder}_${Date.now()}.${ext}`
        const buffer = Buffer.from(await file.arrayBuffer())
        const { error } = await admin.supabase.storage.from('uploads').upload(path, buffer, {
          contentType: file.type,
          upsert: true,
        })
        if (error) return fail(error.message, 500)
        const { data } = admin.supabase.storage.from('uploads').getPublicUrl(path)
        return json({ url: data.publicUrl })
      }

      const table = resource
      if ((req.method === 'POST' && !id) || (req.method === 'PUT' && id)) {
        const body = await readJson(req)
        const payload = sanitizeRecord(table, body)
        if (table === 'testimonials') {
          if (!text(payload.name) || !text(payload.title) || !text(payload.company) || !text(payload.content)) {
            return fail('Name, title, company, and testimonial text are required.')
          }
          if (!normalizedEmail(payload.email)) return fail('Please enter an email address.')
          if (!isEmail(normalizedEmail(payload.email))) return fail('Please enter a valid email address.')
          if (text(payload.content).split(/\s+/).filter(Boolean).length > 250) {
            return fail('Your experience must be 250 words or fewer.')
          }
        }
        const duplicate = await duplicateMessage(admin.supabase, table, payload, req.method === 'PUT' ? id : undefined)
        if (duplicate) return fail(duplicate, 409)
        const query =
          req.method === 'POST'
            ? admin.supabase.from(table).insert(payload).select('*').single()
            : admin.supabase.from(table).update(payload).eq('id', id).select('*').single()
        const { data, error } = await query
        if (error?.code === '23505' && table === 'testimonials') return fail('A testimonial with this email already exists.', 409)
        if (error) return dbFail(error)
        return json(data, req.method === 'POST' ? 201 : 200)
      }
      if (req.method === 'DELETE' && id) {
        const { error } = await admin.supabase.from(table).delete().eq('id', id)
        if (error) return fail(error.message, 500)
        return json({ ok: true })
      }
    }

    return fail('Endpoint not found.', 404)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unexpected server error.'
    return fail(message, 500)
  }
}

export const config: Config = {
  path: '/api/*',
}
