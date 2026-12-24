import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  Award,
  Briefcase,
  Check,
  ExternalLink,
  FolderKanban,
  GraduationCap,
  ImagePlus,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Mail,
  MessageSquareQuote,
  Pencil,
  Shield,
  Sparkles,
  Trash2,
  Eye,
  FileText,
  Upload,
  UserRound,
  X,
} from 'lucide-react'
import Avatar from '../components/Avatar'
import { StarDisplay, StarRating } from '../components/StarRating'
import ThemeToggle from '../components/ThemeToggle'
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

type Tab =
  | 'dashboard'
  | 'profile'
  | 'skills'
  | 'projects'
  | 'experience'
  | 'education'
  | 'certificates'
  | 'testimonials'
  | 'messages'
  | 'account'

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
  cv_name: '',
  linkedin_url: '',
  github_url: '',
  facebook_url: '',
  instagram_url: '',
  x_url: '',
  whatsapp_url: '',
}

const TABS: { id: Tab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'profile', label: 'Profile', icon: UserRound },
  { id: 'skills', label: 'Skills', icon: Sparkles },
  { id: 'projects', label: 'Projects', icon: FolderKanban },
  { id: 'experience', label: 'Experience', icon: Briefcase },
  { id: 'education', label: 'Education', icon: GraduationCap },
  { id: 'certificates', label: 'Certificates', icon: Award },
  { id: 'testimonials', label: 'Testimonials', icon: MessageSquareQuote },
  { id: 'messages', label: 'Messages', icon: Mail },
  { id: 'account', label: 'Account', icon: KeyRound },
]

const inputClass =
  'mt-1 w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-ink outline-none transition focus:border-primary-600 focus:ring-2 focus:ring-primary-600/20'
const bareInputClass =
  'w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-ink outline-none transition focus:border-primary-600 focus:ring-2 focus:ring-primary-600/20'
const primaryBtn =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-50'
const ghostBtn =
  'inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-surface px-4 py-2.5 text-sm font-medium text-ink transition hover:border-primary-600 hover:text-primary-600'
const panelClass = 'rounded-2xl border border-line bg-surface p-4 shadow-sm sm:p-6'

function recoveryTokenFromHash() {
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''))
  return hash.get('type') === 'recovery' ? hash.get('access_token') : null
}

function dateInput(value?: string | null) {
  return value ? String(value).slice(0, 10) : ''
}

function scrollAdminEditor(node: HTMLElement | null) {
  if (!node) return
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  node.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' })
  const field = node.querySelector<HTMLElement>('input:not([type="hidden"]):not([type="file"]):not([type="checkbox"]), textarea, select')
  field?.focus({ preventScroll: true })
}

function resumeFileName(profile: Pick<Profile, 'cv_url' | 'cv_name'>) {
  if (!profile.cv_url) return 'Upload resume file in pdf'
  const stored = profile.cv_name?.trim()
  if (stored) return stored
  const fromUrl = decodeURIComponent(profile.cv_url.split('/').pop()?.split('?')[0] || '')
  if (/\.(pdf|docx?)$/i.test(fromUrl)) return fromUrl
  return 'Resume.pdf'
}

function clampAdminWords(value: string, max = 250) {
  const words = value.match(/\S+/g) || []
  if (words.length <= max) return value
  let seen = 0
  const pattern = /\S+/g
  let match = pattern.exec(value)
  while (match) {
    seen += 1
    if (seen === max) return value.slice(0, match.index + match[0].length)
    match = pattern.exec(value)
  }
  return value
}

