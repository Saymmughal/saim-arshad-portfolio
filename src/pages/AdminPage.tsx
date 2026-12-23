import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import type {
  AdminStats,
  Certificate,
  ContactMessage,
  Experience,
  Profile,
  Project,
  Skill,
  Testimonial,
} from '../types'

type Tab = 'dashboard' | 'profile' | 'skills' | 'projects' | 'experience' | 'certificates' | 'testimonials' | 'messages'

const emptyProfile: Profile = {
  id: '',
  name: '',
  title: '',
  bio: '',
  email: '',
  phone: '',
  location: '',
  avatar_url: '',
  cv_url: '',
  linkedin_url: '',
  github_url: '',
  facebook_url: '',
  instagram_url: '',
  x_url: '',
  whatsapp_url: '',
}

export default function AdminPage() {
  const [token, setToken] = useState(localStorage.getItem('auth_token'))
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loginError, setLoginError] = useState('')
  const [signingIn, setSigningIn] = useState(false)
  const [tab, setTab] = useState<Tab>('dashboard')
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [profile, setProfile] = useState<Profile>(emptyProfile)
  const [skills, setSkills] = useState<Skill[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [experiences, setExperiences] = useState<Experience[]>([])
  const [certificates, setCertificates] = useState<Certificate[]>([])
  const [testimonials, setTestimonials] = useState<Testimonial[]>([])
  const [contacts, setContacts] = useState<ContactMessage[]>([])
  const [notice, setNotice] = useState('')

  const userEmail = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem('auth_user') || '{}').email || ''
    } catch {
      return ''
    }
  }, [token])

  const refresh = async () => {
    const [s, p, sk, pr, ex, ce, te, co] = await Promise.all([
      api.getAdminStats(),
      api.getProfile(),
      api.getSkills(),
      api.getProjects(),
      api.getExperiences(),
      api.getCertificates(),
      api.getAllTestimonials('all'),
      api.getContacts(),
    ])
    if (s.data) setStats(s.data)
    if (p.data) setProfile(p.data)
    if (sk.data) setSkills(sk.data)
    if (pr.data) setProjects(pr.data)
    if (ex.data) setExperiences(ex.data)
    if (ce.data) setCertificates(ce.data)
    if (te.data) setTestimonials(te.data)
    if (co.data) setContacts(co.data)
  }

  useEffect(() => {
    if (!token) return
    void api.me().then(({ error }) => {
      if (error) {
        localStorage.removeItem('auth_token')
        localStorage.removeItem('auth_user')
        setToken(null)
        return
      }
      void refresh()
    })
  }, [token])

  const onLogin = async (event: FormEvent) => {
    event.preventDefault()
    setSigningIn(true)
    setLoginError('')
    const { data, error } = await api.login(email, password)
    setSigningIn(false)
    if (error || !data) {
      setLoginError(error?.message || 'Login failed')
      return
    }
    localStorage.setItem('auth_token', data.token)
    localStorage.setItem('auth_user', JSON.stringify(data.user))
    setToken(data.token)
  }

  const logout = async () => {
    await api.logout()
    localStorage.removeItem('auth_token')
    localStorage.removeItem('auth_user')
    setToken(null)
  }

  const flash = (message: string) => {
    setNotice(message)
    window.setTimeout(() => setNotice(''), 2500)
  }

  if (!token) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-black px-4">
        <form onSubmit={onLogin} className="w-full max-w-md rounded-2xl border border-gray-800 bg-gray-950 p-8">
          <div className="mb-6 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary-600">🔒</div>
            <h1 className="text-2xl font-bold">Admin Login</h1>
            <p className="text-sm text-gray-400">Access the admin panel</p>
          </div>
          {loginError && <p className="mb-3 text-sm text-primary-500">{loginError}</p>}
          <label className="mb-3 block text-sm">
            Email
            <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required className="mt-1 w-full rounded-lg bg-gray-900 px-3 py-2" placeholder="Enter your email" />
          </label>
          <label className="mb-6 block text-sm">
            Password
            <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" required className="mt-1 w-full rounded-lg bg-gray-900 px-3 py-2" placeholder="Enter your password" />
          </label>
          <button disabled={signingIn} className="w-full rounded-lg bg-primary-600 py-2 font-semibold disabled:opacity-50">
            {signingIn ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-black text-white lg:flex">
      <aside className="border-b border-gray-800 bg-gray-950 p-4 lg:w-64 lg:border-b-0 lg:border-r">
        <h1 className="mb-4 text-lg font-bold">Admin Dashboard</h1>
        <p className="mb-4 text-sm text-gray-400">Welcome, {userEmail}</p>
        <nav className="flex flex-wrap gap-2 lg:flex-col">
          {(['dashboard', 'profile', 'skills', 'projects', 'experience', 'certificates', 'testimonials', 'messages'] as Tab[]).map((item) => (
            <button key={item} type="button" onClick={() => setTab(item)} className={`rounded-lg px-3 py-2 text-left capitalize ${tab === item ? 'bg-primary-600' : 'bg-gray-900'}`}>
              {item}
            </button>
          ))}
        </nav>
        <div className="mt-6 flex gap-2">
          <Link to="/" className="rounded-lg bg-gray-800 px-3 py-2 text-sm">View Site</Link>
          <button type="button" onClick={() => void logout()} className="rounded-lg bg-gray-800 px-3 py-2 text-sm">Logout</button>
        </div>
      </aside>
      <main className="flex-1 p-6">
        {notice && <p className="mb-4 rounded-lg bg-green-900/40 px-3 py-2 text-sm text-green-300">{notice}</p>}
        {tab === 'dashboard' && stats && (
          <div>
            <h2 className="mb-4 text-2xl font-bold">Quick Stats</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Stat label="Projects" value={stats.projects} />
              <Stat label="Skills" value={stats.skills} />
              <Stat label="Certificates" value={stats.certificates} />
              <Stat label="Testimonials" value={stats.testimonials} />
              <Stat label="Pending" value={stats.pendingTestimonials} />
              <Stat label="Messages" value={stats.contacts} />
            </div>
          </div>
        )}
        {tab === 'profile' && (
          <ProfileForm
            profile={profile}
            onChange={setProfile}
            onSave={async () => {
              const { error } = await api.updateProfile(profile)
              flash(error ? error.message : 'Profile saved')
            }}
            onUpload={async (file, field) => {
              const { data, error } = await api.uploadFile(file, field === 'avatar_url' ? 'avatar' : 'cv')
              if (data?.url) setProfile((prev) => ({ ...prev, [field]: data.url }))
              if (error) flash(error.message)
            }}
          />
        )}
        {tab === 'skills' && (
          <CrudList
            title="Skills Management"
            items={skills}
            render={(item) => `${item.name} · ${item.category} · ${item.level}`}
            onDelete={async (id) => { await api.deleteSkill(id); await refresh() }}
            form={
              <SkillForm
                onSave={async (payload) => {
                  await api.createSkill(payload)
                  await refresh()
                  flash('Skill added')
                }}
              />
            }
          />
        )}
        {tab === 'projects' && (
          <CrudList
            title="Projects Management"
            items={projects}
            render={(item) => item.title}
            onDelete={async (id) => { await api.deleteProject(id); await refresh() }}
            form={
              <ProjectForm
                onSave={async (payload) => {
                  await api.createProject(payload)
                  await refresh()
                  flash('Project added')
                }}
              />
            }
          />
        )}
        {tab === 'experience' && (
          <CrudList
            title="Experience Management"
            items={experiences}
            render={(item) => `${item.title} · ${item.company}`}
            onDelete={async (id) => { await api.deleteExperience(id); await refresh() }}
            form={
              <ExperienceForm
                onSave={async (payload) => {
                  await api.createExperience(payload)
                  await refresh()
                  flash('Experience added')
                }}
              />
            }
          />
        )}
        {tab === 'certificates' && (
          <CrudList
            title="Certificates Management"
            items={certificates}
            render={(item) => item.title}
            onDelete={async (id) => { await api.deleteCertificate(id); await refresh() }}
            form={
              <CertificateForm
                onSave={async (payload) => {
                  await api.createCertificate(payload)
                  await refresh()
                  flash('Certificate added')
                }}
              />
            }
          />
        )}
        {tab === 'testimonials' && (
          <div>
            <h2 className="mb-4 text-2xl font-bold">Testimonials Management</h2>
            <div className="space-y-3">
              {testimonials.map((item) => (
                <div key={item.id} className="rounded-xl border border-gray-800 p-4">
                  <p className="font-semibold">{item.name} · {item.status}</p>
                  <p className="text-sm text-gray-400">{item.content}</p>
                  <div className="mt-3 flex gap-2">
                    <button type="button" className="rounded bg-green-700 px-3 py-1 text-sm" onClick={async () => { await api.updateTestimonialStatus(item.id, 'approved'); await refresh() }}>Approve</button>
                    <button type="button" className="rounded bg-yellow-700 px-3 py-1 text-sm" onClick={async () => { await api.updateTestimonialStatus(item.id, 'rejected'); await refresh() }}>Reject</button>
                    <button type="button" className="rounded bg-gray-800 px-3 py-1 text-sm" onClick={async () => { await api.deleteTestimonial(item.id); await refresh() }}>Delete</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        {tab === 'messages' && (
          <div>
            <h2 className="mb-4 text-2xl font-bold">Contact Messages</h2>
            {contacts.length === 0 && <p className="text-gray-400">No contact messages yet.</p>}
            <div className="space-y-3">
              {contacts.map((item) => (
                <div key={item.id} className="rounded-xl border border-gray-800 p-4">
                  <p className="font-semibold">{item.name} · {item.email}</p>
                  <p className="text-sm text-primary-500">{item.subject}</p>
                  <p className="mt-2 text-sm text-gray-300">{item.message}</p>
                  <button type="button" className="mt-3 rounded bg-gray-800 px-3 py-1 text-sm" onClick={async () => { await api.deleteContact(item.id); await refresh() }}>Delete</button>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-gray-800 bg-gray-950 p-4">
      <p className="text-sm text-gray-400">{label}</p>
      <p className="text-3xl font-bold">{value}</p>
    </div>
  )
}

function CrudList<T extends { id: string }>({
  title,
  items,
  render,
  onDelete,
  form,
}: {
  title: string
  items: T[]
  render: (item: T) => string
  onDelete: (id: string) => Promise<void>
  form: ReactNode
}) {
  return (
    <div>
      <h2 className="mb-4 text-2xl font-bold">{title}</h2>
      {form}
      <div className="mt-6 space-y-2">
        {items.map((item) => (
          <div key={item.id} className="flex items-center justify-between rounded-lg border border-gray-800 px-4 py-3">
            <span>{render(item)}</span>
            <button type="button" className="text-sm text-primary-500" onClick={() => void onDelete(item.id)}>Delete</button>
          </div>
        ))}
      </div>
    </div>
  )
}

function ProfileForm({
  profile,
  onChange,
  onSave,
  onUpload,
}: {
  profile: Profile
  onChange: (profile: Profile) => void
  onSave: () => Promise<void>
  onUpload: (file: File, field: 'avatar_url' | 'cv_url') => Promise<void>
}) {
  const field = (key: keyof Profile, label: string) => (
    <label className="block text-sm">
      {label}
      <input
        value={String(profile[key] || '')}
        onChange={(e) => onChange({ ...profile, [key]: e.target.value })}
        className="mt-1 w-full rounded-lg bg-gray-900 px-3 py-2"
      />
    </label>
  )
  return (
    <div className="max-w-3xl space-y-3">
      <h2 className="text-2xl font-bold">Profile Management</h2>
      {field('name', 'Full Name')}
      {field('title', 'Professional Title')}
      <label className="block text-sm">
        Bio
        <textarea value={profile.bio} onChange={(e) => onChange({ ...profile, bio: e.target.value })} className="mt-1 h-32 w-full rounded-lg bg-gray-900 px-3 py-2" />
      </label>
      {field('email', 'Email')}
      {field('phone', 'Phone')}
      {field('location', 'Location')}
      {field('whatsapp_url', 'WhatsApp Number')}
      {field('avatar_url', 'Profile Picture')}
      <input type="file" accept="image/*" onChange={(e) => e.target.files?.[0] && void onUpload(e.target.files[0], 'avatar_url')} />
      {field('cv_url', 'CV/Resume Link')}
      {field('linkedin_url', 'LinkedIn')}
      {field('github_url', 'GitHub')}
      {field('x_url', 'X (Twitter)')}
      {field('facebook_url', 'Facebook')}
      {field('instagram_url', 'Instagram')}
      <button type="button" onClick={() => void onSave()} className="rounded-lg bg-primary-600 px-4 py-2">Save</button>
    </div>
  )
}

function SkillForm({ onSave }: { onSave: (payload: Partial<Skill>) => Promise<void> }) {
  return (
    <form
      className="grid gap-2 md:grid-cols-4"
      onSubmit={(e) => {
        e.preventDefault()
        const form = new FormData(e.currentTarget)
        void onSave({
          name: String(form.get('name') || ''),
          level: Number(form.get('level') || 80),
          category: String(form.get('category') || 'technical') as Skill['category'],
        })
        e.currentTarget.reset()
      }}
    >
      <input name="name" required placeholder="Skill Name" className="rounded-lg bg-gray-900 px-3 py-2" />
      <input name="level" type="number" min={0} max={100} defaultValue={80} className="rounded-lg bg-gray-900 px-3 py-2" />
      <select name="category" className="rounded-lg bg-gray-900 px-3 py-2">
        <option value="technical">Technical</option>
        <option value="soft">Soft Skills</option>
      </select>
      <button className="rounded-lg bg-primary-600 px-4 py-2">Add Skill</button>
    </form>
  )
}

function ProjectForm({ onSave }: { onSave: (payload: Partial<Project>) => Promise<void> }) {
  return (
    <form
      className="grid gap-2"
      onSubmit={(e) => {
        e.preventDefault()
        const form = new FormData(e.currentTarget)
        void onSave({
          title: String(form.get('title') || ''),
          description: String(form.get('description') || ''),
          technologies: String(form.get('technologies') || '').split(',').map((v) => v.trim()).filter(Boolean),
          image_url: String(form.get('image_url') || ''),
          app_store_url: String(form.get('app_store_url') || ''),
          play_store_url: String(form.get('play_store_url') || ''),
          github_url: String(form.get('github_url') || ''),
          featured: form.get('featured') === 'on',
        })
        e.currentTarget.reset()
      }}
    >
      <input name="title" required placeholder="Title" className="rounded-lg bg-gray-900 px-3 py-2" />
      <textarea name="description" placeholder="Description" className="h-24 rounded-lg bg-gray-900 px-3 py-2" />
      <input name="technologies" placeholder="Technologies (comma-separated)" className="rounded-lg bg-gray-900 px-3 py-2" />
      <input name="image_url" placeholder="Image URL" className="rounded-lg bg-gray-900 px-3 py-2" />
      <input name="app_store_url" placeholder="App Store URL (Optional)" className="rounded-lg bg-gray-900 px-3 py-2" />
      <input name="play_store_url" placeholder="Play Store URL (Optional)" className="rounded-lg bg-gray-900 px-3 py-2" />
      <input name="github_url" placeholder="GitHub URL (Optional)" className="rounded-lg bg-gray-900 px-3 py-2" />
      <label className="text-sm"><input name="featured" type="checkbox" className="mr-2" />Featured Project</label>
      <button className="rounded-lg bg-primary-600 px-4 py-2">Add Project</button>
    </form>
  )
}

function ExperienceForm({ onSave }: { onSave: (payload: Partial<Experience>) => Promise<void> }) {
  return (
    <form
      className="grid gap-2"
      onSubmit={(e) => {
        e.preventDefault()
        const form = new FormData(e.currentTarget)
        void onSave({
          type: String(form.get('type') || 'work') as Experience['type'],
          title: String(form.get('title') || ''),
          company: String(form.get('company') || ''),
          location: String(form.get('location') || ''),
          start_date: String(form.get('start_date') || '') || null,
          end_date: String(form.get('end_date') || '') || null,
          current: form.get('current') === 'on',
          description: String(form.get('description') || ''),
        })
        e.currentTarget.reset()
      }}
    >
      <select name="type" className="rounded-lg bg-gray-900 px-3 py-2">
        <option value="work">Work Experience</option>
        <option value="education">Education</option>
      </select>
      <input name="title" required placeholder="Title" className="rounded-lg bg-gray-900 px-3 py-2" />
      <input name="company" placeholder="Company" className="rounded-lg bg-gray-900 px-3 py-2" />
      <input name="location" placeholder="Location" className="rounded-lg bg-gray-900 px-3 py-2" />
      <input name="start_date" type="date" className="rounded-lg bg-gray-900 px-3 py-2" />
      <input name="end_date" type="date" className="rounded-lg bg-gray-900 px-3 py-2" />
      <label className="text-sm"><input name="current" type="checkbox" className="mr-2" />Current Position</label>
      <textarea name="description" placeholder="Description" className="h-24 rounded-lg bg-gray-900 px-3 py-2" />
      <button className="rounded-lg bg-primary-600 px-4 py-2">Add Experience</button>
    </form>
  )
}

function CertificateForm({ onSave }: { onSave: (payload: Partial<Certificate>) => Promise<void> }) {
  return (
    <form
      className="grid gap-2"
      onSubmit={(e) => {
        e.preventDefault()
        const form = new FormData(e.currentTarget)
        void onSave({
          title: String(form.get('title') || ''),
          issuer: String(form.get('issuer') || ''),
          issue_date: String(form.get('issue_date') || '') || null,
          credential_id: String(form.get('credential_id') || ''),
          credential_url: String(form.get('credential_url') || ''),
          image_url: String(form.get('image_url') || ''),
        })
        e.currentTarget.reset()
      }}
    >
      <input name="title" required placeholder="Title" className="rounded-lg bg-gray-900 px-3 py-2" />
      <input name="issuer" placeholder="Issuer" className="rounded-lg bg-gray-900 px-3 py-2" />
      <input name="issue_date" type="date" className="rounded-lg bg-gray-900 px-3 py-2" />
      <input name="credential_id" placeholder="Credential ID" className="rounded-lg bg-gray-900 px-3 py-2" />
      <input name="credential_url" placeholder="Credential URL" className="rounded-lg bg-gray-900 px-3 py-2" />
      <input name="image_url" placeholder="Certificate Image" className="rounded-lg bg-gray-900 px-3 py-2" />
      <button className="rounded-lg bg-primary-600 px-4 py-2">Add Certificate</button>
    </form>
  )
}
