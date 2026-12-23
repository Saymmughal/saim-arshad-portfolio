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
    const supabase = getSupabase(bearer(req))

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

    if (resource === 'profile' && req.method === 'GET') {
      const { data, error } = await supabase.from('profile').select('*').limit(1).maybeSingle()
      if (error) return fail(error.message, 500)
      return json(data)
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
        .select('*')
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

    if (resource === 'testimonials' && req.method === 'POST' && !id) {
      const body = await readJson(req)
      const { error } = await supabase.from('testimonials').insert({
        name: String(body.name || ''),
        title: String(body.title || ''),
        company: String(body.company || ''),
        content: String(body.content || ''),
        rating: Number(body.rating || 5),
        avatar_url: String(body.avatar_url || ''),
        status: 'pending',
      })
      if (error) return fail(error.message, 500)
      return json({ ok: true }, 201)
    }

    if (resource === 'contacts' && req.method === 'POST' && !id) {
      const body = await readJson(req)
      const { error } = await supabase.from('contacts').insert({
        name: String(body.name || ''),
        email: String(body.email || ''),
        subject: String(body.subject || ''),
        message: String(body.message || ''),
      })
      if (error) return fail(error.message, 500)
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
        const { data, error } = await admin.supabase
          .from('testimonials')
          .update({ status: String(body.status || 'pending') })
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
      if (req.method === 'POST' && !id) {
        const body = await readJson(req)
        const { data, error } = await admin.supabase.from(table).insert(body).select('*').single()
        if (error) return fail(error.message, 500)
        return json(data, 201)
      }
      if (req.method === 'PUT' && id) {
        const body = await readJson(req)
        const { data, error } = await admin.supabase.from(table).update(body).eq('id', id).select('*').single()
        if (error) return fail(error.message, 500)
        return json(data)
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