export default function AdminPage() {
  const [token, setToken] = useState(localStorage.getItem('auth_token'))
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loginError, setLoginError] = useState('')
  const [signingIn, setSigningIn] = useState(false)
  const [forgotMode, setForgotMode] = useState(false)
  const [recoveryToken, setRecoveryToken] = useState(recoveryTokenFromHash)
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
  const [editingSkill, setEditingSkill] = useState<Skill | null>(null)
  const [editingProject, setEditingProject] = useState<Project | null>(null)
  const [editingExperience, setEditingExperience] = useState<Experience | null>(null)
  const [editingCertificate, setEditingCertificate] = useState<Certificate | null>(null)
  const [editingTestimonial, setEditingTestimonial] = useState<Testimonial | null>(null)
  const testimonialEditorRef = useRef<HTMLDivElement>(null)

  const userEmail = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem('auth_user') || '{}').email || ''
    } catch {
      return ''
    }
  }, [token])

  const work = experiences.filter((item) => item.type === 'work')
  const education = experiences.filter((item) => item.type === 'education')
  const activeTab = TABS.find((item) => item.id === tab)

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
    if (tab !== 'profile' || !profile.cv_url || profile.cv_name) return
    void api.getProfile().then(({ data }) => {
      if (data?.cv_name) setProfile(data)
    })
  }, [tab, profile.cv_url, profile.cv_name])

  useEffect(() => {
    if (!editingTestimonial) return
    scrollAdminEditor(testimonialEditorRef.current)
  }, [editingTestimonial])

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

  const flash = (message: string) => {
    setNotice(message)
    window.setTimeout(() => setNotice(''), 2500)
  }

  const openTab = (next: Tab) => {
    setTab(next)
    setEditingSkill(null)
    setEditingProject(null)
    setEditingExperience(null)
    setEditingCertificate(null)
    setEditingTestimonial(null)
  }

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

  if (recoveryToken) {
    return (
      <AuthCard title="Reset Password" subtitle="Choose a new admin password">
        <PasswordResetForm
          onSave={async (newPassword) => {
            const { error } = await api.recoverPassword(recoveryToken, newPassword)
            if (error) return error.message
            window.history.replaceState({}, '', '/admin')
            setRecoveryToken(null)
            return ''
          }}
        />
      </AuthCard>
    )
  }

  if (!token) {
    return (
      <AuthCard title="Admin Login" subtitle="Sign in to manage the portfolio">
        {forgotMode ? (
          <ForgotPasswordForm
            onBack={() => setForgotMode(false)}
            onSubmit={async (value) => {
              const { error } = await api.forgotPassword(value)
              return error ? error.message : 'If that email is registered, a reset link has been sent.'
            }}
          />
        ) : (
          <form onSubmit={onLogin} className="space-y-4">
            {loginError && <p className="rounded-xl border border-primary-600/30 bg-primary-600/10 px-3 py-2 text-sm text-primary-500">{loginError}</p>}
            <label className="block text-sm font-medium">
              Email
              <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required className={inputClass} placeholder="Enter your email" />
            </label>
            <label className="block text-sm font-medium">
              Password
              <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" required className={inputClass} placeholder="Enter your password" />
            </label>
            <button disabled={signingIn} className={`${primaryBtn} w-full`}>
              {signingIn ? 'Signing in...' : 'Sign In'}
            </button>
            <button type="button" onClick={() => setForgotMode(true)} className="w-full text-sm text-subtle transition hover:text-ink">
              Forgot password?
            </button>
          </form>
        )}
      </AuthCard>
    )
  }

  return (
    <div className="min-h-screen bg-canvas text-ink lg:flex">
      <aside className="border-b border-line bg-surface lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-72 lg:flex-col lg:border-b-0 lg:border-r">
        <div className="admin-gutter flex items-center gap-3 py-5">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary-600 text-white shadow-lg shadow-primary-600/25">
            <Shield size={20} />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg font-bold">Admin Panel</h1>
            <p className="truncate text-xs text-subtle">{userEmail}</p>
          </div>
        </div>
        <nav className="admin-gutter flex gap-2 overflow-x-auto pb-4 lg:flex-1 lg:flex-col lg:overflow-y-auto lg:pb-0">
          {TABS.map((item) => {
            const Icon = item.icon
            const active = tab === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => openTab(item.id)}
                className={`flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition ${
                  active ? 'bg-primary-600 text-white shadow-md shadow-primary-600/20' : 'text-subtle hover:bg-muted hover:text-ink'
                }`}
              >
                <Icon size={18} />
                {item.label}
              </button>
            )
          })}
        </nav>
        <div className="admin-gutter flex flex-wrap items-center gap-2 border-t border-line py-4">
          <ThemeToggle />
          <Link to="/" className={ghostBtn}>
            <ExternalLink size={16} />
            View Site
          </Link>
          <button type="button" onClick={() => void logout()} className={ghostBtn}>
            <LogOut size={16} />
            Logout
          </button>
        </div>
      </aside>
      <main className="admin-gutter min-w-0 flex-1 py-4 sm:py-6 lg:py-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-600">Portfolio admin</p>
            <h2 className="mt-1 text-3xl font-bold">{activeTab?.label}</h2>
          </div>
        </div>
        {notice && (
          <p className="mb-4 inline-flex items-center gap-2 rounded-xl border border-primary-600/20 bg-primary-600/10 px-3 py-2 text-sm text-ink">
            <Check size={16} className="text-primary-600" />
            {notice}
          </p>
        )}
        {tab === 'dashboard' && stats && (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <Stat label="Projects" value={stats.projects} icon={FolderKanban} onClick={() => openTab('projects')} />
            <Stat label="Skills" value={stats.skills} icon={Sparkles} onClick={() => openTab('skills')} />
            <Stat label="Certificates" value={stats.certificates} icon={Award} onClick={() => openTab('certificates')} />
            <Stat label="Testimonials" value={stats.testimonials} icon={MessageSquareQuote} onClick={() => openTab('testimonials')} />
            <Stat label="Pending" value={stats.pendingTestimonials} icon={Shield} onClick={() => openTab('testimonials')} />
            <Stat label="Messages" value={stats.contacts} icon={Mail} onClick={() => openTab('messages')} />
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
              if (error || !data?.url) {
                flash(error?.message || 'Upload failed')
                return
              }
              const next = field === 'cv_url'
                ? { ...profile, cv_url: data.url, cv_name: file.name }
                : { ...profile, avatar_url: data.url }
              setProfile(next)
              const saved = await api.updateProfile(next)
              flash(saved.error ? saved.error.message : field === 'avatar_url' ? 'Profile picture updated' : 'Resume uploaded')
            }}
          />
        )}
        {tab === 'skills' && (
          <CrudList<Skill>
            title="Skills"
            items={skills}
            render={(item) => (
              <div>
                <p className="font-semibold">{item.name}</p>
                <p className="text-sm text-subtle">{item.category === 'soft' ? 'Soft skill' : 'Technical'} · {item.level}%</p>
              </div>
            )}
            onEdit={setEditingSkill}
            onDelete={async (id) => { await api.deleteSkill(id); await refresh(); flash('Skill deleted') }}
            form={
              <SkillForm
                key={editingSkill?.id || 'new-skill'}
                initial={editingSkill}
                onCancel={() => setEditingSkill(null)}
                onSave={async (payload) => {
                  const wasEditing = Boolean(editingSkill)
                  const result = editingSkill
                    ? await api.updateSkill(editingSkill.id, payload)
                    : await api.createSkill(payload)
                  if (result.error) {
                    flash(result.error.message)
                    return
                  }
                  setEditingSkill(null)
                  await refresh()
                  flash(wasEditing ? 'Skill updated' : 'Skill added')
                }}
              />
            }
          />
        )}
        {tab === 'projects' && (
          <CrudList<Project>
            title="Projects"
            items={projects}
            render={(item) => (
              <div className="flex min-w-0 items-center gap-3">
                {item.image_url ? <img src={item.image_url} alt="" className="h-12 w-16 rounded-lg object-cover" /> : <div className="flex h-12 w-16 items-center justify-center rounded-lg bg-muted text-subtle"><ImagePlus size={16} /></div>}
                <div className="min-w-0">
                  <p className="truncate font-semibold">{item.title}</p>
                  <p className="truncate text-sm text-subtle">{item.featured ? 'Featured' : 'Standard'} · {item.technologies.slice(0, 3).join(', ') || 'No technologies'}</p>
                </div>
              </div>
            )}
            onEdit={setEditingProject}
            onDelete={async (id) => { await api.deleteProject(id); await refresh(); flash('Project deleted') }}
            form={
              <ProjectForm
                key={editingProject?.id || 'new-project'}
                initial={editingProject}
                onCancel={() => setEditingProject(null)}
                onSave={async (payload) => {
                  const wasEditing = Boolean(editingProject)
                  const result = editingProject
                    ? await api.updateProject(editingProject.id, payload)
                    : await api.createProject(payload)
                  if (result.error) {
                    flash(result.error.message)
                    return
                  }
                  setEditingProject(null)
                  await refresh()
                  flash(wasEditing ? 'Project updated' : 'Project added')
                }}
              />
            }
          />
        )}
        {tab === 'experience' && (
          <CrudList<Experience>
            title="Experience"
            items={work}
            render={(item) => (
              <div>
                <p className="font-semibold">{item.title}</p>
                <p className="text-sm text-subtle">{item.company}{item.location ? ` · ${item.location}` : ''}</p>
              </div>
            )}
            onEdit={setEditingExperience}
            onDelete={async (id) => { await api.deleteExperience(id); await refresh(); flash('Experience deleted') }}
            form={
              <ExperienceForm
                key={editingExperience?.id || 'new-work'}
                initial={editingExperience}
                defaultType="work"
                onCancel={() => setEditingExperience(null)}
                onSave={async (payload) => {
                  const wasEditing = Boolean(editingExperience)
                  const result = editingExperience
                    ? await api.updateExperience(editingExperience.id, payload)
                    : await api.createExperience(payload)
                  if (result.error) {
                    flash(result.error.message)
                    return
                  }
                  setEditingExperience(null)
                  await refresh()
                  flash(wasEditing ? 'Experience updated' : 'Experience added')
                }}
              />
            }
          />
        )}
        {tab === 'education' && (
          <CrudList<Experience>
            title="Education"
            items={education}
            render={(item) => (
              <div>
                <p className="font-semibold">{item.title}</p>
                <p className="text-sm text-subtle">{item.company}</p>
              </div>
            )}
            onEdit={setEditingExperience}
            onDelete={async (id) => { await api.deleteExperience(id); await refresh(); flash('Education deleted') }}
            form={
              <ExperienceForm
                key={editingExperience?.id || 'new-education'}
                initial={editingExperience}
                defaultType="education"
                onCancel={() => setEditingExperience(null)}
                onSave={async (payload) => {
                  const wasEditing = Boolean(editingExperience)
                  const result = editingExperience
                    ? await api.updateExperience(editingExperience.id, { ...payload, type: 'education' })
                    : await api.createExperience({ ...payload, type: 'education' })
                  if (result.error) {
                    flash(result.error.message)
                    return
                  }
                  setEditingExperience(null)
                  await refresh()
                  flash(wasEditing ? 'Education updated' : 'Education added')
                }}
              />
            }
          />
        )}
        {tab === 'certificates' && (
          <CrudList<Certificate>
            title="Certificates"
            items={certificates}
            render={(item) => (
              <div className="flex min-w-0 items-center gap-3">
                {item.image_url ? <img src={item.image_url} alt="" className="h-12 w-16 rounded-lg object-cover" /> : <div className="flex h-12 w-16 items-center justify-center rounded-lg bg-muted text-subtle"><Award size={16} /></div>}
                <div className="min-w-0">
                  <p className="truncate font-semibold">{item.title}</p>
                  <p className="truncate text-sm text-subtle">{item.issuer}</p>
                </div>
              </div>
            )}
            onEdit={setEditingCertificate}
            onDelete={async (id) => { await api.deleteCertificate(id); await refresh(); flash('Certificate deleted') }}
            form={
              <CertificateForm
                key={editingCertificate?.id || 'new-certificate'}
                initial={editingCertificate}
                onCancel={() => setEditingCertificate(null)}
                onSave={async (payload) => {
                  const wasEditing = Boolean(editingCertificate)
                  const result = editingCertificate
                    ? await api.updateCertificate(editingCertificate.id, payload)
                    : await api.createCertificate(payload)
                  if (result.error) {
                    flash(result.error.message)
                    return
                  }
                  setEditingCertificate(null)
                  await refresh()
                  flash(wasEditing ? 'Certificate updated' : 'Certificate added')
                }}
              />
            }
          />
        )}
        {tab === 'testimonials' && (
          <div className="space-y-4">
            {editingTestimonial && (
              <div ref={testimonialEditorRef} className="scroll-mt-4">
              <TestimonialForm
                key={editingTestimonial.id}
                initial={editingTestimonial}
                onCancel={() => setEditingTestimonial(null)}
                onSave={async (payload) => {
                  const { error } = await api.updateTestimonial(editingTestimonial.id, payload)
                  if (error) {
                    flash(error.message)
                    return
                  }
                  setEditingTestimonial(null)
                  await refresh()
                  flash('Testimonial updated')
                }}
              />
              </div>
            )}
            {testimonials.length === 0 && <EmptyState text="No testimonials yet." />}
            <div className="grid gap-3">
              {testimonials.map((item) => (
                <article key={item.id} className="rounded-2xl border border-line bg-surface p-4 transition hover:border-primary-600/40 sm:p-5">
                  <div className="flex items-start gap-3">
                    <Avatar src={item.avatar_url} name={item.name} className="h-12 w-12 rounded-full object-cover" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold">{item.name}</p>
                        <StatusPill status={item.status} />
                      </div>
                      <p className="mt-1 text-sm text-subtle">{item.title}{item.company ? ` · ${item.company}` : ''}</p>
                      <p className="mt-1 text-sm text-subtle">{item.email || 'No email on file'}</p>
                      <div className="mt-2">
                        <StarDisplay rating={item.rating} />
                      </div>
                      <p className="mt-2 text-sm leading-6 text-subtle">{item.content}</p>
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button type="button" className={ghostBtn} onClick={() => setEditingTestimonial(item)}><Pencil size={15} />Edit</button>
                    {item.status === 'pending' && (
                      <>
                        <button type="button" className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-600" onClick={async () => { await api.updateTestimonialStatus(item.id, 'approved'); await refresh(); flash('Testimonial approved') }}><Check size={15} />Approve</button>
                        <button type="button" className="inline-flex items-center gap-2 rounded-xl bg-amber-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-amber-600" onClick={async () => { await api.updateTestimonialStatus(item.id, 'rejected'); await refresh(); flash('Testimonial rejected') }}><X size={15} />Reject</button>
                      </>
                    )}
                    <button type="button" className="inline-flex items-center gap-2 rounded-xl border border-line px-4 py-2.5 text-sm font-medium text-primary-500 transition hover:border-primary-600" onClick={async () => { await api.deleteTestimonial(item.id); await refresh(); flash('Testimonial deleted') }}><Trash2 size={15} />Delete</button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}
        {tab === 'messages' && (
          <div className="space-y-3">
            {contacts.length === 0 && <EmptyState text="No contact messages yet." />}
            {contacts.map((item) => (
              <article key={item.id} className="rounded-2xl border border-line bg-surface p-4 transition hover:border-primary-600/40 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">{item.name}</p>
                    <p className="text-sm text-subtle">{item.email}</p>
                  </div>
                  <button type="button" className="inline-flex items-center gap-2 rounded-xl border border-line px-4 py-2.5 text-sm font-medium text-primary-500 transition hover:border-primary-600" onClick={async () => { await api.deleteContact(item.id); await refresh() }}><Trash2 size={15} />Delete</button>
                </div>
                {item.subject && <p className="mt-3 text-sm font-medium text-primary-600">{item.subject}</p>}
                <p className="mt-2 text-sm leading-6 text-subtle">{item.message}</p>
              </article>
            ))}
          </div>
        )}
        {tab === 'account' && (
          <div className={`${panelClass} max-w-lg`}>
            <h3 className="text-xl font-bold">Reset Password</h3>
            <p className="mt-1 mb-5 text-sm text-subtle">Update the admin password for {userEmail}.</p>
            <ChangePasswordForm
              onSave={async (currentPassword, newPassword) => {
                const { error } = await api.changePassword(currentPassword, newPassword)
                if (error) {
                  flash(error.message)
                  return false
                }
                flash('Password updated')
                return true
              }}
            />
          </div>
        )}
      </main>
    </div>
  )
}

function AuthCard({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="relative flex min-h-screen items-center justify-center bg-canvas px-4 text-ink">
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>
      <div className="w-full max-w-md rounded-3xl border border-line bg-surface p-5 shadow-xl shadow-black/10 sm:p-8">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-600 text-white shadow-lg shadow-primary-600/25">
            <Shield size={24} />
          </div>
          <h1 className="text-2xl font-bold">{title}</h1>
          <p className="mt-1 text-sm text-subtle">{subtitle}</p>
        </div>
        {children}
      </div>
    </div>
  )
}

function Stat({
  label,
  value,
  icon: Icon,
  onClick,
}: {
  label: string
  value: number
  icon: typeof LayoutDashboard
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-2xl border border-line bg-surface p-5 text-left transition hover:-translate-y-0.5 hover:border-primary-600/50 hover:shadow-lg"
    >
      <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-primary-600/10 text-primary-600">
        <Icon size={20} />
      </div>
      <p className="text-sm text-subtle">{label}</p>
      <p className="mt-1 text-3xl font-bold">{value}</p>
    </button>
  )
}

function EmptyState({ text }: { text: string }) {
  return <p className="rounded-2xl border border-dashed border-line bg-surface px-4 py-8 text-center text-sm text-subtle">{text}</p>
}

function StatusPill({ status }: { status: string }) {
  const tone = status === 'approved'
    ? 'bg-emerald-700/15 text-emerald-600'
    : status === 'pending'
      ? 'bg-amber-700/15 text-amber-600'
      : 'bg-primary-600/10 text-primary-500'
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${tone}`}>{status}</span>
}

function FilePicker({
  label,
  accept,
  disabled,
  onFile,
}: {
  label: string
  accept?: string
  disabled?: boolean
  onFile: (file: File) => void
}) {
  const [fileName, setFileName] = useState('')
  return (
    <div className="flex flex-wrap items-center gap-3">
      <label className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border border-line bg-canvas px-4 py-2.5 text-sm font-semibold text-ink transition hover:border-primary-600 hover:text-primary-600 ${disabled ? 'pointer-events-none opacity-50' : ''}`}>
        <Upload size={16} />
        {label}
        <input
          type="file"
          accept={accept}
          disabled={disabled}
          className="sr-only"
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (!file) return
            setFileName(file.name)
            onFile(file)
            event.target.value = ''
          }}
        />
      </label>
      {fileName ? <span className="text-sm text-subtle">{fileName}</span> : null}
    </div>
  )
}

function CrudList<T extends { id: string }>({
  title,
  items,
  render,
  onEdit,
  onDelete,
  form,
}: {
  title: string
  items: T[]
  render: (item: T) => ReactNode
  onEdit: (item: T) => void
  onDelete: (id: string) => Promise<void>
  form: ReactNode
}) {
  const [busyId, setBusyId] = useState<string | null>(null)
  const [editScroll, setEditScroll] = useState(0)
  const formRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!editScroll) return
    scrollAdminEditor(formRef.current)
  }, [editScroll])

  return (
    <div className="space-y-5">
      <div ref={formRef} className={`${panelClass} scroll-mt-4`}>
        <h3 className="mb-4 text-lg font-bold">{title} details</h3>
        {form}
      </div>
      <div className="space-y-3">
        {items.length === 0 && <EmptyState text={`No ${title.toLowerCase()} yet.`} />}
        {items.map((item) => (
          <div key={item.id} className="flex flex-col gap-3 rounded-2xl border border-line bg-surface px-4 py-3 transition hover:border-primary-600/40 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 break-words">{render(item)}</div>
            <div className="flex shrink-0 gap-2">
              <button
                type="button"
                className={ghostBtn}
                onClick={() => {
                  onEdit(item)
                  setEditScroll((value) => value + 1)
                }}
              >
                <Pencil size={15} />Edit
              </button>
              <button
                type="button"
                disabled={busyId === item.id}
                className="inline-flex items-center gap-2 rounded-xl border border-line px-4 py-2.5 text-sm font-medium text-primary-500 transition hover:border-primary-600 disabled:opacity-50"
                onClick={async () => {
                  setBusyId(item.id)
                  await onDelete(item.id)
                  setBusyId(null)
                }}
              >
                <Trash2 size={15} />
                {busyId === item.id ? 'Deleting...' : 'Delete'}
              </button>
            </div>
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
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState<'avatar_url' | 'cv_url' | ''>('')
  const [viewingResume, setViewingResume] = useState(false)
  const resumeName = resumeFileName(profile)
  const resumeViewUrl = '/api/cv?view=1'

  useEffect(() => {
    if (!viewingResume) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setViewingResume(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [viewingResume])
  const field = (key: keyof Profile, label: string) => (
    <label className="block text-sm font-medium">
      {label}
      <input
        value={String(profile[key] || '')}
        onChange={(e) => onChange({ ...profile, [key]: e.target.value })}
        className={inputClass}
      />
    </label>
  )
  return (
    <div className={`${panelClass} max-w-3xl space-y-4`}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <Avatar
          src={profile.avatar_url}
          name={profile.name || 'Profile'}
          className="h-24 w-24 rounded-2xl object-cover"
        />
        <div className="min-w-0">
          <h3 className="text-lg font-bold">Profile details</h3>
          <p className="text-sm text-subtle">These fields appear on the public portfolio.</p>
          <div className="mt-3">
            <FilePicker
              label={uploading === 'avatar_url' ? 'Uploading...' : 'Change photo'}
              accept="image/png,image/jpeg,image/webp"
              disabled={Boolean(uploading)}
              onFile={(file) => {
                setUploading('avatar_url')
                void onUpload(file, 'avatar_url').finally(() => setUploading(''))
              }}
            />
          </div>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {field('name', 'Full Name')}
        {field('title', 'Professional Title')}
      </div>
      <label className="block text-sm font-medium">
        Bio
        <textarea value={profile.bio} onChange={(e) => onChange({ ...profile, bio: e.target.value })} className={`${inputClass} h-32`} />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        {field('email', 'Email')}
        {field('phone', 'Phone')}
        {field('location', 'Location')}
        {field('whatsapp_url', 'WhatsApp Number')}
      </div>
      <div className="rounded-2xl border border-line bg-canvas p-4">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary-600/10 text-primary-600">
            <FileText size={22} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-semibold">Resume</p>
            <p className="break-words text-sm text-subtle">{resumeName}</p>
          </div>
        </div>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:justify-end">
            {profile.cv_url ? (
              <button
                type="button"
                onClick={() => setViewingResume(true)}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-surface px-4 py-2.5 text-sm font-semibold text-ink transition hover:border-primary-600 hover:text-primary-600"
              >
                <Eye size={16} />
                View resume
              </button>
            ) : null}
            <label className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-line bg-surface px-4 py-2.5 text-sm font-semibold text-ink transition hover:border-primary-600 hover:text-primary-600 ${uploading ? 'pointer-events-none opacity-50' : ''}`}>
              <Upload size={16} />
              {uploading === 'cv_url' ? 'Uploading...' : profile.cv_url ? 'Replace PDF' : 'Upload PDF'}
              <input
                type="file"
                accept="application/pdf,.pdf"
                disabled={Boolean(uploading)}
                className="sr-only"
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  event.target.value = ''
                  if (!file) return
                  if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
                    window.alert('Please upload a PDF resume.')
                    return
                  }
                  setUploading('cv_url')
                  void onUpload(file, 'cv_url').finally(() => setUploading(''))
                }}
              />
            </label>
        </div>
      </div>
      {viewingResume && profile.cv_url ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setViewingResume(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="resume-preview-title"
            className="flex h-[min(90vh,860px)] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center gap-3 border-b border-line px-4 py-3">
              <div className="min-w-0 flex-1">
                <p id="resume-preview-title" className="font-semibold">Resume preview</p>
                <p className="truncate text-sm text-subtle" title={resumeName}>{resumeName}</p>
              </div>
              <a
                href={resumeViewUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-line px-3 py-2 text-sm font-semibold text-ink transition hover:border-primary-600 hover:text-primary-600"
              >
                <ExternalLink size={16} />
                Open
              </a>
              <button
                type="button"
                onClick={() => setViewingResume(false)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-line text-ink transition hover:border-primary-600 hover:text-primary-600"
                aria-label="Close resume preview"
              >
                <X size={18} />
              </button>
            </div>
            <iframe title={resumeName} src={resumeViewUrl} className="min-h-0 flex-1 bg-canvas" />
          </div>
        </div>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2">
        {field('linkedin_url', 'LinkedIn')}
        {field('github_url', 'GitHub')}
        {field('x_url', 'X (Twitter)')}
        {field('facebook_url', 'Facebook')}
        {field('instagram_url', 'Instagram')}
      </div>
      <button
        type="button"
        disabled={saving}
        onClick={async () => {
          setSaving(true)
          await onSave()
          setSaving(false)
        }}
        className={primaryBtn}
      >
        {saving ? 'Saving...' : 'Save profile'}
      </button>
    </div>
  )
}

function SkillForm({
  initial,
  onSave,
  onCancel,
}: {
  initial: Skill | null
  onSave: (payload: Partial<Skill>) => Promise<void>
  onCancel: () => void
}) {
  const [name, setName] = useState(initial?.name || '')
  const [level, setLevel] = useState(initial?.level ?? 80)
  const [category, setCategory] = useState<Skill['category']>(initial?.category || 'technical')
  const [saving, setSaving] = useState(false)
  return (
    <form
      className="grid gap-3 md:grid-cols-4"
      onSubmit={async (e) => {
        e.preventDefault()
        setSaving(true)
        await onSave({ name, level, category, sort_order: initial?.sort_order || 0 })
        setSaving(false)
      }}
    >
      <input value={name} onChange={(e) => setName(e.target.value)} required placeholder="Skill Name" className={bareInputClass} />
      <input value={level} onChange={(e) => setLevel(Number(e.target.value))} type="number" min={0} max={100} className={bareInputClass} />
      <select value={category} onChange={(e) => setCategory(e.target.value as Skill['category'])} className={bareInputClass}>
        <option value="technical">Technical</option>
        <option value="soft">Soft Skills</option>
      </select>
      <div className="flex gap-2">
        <button disabled={saving} className={primaryBtn}>{saving ? 'Saving...' : initial ? 'Update Skill' : 'Add Skill'}</button>
        {initial && <button type="button" onClick={onCancel} className={ghostBtn}>Cancel</button>}
      </div>
    </form>
  )
}

function ProjectForm({
  initial,
  onSave,
  onCancel,
}: {
  initial: Project | null
  onSave: (payload: Partial<Project>) => Promise<void>
  onCancel: () => void
}) {
  const [title, setTitle] = useState(initial?.title || '')
  const [description, setDescription] = useState(initial?.description || '')
  const [technologies, setTechnologies] = useState((initial?.technologies || []).join(', '))
  const [imageUrl, setImageUrl] = useState(initial?.image_url || '')
  const [appStoreUrl, setAppStoreUrl] = useState(initial?.app_store_url || '')
  const [playStoreUrl, setPlayStoreUrl] = useState(initial?.play_store_url || '')
  const [githubUrl, setGithubUrl] = useState(initial?.github_url || '')
  const [featured, setFeatured] = useState(Boolean(initial?.featured))
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState('')

  const onFile = async (file?: File) => {
    if (!file) return
    setUploading(true)
    setUploadError('')
    const { data, error } = await api.uploadFile(file, 'projects')
    setUploading(false)
    if (error || !data?.url) {
      setUploadError(error?.message || 'Image upload failed')
      return
    }
    setImageUrl(data.url)
  }

  return (
    <form
      className="grid gap-3"
      onSubmit={(e) => {
        e.preventDefault()
        void onSave({
          title,
          description,
          technologies: technologies.split(',').map((v) => v.trim()).filter(Boolean),
          image_url: imageUrl,
          app_store_url: appStoreUrl,
          play_store_url: playStoreUrl,
          github_url: githubUrl,
          featured,
          sort_order: initial?.sort_order || 0,
        })
      }}
    >
      <input value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="Title" className={bareInputClass} />
      <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Description" className={`${bareInputClass} h-24`} />
      <input value={technologies} onChange={(e) => setTechnologies(e.target.value)} placeholder="Technologies (comma-separated)" className={bareInputClass} />
      <div>
        <p className="mb-2 text-sm font-medium">Project image (optional)</p>
        <FilePicker label={uploading ? 'Uploading...' : 'Choose project image'} accept="image/*" disabled={uploading} onFile={(file) => void onFile(file)} />
      </div>
      {uploadError && <p className="text-sm text-primary-500">{uploadError}</p>}
      {imageUrl && (
        <div className="flex items-center gap-3">
          <img src={imageUrl} alt="" className="h-16 w-24 rounded-xl object-cover" />
          <button type="button" className={ghostBtn} onClick={() => setImageUrl('')}>Remove image</button>
        </div>
      )}
      <input value={appStoreUrl} onChange={(e) => setAppStoreUrl(e.target.value)} placeholder="App Store URL (Optional)" className={bareInputClass} />
      <input value={playStoreUrl} onChange={(e) => setPlayStoreUrl(e.target.value)} placeholder="Play Store URL (Optional)" className={bareInputClass} />
      <input value={githubUrl} onChange={(e) => setGithubUrl(e.target.value)} placeholder="GitHub URL (Optional)" className={bareInputClass} />
      <label className="flex items-center gap-2 text-sm font-medium">
        <input checked={featured} onChange={(e) => setFeatured(e.target.checked)} type="checkbox" className="h-4 w-4 accent-primary-600" />
        Featured Project
      </label>
      <div className="flex gap-2">
        <button disabled={uploading} className={primaryBtn}>{initial ? 'Update Project' : 'Add Project'}</button>
        {initial && <button type="button" onClick={onCancel} className={ghostBtn}>Cancel</button>}
      </div>
    </form>
  )
}

function ExperienceForm({
  initial,
  defaultType,
  onSave,
  onCancel,
}: {
  initial: Experience | null
  defaultType: Experience['type']
  onSave: (payload: Partial<Experience>) => Promise<void>
  onCancel: () => void
}) {
  const [title, setTitle] = useState(initial?.title || '')
  const [company, setCompany] = useState(initial?.company || '')
  const [location, setLocation] = useState(initial?.location || '')
  const [startDate, setStartDate] = useState(dateInput(initial?.start_date))
  const [endDate, setEndDate] = useState(dateInput(initial?.end_date))
  const [current, setCurrent] = useState(Boolean(initial?.current))
  const [description, setDescription] = useState(initial?.description || '')
  return (
    <form
      className="grid gap-3"
      onSubmit={(e) => {
        e.preventDefault()
        void onSave({
          type: defaultType,
          title,
          company,
          location,
          start_date: startDate || null,
          end_date: current ? null : endDate || null,
          current,
          description,
          sort_order: initial?.sort_order || 0,
        })
      }}
    >
      <input value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="Title" className={bareInputClass} />
      <div className="grid gap-3 sm:grid-cols-2">
        <input value={company} onChange={(e) => setCompany(e.target.value)} placeholder={defaultType === 'education' ? 'Institution' : 'Company'} className={bareInputClass} />
        <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Location" className={bareInputClass} />
        <input value={startDate} onChange={(e) => setStartDate(e.target.value)} type="date" className={bareInputClass} />
        <input value={endDate} onChange={(e) => setEndDate(e.target.value)} type="date" disabled={current} className={`${bareInputClass} disabled:opacity-50`} />
      </div>
      <label className="flex items-center gap-2 text-sm font-medium">
        <input checked={current} onChange={(e) => setCurrent(e.target.checked)} type="checkbox" className="h-4 w-4 accent-primary-600" />
        {defaultType === 'education' ? 'Currently studying' : 'Current Position'}
      </label>
      <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Description" className={`${bareInputClass} h-24`} />
      <div className="flex gap-2">
        <button className={primaryBtn}>{initial ? 'Update' : 'Add'}</button>
        {initial && <button type="button" onClick={onCancel} className={ghostBtn}>Cancel</button>}
      </div>
    </form>
  )
}

function CertificateForm({
  initial,
  onSave,
  onCancel,
}: {
  initial: Certificate | null
  onSave: (payload: Partial<Certificate>) => Promise<void>
  onCancel: () => void
}) {
  const [title, setTitle] = useState(initial?.title || '')
  const [issuer, setIssuer] = useState(initial?.issuer || '')
  const [issueDate, setIssueDate] = useState(dateInput(initial?.issue_date))
  const [credentialId, setCredentialId] = useState(initial?.credential_id || '')
  const [credentialUrl, setCredentialUrl] = useState(initial?.credential_url || '')
  const [imageUrl, setImageUrl] = useState(initial?.image_url || '')
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState('')

  const onFile = async (file?: File) => {
    if (!file) return
    setUploading(true)
    setUploadError('')
    const { data, error } = await api.uploadFile(file, 'certificates')
    setUploading(false)
    if (error || !data?.url) {
      setUploadError(error?.message || 'Image upload failed')
      return
    }
    setImageUrl(data.url)
  }

  return (
    <form
      className="grid gap-3"
      onSubmit={(e) => {
        e.preventDefault()
        void onSave({
          title,
          issuer,
          issue_date: issueDate || null,
          credential_id: credentialId,
          credential_url: credentialUrl,
          image_url: imageUrl,
          sort_order: initial?.sort_order || 0,
        })
      }}
    >
      <input value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="Title" className={bareInputClass} />
      <input value={issuer} onChange={(e) => setIssuer(e.target.value)} placeholder="Issuer" className={bareInputClass} />
      <input value={issueDate} onChange={(e) => setIssueDate(e.target.value)} type="date" className={bareInputClass} />
      <input value={credentialId} onChange={(e) => setCredentialId(e.target.value)} placeholder="Credential ID" className={bareInputClass} />
      <input value={credentialUrl} onChange={(e) => setCredentialUrl(e.target.value)} placeholder="Credential URL" className={bareInputClass} />
      <div>
        <p className="mb-2 text-sm font-medium">Certificate image (optional)</p>
        <FilePicker label={uploading ? 'Uploading...' : 'Choose certificate image'} accept="image/*" disabled={uploading} onFile={(file) => void onFile(file)} />
      </div>
      {uploadError && <p className="text-sm text-primary-500">{uploadError}</p>}
      {imageUrl && (
        <div className="flex items-center gap-3">
          <img src={imageUrl} alt="" className="h-16 w-24 rounded-xl object-cover" />
          <button type="button" className={ghostBtn} onClick={() => setImageUrl('')}>Remove image</button>
        </div>
      )}
      <div className="flex gap-2">
        <button disabled={uploading} className={primaryBtn}>{initial ? 'Update Certificate' : 'Add Certificate'}</button>
        {initial && <button type="button" onClick={onCancel} className={ghostBtn}>Cancel</button>}
      </div>
    </form>
  )
}

function TestimonialForm({
  initial,
  onSave,
  onCancel,
}: {
  initial: Testimonial
  onSave: (payload: Partial<Testimonial>) => Promise<void>
  onCancel: () => void
}) {
  const [name, setName] = useState(initial.name)
  const [title, setTitle] = useState(initial.title)
  const [company, setCompany] = useState(initial.company)
  const [email, setEmail] = useState(initial.email || '')
  const [content, setContent] = useState(initial.content)
  const [rating, setRating] = useState(initial.rating)
  const [error, setError] = useState('')
  const words = content.trim() ? content.trim().split(/\s+/).length : 0
  return (
    <form
      className={`${panelClass} grid gap-3`}
      onSubmit={(e) => {
        e.preventDefault()
        const nextEmail = email.trim()
        if (!nextEmail) {
          setError('Please enter an email address.')
          return
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nextEmail)) {
          setError('Please enter a valid email address.')
          return
        }
        if (words > 250) {
          setError('Your experience must be 250 words or fewer.')
          return
        }
        if (rating < 1 || rating > 5) {
          setError('Please choose a rating from 1 to 5 stars.')
          return
        }
        setError('')
        void onSave({ name, title, company, email: nextEmail, content, rating, avatar_url: initial.avatar_url, status: initial.status })
      }}
    >
      <h3 className="text-lg font-bold">Edit testimonial</h3>
      <input value={name} onChange={(e) => setName(e.target.value)} required className={bareInputClass} />
      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title" className={bareInputClass} />
      <input value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Company" className={bareInputClass} />
      <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" placeholder="Email" required className={bareInputClass} />
      <textarea value={content} onChange={(e) => setContent(clampAdminWords(e.target.value))} required className={`${bareInputClass} h-24`} />
      <p className={`text-right text-xs ${words > 250 ? 'text-primary-500' : 'text-subtle'}`}>{words} / 250 words</p>
      {error && <p className="text-sm text-primary-500">{error}</p>}
      <StarRating value={rating} onChange={setRating} />
      <div className="flex gap-2">
        <button className={primaryBtn}>Update Testimonial</button>
        <button type="button" onClick={onCancel} className={ghostBtn}>Cancel</button>
      </div>
    </form>
  )
}

function ChangePasswordForm({
  onSave,
}: {
  onSave: (currentPassword: string, newPassword: string) => Promise<boolean>
}) {
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  return (
    <form
      className="space-y-3"
      onSubmit={async (e) => {
        e.preventDefault()
        setError('')
        if (newPassword !== confirmPassword) {
          setError('New password and confirmation do not match.')
          return
        }
        const ok = await onSave(currentPassword, newPassword)
        if (ok) {
          setCurrentPassword('')
          setNewPassword('')
          setConfirmPassword('')
        }
      }}
    >
      {error && <p className="text-sm text-primary-500">{error}</p>}
      <input value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} type="password" required placeholder="Current password" className={bareInputClass} />
      <input value={newPassword} onChange={(e) => setNewPassword(e.target.value)} type="password" required minLength={8} placeholder="New password" className={bareInputClass} />
      <input value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} type="password" required minLength={8} placeholder="Confirm new password" className={bareInputClass} />
      <button className={primaryBtn}>Update Password</button>
    </form>
  )
}

function ForgotPasswordForm({
  onSubmit,
  onBack,
}: {
  onSubmit: (email: string) => Promise<string>
  onBack: () => void
}) {
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault()
        setMessage(await onSubmit(email))
      }}
    >
      <label className="block text-sm font-medium">
        Email
        <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required className={inputClass} />
      </label>
      {message && <p className="text-sm text-subtle">{message}</p>}
      <button className={`${primaryBtn} w-full`}>Send reset link</button>
      <button type="button" onClick={onBack} className="w-full text-sm text-subtle transition hover:text-ink">Back to login</button>
    </form>
  )
}

function PasswordResetForm({ onSave }: { onSave: (newPassword: string) => Promise<string> }) {
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [message, setMessage] = useState('')
  return (
    <form
      className="space-y-3"
      onSubmit={async (e) => {
        e.preventDefault()
        if (newPassword !== confirmPassword) {
          setMessage('New password and confirmation do not match.')
          return
        }
        const error = await onSave(newPassword)
        setMessage(error || 'Password reset. You can sign in now.')
      }}
    >
      <input value={newPassword} onChange={(e) => setNewPassword(e.target.value)} type="password" required minLength={8} placeholder="New password" className={bareInputClass} />
      <input value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} type="password" required minLength={8} placeholder="Confirm new password" className={bareInputClass} />
      {message && <p className="text-sm text-subtle">{message}</p>}
      <button className={`${primaryBtn} w-full`}>Save new password</button>
    </form>
  )
}
