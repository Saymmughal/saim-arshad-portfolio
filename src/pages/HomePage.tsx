import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  ImagePlus,
  Mail,
  MapPin,
  Menu,
  Phone,
  X,
} from 'lucide-react'
import { GithubIcon, InstagramIcon, WhatsappIcon } from '../components/BrandIcons'
import Avatar from '../components/Avatar'
import { StarDisplay, StarRating } from '../components/StarRating'
import ThemeToggle from '../components/ThemeToggle'
import { api, formatMonthYear } from '../lib/api'
import { beginRequest, endRequest } from '../lib/loading'
import { calculateExperienceLabel } from '../lib/experience'
import type { Certificate, Experience, Profile, Project, Skill, Testimonial } from '../types'

const NAV = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'portfolio', label: 'Portfolio' },
  { id: 'experience', label: 'Experience' },
  { id: 'certificates', label: 'Certificates' },
  { id: 'testimonials', label: 'Testimonials' },
  { id: 'contact', label: 'Contact' },
]

function SocialIcon({ href, label, children }: { href?: string; label: string; children: ReactNode }) {
  if (!href) return null
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label={label}
      className="flex h-10 w-10 items-center justify-center rounded-lg bg-chip text-ink transition hover:bg-primary-600 hover:text-white"
    >
      {children}
    </a>
  )
}

function Reveal({ children, className = '', delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.45, delay, ease: 'easeOut' }}
    >
      {children}
    </motion.div>
  )
}

const fieldClass = 'w-full rounded-lg border border-line bg-muted px-3 py-2 text-ink outline-none transition focus:border-primary-600'

function telHref(phone: string) {
  return `tel:${phone.replace(/[^\d+]/g, '')}`
}

function isEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}

const MAX_TESTIMONIAL_WORDS = 250

function wordCount(value: string) {
  const trimmed = value.trim()
  return trimmed ? trimmed.split(/\s+/).length : 0
}

function clampWords(value: string, max: number) {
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

function Field({
  label,
  required,
  error,
  children,
}: {
  label: string
  required?: boolean
  error?: string
  children: ReactNode
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-ink">
        {label}
        {required ? <span className="text-primary-600"> *</span> : <span className="font-normal text-subtle"> (optional)</span>}
      </span>
      {children}
      {error ? <span className="mt-1 block text-sm text-primary-500">{error}</span> : null}
    </label>
  )
}

function mapsHref(location: string) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`
}

function CertificateCard({ item }: { item: Certificate }) {
  return (
    <article className="flex h-[360px] flex-col overflow-hidden rounded-xl border border-line bg-surface sm:h-[380px]">
      <div className="h-48 w-full shrink-0 bg-muted sm:h-52">
        {item.image_url ? (
          <img
            src={item.image_url}
            alt={item.title}
            className="h-full w-full object-cover"
            onError={(event) => {
              event.currentTarget.style.display = 'none'
            }}
          />
        ) : null}
      </div>
      <div className="flex min-h-0 flex-1 flex-col p-5">
        <h3 className="font-bold">{item.title}</h3>
        <p className="text-sm text-subtle">{item.issuer}</p>
        <p className="text-sm text-subtle">{formatMonthYear(item.issue_date)}</p>
        {item.credential_url && (
          <a href={item.credential_url} className="mt-auto inline-flex items-center gap-1 pt-3 text-sm text-primary-600" target="_blank" rel="noreferrer">
            Verify Certificate <ExternalLink size={14} />
          </a>
        )}
      </div>
    </article>
  )
}

function CertificateCarousel({ items }: { items: Certificate[] }) {
  const [index, setIndex] = useState(0)
  const [hovered, setHovered] = useState(false)
  const [pressed, setPressed] = useState(false)
  const [focused, setFocused] = useState(false)
  const reduceMotion = useReducedMotion()
  const paused = hovered || pressed || focused
  const canRotate = items.length > 1 && !reduceMotion

  useEffect(() => {
    setIndex(0)
  }, [items])

  useEffect(() => {
    if (!canRotate || paused) return
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % items.length)
    }, 1500)
    return () => window.clearInterval(timer)
  }, [canRotate, paused, items.length])

  if (!items.length) return null

  const current = items[Math.min(index, items.length - 1)]
  const goTo = (next: number) => {
    setIndex((next + items.length) % items.length)
  }

  return (
    <div
      className="mx-auto mt-10 max-w-2xl"
      aria-roledescription="carousel"
      aria-label="Certificates"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => {
        setHovered(false)
        setPressed(false)
      }}
      onPointerDown={() => setPressed(true)}
      onPointerUp={() => setPressed(false)}
      onPointerCancel={() => setPressed(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false)
      }}
    >
      <div className="relative h-[360px] sm:h-[380px]">
        <AnimatePresence mode="wait">
          <motion.div
            key={current.id}
            initial={reduceMotion ? false : { opacity: 0, x: 28 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reduceMotion ? undefined : { opacity: 0, x: -28 }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
          >
            <CertificateCard item={current} />
          </motion.div>
        </AnimatePresence>
      </div>
      {items.length > 1 && (
        <div className="mt-4 flex items-center justify-center gap-3">
          <button
            type="button"
            aria-label="Previous certificate"
            onClick={() => goTo(index - 1)}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-canvas text-ink transition hover:border-primary-600"
          >
            <ChevronLeft size={18} />
          </button>
          <div className="flex items-center gap-2" role="tablist" aria-label="Certificate slides">
            {items.map((item, itemIndex) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={itemIndex === index}
                aria-label={`Show certificate ${item.title}`}
                onClick={() => goTo(itemIndex)}
                className={`h-2.5 rounded-full transition ${itemIndex === index ? 'w-6 bg-primary-600' : 'w-2.5 bg-chip'}`}
              />
            ))}
          </div>
          <button
            type="button"
            aria-label="Next certificate"
            onClick={() => goTo(index + 1)}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-canvas text-ink transition hover:border-primary-600"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      )}
    </div>
  )
}

function TestimonialCard({ item }: { item: Testimonial }) {
  return (
    <article className="flex h-[280px] flex-col rounded-xl border border-line bg-canvas p-5 sm:h-[300px] sm:p-6">
      <StarDisplay rating={item.rating} />
      <p className="min-h-0 flex-1 overflow-y-auto pr-1 text-subtle">{item.content}</p>
      <div className="mt-auto flex items-center gap-3 pt-4">
        <Avatar src={item.avatar_url} name={item.name} className="h-10 w-10 rounded-full object-cover" />
        <div className="min-w-0">
          <p className="font-semibold">{item.name}</p>
          <p className="text-sm text-subtle">{item.title} · {item.company}</p>
        </div>
      </div>
    </article>
  )
}

function TestimonialCarousel({ items }: { items: Testimonial[] }) {
  const [index, setIndex] = useState(0)
  const [hovered, setHovered] = useState(false)
  const [pressed, setPressed] = useState(false)
  const [focused, setFocused] = useState(false)
  const reduceMotion = useReducedMotion()
  const paused = hovered || pressed || focused
  const canRotate = items.length > 1 && !reduceMotion

  useEffect(() => {
    setIndex(0)
  }, [items])

  useEffect(() => {
    if (!canRotate || paused) return
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % items.length)
    }, 1500)
    return () => window.clearInterval(timer)
  }, [canRotate, paused, items.length])

  if (!items.length) return null

  const current = items[Math.min(index, items.length - 1)]
  const goTo = (next: number) => {
    setIndex((next + items.length) % items.length)
  }

  return (
    <div
      className="mx-auto mt-10 max-w-2xl"
      aria-roledescription="carousel"
      aria-label="Approved testimonials"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => {
        setHovered(false)
        setPressed(false)
      }}
      onPointerDown={() => setPressed(true)}
      onPointerUp={() => setPressed(false)}
      onPointerCancel={() => setPressed(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false)
      }}
    >
      <div className="relative h-[280px] sm:h-[300px]">
        <AnimatePresence mode="wait">
          <motion.div
            key={current.id}
            initial={reduceMotion ? false : { opacity: 0, x: 28 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reduceMotion ? undefined : { opacity: 0, x: -28 }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
          >
            <TestimonialCard item={current} />
          </motion.div>
        </AnimatePresence>
      </div>
      {items.length > 1 && (
        <div className="mt-4 flex items-center justify-center gap-3">
          <button
            type="button"
            aria-label="Previous testimonial"
            onClick={() => goTo(index - 1)}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-canvas text-ink transition hover:border-primary-600"
          >
            <ChevronLeft size={18} />
          </button>
          <div className="flex items-center gap-2" role="tablist" aria-label="Testimonial slides">
            {items.map((item, itemIndex) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={itemIndex === index}
                aria-label={`Show testimonial from ${item.name}`}
                onClick={() => goTo(itemIndex)}
                className={`h-2.5 rounded-full transition ${itemIndex === index ? 'w-6 bg-primary-600' : 'w-2.5 bg-chip'}`}
              />
            ))}
          </div>
          <button
            type="button"
            aria-label="Next testimonial"
            onClick={() => goTo(index + 1)}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-canvas text-ink transition hover:border-primary-600"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      )}
    </div>
  )
}

export default function HomePage() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [active, setActive] = useState('home')
  const [profile, setProfile] = useState<Profile | null>(null)
  const [skills, setSkills] = useState<Skill[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [experiences, setExperiences] = useState<Experience[]>([])
  const [experienceLabel, setExperienceLabel] = useState('')
  const [todayKey, setTodayKey] = useState(() => new Date().toDateString())
  const [certificates, setCertificates] = useState<Certificate[]>([])
  const [testimonials, setTestimonials] = useState<Testimonial[]>([])
  const [filter, setFilter] = useState<'all' | 'featured'>('all')
  const [loading, setLoading] = useState(true)
  const [contactSent, setContactSent] = useState(false)
  const [testimonialSent, setTestimonialSent] = useState(false)
  const [testimonialRating, setTestimonialRating] = useState(5)
  const [contactSending, setContactSending] = useState(false)
  const [testimonialSending, setTestimonialSending] = useState(false)
  const [contactError, setContactError] = useState('')
  const [testimonialError, setTestimonialError] = useState('')
  const [contactErrors, setContactErrors] = useState<Record<string, string>>({})
  const [testimonialErrors, setTestimonialErrors] = useState<Record<string, string>>({})
  const [downloadingCv, setDownloadingCv] = useState(false)
  const [cvError, setCvError] = useState('')
  const [testimonialContent, setTestimonialContent] = useState('')
  const [testimonialImage, setTestimonialImage] = useState<File | null>(null)
  const [testimonialPreview, setTestimonialPreview] = useState('')
  const testimonialImageInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const load = async () => {
      const [p, s, pr, e, c, t, summary] = await Promise.all([
        api.getProfile(),
        api.getSkills(),
        api.getProjects(),
        api.getExperiences(),
        api.getCertificates(),
        api.getPublicTestimonials(),
        api.getExperienceSummary(),
      ])
      if (p.data) setProfile(p.data)
      if (s.data) setSkills(s.data)
      if (pr.data) setProjects(pr.data)
      if (e.data) setExperiences(e.data)
      if (c.data) setCertificates(c.data)
      if (t.data) setTestimonials(t.data.filter((item) => item.status === 'approved'))
      if (summary.data?.label) setExperienceLabel(summary.data.label)
      setLoading(false)
    }
    void load()
  }, [])

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY + 100
      for (const item of NAV) {
        const el = document.getElementById(item.id)
        if (!el) continue
        if (y >= el.offsetTop && y < el.offsetTop + el.offsetHeight) {
          setActive(item.id)
          break
        }
      }
    }
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const refreshExperience = async () => {
      const nextToday = new Date().toDateString()
      setTodayKey(nextToday)
      const summary = await api.getExperienceSummary()
      if (summary.data?.label) setExperienceLabel(summary.data.label)
    }
    const timer = window.setInterval(() => {
      if (new Date().toDateString() !== todayKey) void refreshExperience()
    }, 60_000)
    const onVisible = () => {
      if (document.visibilityState === 'visible' && new Date().toDateString() !== todayKey) void refreshExperience()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [todayKey])

  const liveExperienceLabel = useMemo(
    () => calculateExperienceLabel(experiences),
    [experiences, todayKey],
  )

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
    setMenuOpen(false)
  }

  const downloadCv = async () => {
    if (downloadingCv) return
    setDownloadingCv(true)
    setCvError('')
    beginRequest()
    try {
      const response = await fetch('/api/cv')
      if (!response.ok) throw new Error('Resume could not be downloaded.')
      const blob = await response.blob()
      const disposition = response.headers.get('content-disposition') || ''
      const encoded = disposition.match(/filename\*=UTF-8''([^;]+)/i)?.[1]
      const plain = disposition.match(/filename="([^"]+)"/i)?.[1]
      const filename = decodeURIComponent(encoded || plain || 'Resume.pdf')
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = filename
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch {
      setCvError('Resume could not be downloaded.')
    } finally {
      endRequest()
      setDownloadingCv(false)
    }
  }

  const visibleProjects = useMemo(
    () => (filter === 'featured' ? projects.filter((item) => item.featured) : projects),
    [filter, projects],
  )

  const technical = skills.filter((item) => item.category === 'technical')
  const soft = skills.filter((item) => item.category === 'soft')
  const work = experiences.filter((item) => item.type === 'work')
  const education = experiences.filter((item) => item.type === 'education')

  const onContact = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const formEl = event.currentTarget
    const form = new FormData(formEl)
    const name = String(form.get('name') || '').trim()
    const email = String(form.get('email') || '').trim()
    const subject = String(form.get('subject') || '').trim()
    const message = String(form.get('message') || '').trim()
    const nextErrors: Record<string, string> = {}
    if (!name) nextErrors.name = 'Please enter your name.'
    if (!email) nextErrors.email = 'Please enter your email.'
    else if (!isEmail(email)) nextErrors.email = 'Please enter a valid email address.'
    if (!message) nextErrors.message = 'Please enter your message.'
    setContactErrors(nextErrors)
    setContactError('')
    setContactSent(false)
    if (Object.keys(nextErrors).length) {
      const first = formEl.querySelector<HTMLElement>('[aria-invalid="true"]') || formEl.querySelector<HTMLElement>(`[name="${Object.keys(nextErrors)[0]}"]`)
      first?.focus()
      return
    }
    setContactSending(true)
    const { error } = await api.submitContact({ name, email, subject, message })
    setContactSending(false)
    if (error) {
      setContactError(error.message === 'Name, email, and message are required.'
        ? 'Please fill in your name, email, and message.'
        : error.message)
      return
    }
    setContactSent(true)
    setContactErrors({})
    formEl.reset()
  }

  const onTestimonial = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const formEl = event.currentTarget
    const form = new FormData(formEl)
    const name = String(form.get('name') || '').trim()
    const title = String(form.get('title') || '').trim()
    const company = String(form.get('company') || '').trim()
    const email = String(form.get('email') || '').trim()
    const content = testimonialContent.trim()
    const nextErrors: Record<string, string> = {}
    if (!name) nextErrors.name = 'Please enter your name.'
    if (!title) nextErrors.title = 'Please enter your title.'
    if (!company) nextErrors.company = 'Please enter your company.'
    if (!email) nextErrors.email = 'Please enter your email.'
    else if (!isEmail(email)) nextErrors.email = 'Please enter a valid email address.'
    if (!content) nextErrors.content = 'Please share your experience.'
    else if (wordCount(content) > MAX_TESTIMONIAL_WORDS) nextErrors.content = 'Your experience must be 250 words or fewer.'
    setTestimonialErrors(nextErrors)
    setTestimonialError('')
    setTestimonialSent(false)
    if (Object.keys(nextErrors).length) {
      formEl.querySelector<HTMLElement>(`[name="${Object.keys(nextErrors)[0]}"]`)?.focus()
      return
    }
    setTestimonialSending(true)
    let avatarUrl = ''
    if (testimonialImage) {
      const uploaded = await api.uploadTestimonialImage(testimonialImage)
      if (uploaded.error || !uploaded.data?.url) {
        setTestimonialSending(false)
        setTestimonialError(uploaded.error?.message || 'Image upload failed')
        return
      }
      avatarUrl = uploaded.data.url
    }
    const { error } = await api.submitTestimonial({
      name,
      title,
      company,
      email,
      content,
      rating: testimonialRating,
      avatar_url: avatarUrl,
    })
    setTestimonialSending(false)
    if (error) {
      if (error.message === 'A testimonial with this email already exists.') {
        setTestimonialErrors({ email: error.message })
        formEl.querySelector<HTMLElement>('[name="email"]')?.focus()
        return
      }
      if (error.message === 'Please enter a valid email address.' || error.message === 'Name, title, company, email, and testimonial text are required.') {
        setTestimonialErrors({ email: error.message === 'Please enter a valid email address.' ? error.message : 'Please enter your email.' })
        return
      }
      setTestimonialError(error.message)
      return
    }
    setTestimonialSent(true)
    setTestimonialErrors({})
    setTestimonialContent('')
    setTestimonialRating(5)
    setTestimonialImage(null)
    setTestimonialPreview('')
    if (testimonialImageInput.current) testimonialImageInput.current.value = ''
    formEl.reset()
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-primary-600 border-t-transparent" />
      </div>
    )
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-canvas text-ink">
      <header className="fixed left-0 right-0 top-0 z-50 border-b border-primary-600 bg-canvas/90 backdrop-blur-sm">
        <div className="page-gutter">
          <div className="flex h-14 items-center justify-between sm:h-16">
            <button type="button" onClick={() => scrollTo('home')} className="cursor-pointer">
              {profile?.avatar_url ? (
                <img
                  src={profile.avatar_url}
                  alt={profile.name}
                  className="h-8 w-8 rounded-full object-cover sm:h-10 sm:w-10"
                  onError={(event) => {
                    event.currentTarget.style.display = 'none'
                  }}
                />
              ) : (
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-600 text-xs font-bold text-white sm:h-10 sm:w-10">
                  SA
                </div>
              )}
            </button>
            <nav className="hidden items-center gap-4 lg:flex xl:gap-6">
              {NAV.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollTo(item.id)}
                  className={`text-sm font-medium transition-colors ${
                    active === item.id ? 'text-primary-600' : 'text-subtle hover:text-ink'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </nav>
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <button type="button" className="p-2 text-subtle lg:hidden" onClick={() => setMenuOpen((v) => !v)}>
                {menuOpen ? <X size={20} /> : <Menu size={20} />}
              </button>
            </div>
          </div>
          {menuOpen && (
            <div className="border-t border-line py-4 lg:hidden">
              {NAV.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollTo(item.id)}
                  className={`block w-full px-4 py-3 text-left text-base font-medium ${
                    active === item.id ? 'bg-muted text-primary-600' : 'text-subtle'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </header>

      <section id="home" className="flex items-center bg-gradient-to-b from-surface to-canvas pt-20 sm:pt-24">
        <div className="page-gutter grid items-center gap-8 py-8 sm:gap-10 sm:py-10 lg:grid-cols-2 lg:gap-12 lg:py-12">
          <motion.div initial={{ opacity: 0, x: -40 }} animate={{ opacity: 1, x: 0 }} className="order-2 text-center lg:order-1 lg:text-left">
            <p className="mb-2 text-lg font-medium text-primary-600">Hello, I'm</p>
            <h1 className="mb-3 text-3xl font-bold sm:text-4xl lg:text-5xl">{profile?.name}</h1>
            <p className="mb-8 text-lg text-subtle">{profile?.title}</p>
            <div className="flex flex-col gap-3 sm:flex-row sm:justify-center lg:justify-start">
              {profile?.cv_url ? (
                <button
                  type="button"
                  onClick={() => void downloadCv()}
                  disabled={downloadingCv}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary-600 px-6 py-3 font-semibold text-white hover:bg-primary-700 disabled:cursor-wait disabled:opacity-80"
                >
                  <Download size={18} /> {downloadingCv ? 'Preparing CV...' : 'Download CV'}
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => scrollTo('contact')}
                className="rounded-lg border border-primary-600 px-6 py-3 font-semibold text-primary-600 hover:bg-primary-600 hover:text-white"
              >
                Let's Talk
              </button>
            </div>
            {cvError ? <p className="mt-3 text-sm text-primary-600">{cvError}</p> : null}
            <div className="mt-8 flex flex-wrap justify-center gap-3 lg:justify-start">
              <SocialIcon href={profile?.github_url} label="GitHub"><GithubIcon /></SocialIcon>
              <SocialIcon href={profile?.linkedin_url} label="LinkedIn"><span className="text-sm font-bold">in</span></SocialIcon>
              <SocialIcon href={profile?.x_url} label="X"><span className="text-sm font-bold">𝕏</span></SocialIcon>
              <SocialIcon href={profile?.facebook_url} label="Facebook"><span className="text-sm font-bold">f</span></SocialIcon>
              <SocialIcon href={profile?.instagram_url} label="Instagram"><InstagramIcon /></SocialIcon>
              <SocialIcon href={profile?.whatsapp_url ? `https://wa.me/${profile.whatsapp_url.replace(/\D/g, '')}` : undefined} label="WhatsApp">
                <WhatsappIcon />
              </SocialIcon>
              <SocialIcon href={profile?.email ? `mailto:${profile.email}` : undefined} label="Email"><Mail size={18} /></SocialIcon>
            </div>
          </motion.div>
          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="order-1 flex justify-center lg:order-2">
            <div className="relative flex h-56 w-56 items-center justify-center sm:h-80 sm:w-80 lg:h-[22rem] lg:w-[22rem]">
              <div className="absolute inset-0 rounded-full border border-dashed border-primary-600/50" />
              <Avatar
                src={profile?.avatar_url}
                name={profile?.name || 'Profile'}
                className="relative h-[86%] w-[86%] rounded-full bg-muted object-cover object-top"
              />
            </div>
          </motion.div>
        </div>
      </section>

      <section id="about" className="bg-surface py-14 md:py-16">
        <div className="page-gutter">
          <Reveal>
          <h2 className="text-center text-3xl font-bold">About Me</h2>
          <p className="mx-auto mt-3 max-w-2xl text-center text-subtle">
            Get to know more about my background, skills, and what drives my passion for development.
          </p>
          </Reveal>
          <div className="mt-10 grid gap-10 lg:grid-cols-2">
            <div>
              <h3 className="mb-4 text-2xl font-bold">Personal Info</h3>
              <p className="mb-6 leading-relaxed text-subtle sm:text-justify">{profile?.bio}</p>
              <div className="space-y-2 text-subtle">
                <p>
                  <span className="text-ink">Email:</span>{' '}
                  {profile?.email ? (
                    <a href={`mailto:${profile.email}`} className="hover:text-primary-600 hover:underline">{profile.email}</a>
                  ) : null}
                </p>
                <p>
                  <span className="text-ink">Phone:</span>{' '}
                  {profile?.phone ? (
                    <a href={telHref(profile.phone)} className="hover:text-primary-600 hover:underline">{profile.phone}</a>
                  ) : null}
                </p>
                <p>
                  <span className="text-ink">Location:</span>{' '}
                  {profile?.location ? (
                    <a href={mapsHref(profile.location)} target="_blank" rel="noreferrer" className="hover:text-primary-600 hover:underline">{profile.location}</a>
                  ) : null}
                </p>
                <p><span className="text-ink">Experience:</span> {experienceLabel || (experiences.length ? liveExperienceLabel : '')}</p>
              </div>
            </div>
            <div>
              <h3 className="mb-4 text-2xl font-bold">Skills & Expertise</h3>
              <p className="mb-3 font-semibold text-primary-600">Technical Skills</p>
              <div className="mb-6 flex flex-wrap gap-2">
                {technical.map((skill) => (
                  <span key={skill.id} className="rounded-full bg-chip px-3 py-1 text-sm text-ink">{skill.name}</span>
                ))}
              </div>
              <p className="mb-3 font-semibold text-primary-600">Soft Skills</p>
              <div className="flex flex-wrap gap-2">
                {soft.map((skill) => (
                  <span key={skill.id} className="rounded-full bg-chip px-3 py-1 text-sm text-ink">{skill.name}</span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="portfolio" className="py-14 md:py-16">
        <div className="page-gutter">
          <Reveal>
          <h2 className="text-center text-3xl font-bold">My Portfolio</h2>
          <p className="mx-auto mt-3 max-w-2xl text-center text-subtle">
            A showcase of my recent work and projects that demonstrate my skills and creativity.
          </p>
          </Reveal>
          <div className="mt-8 flex justify-center gap-3">
            <button type="button" onClick={() => setFilter('all')} className={`rounded-lg px-4 py-2 ${filter === 'all' ? 'bg-primary-600 text-white' : 'bg-chip text-ink'}`}>All Projects</button>
            <button type="button" onClick={() => setFilter('featured')} className={`rounded-lg px-4 py-2 ${filter === 'featured' ? 'bg-primary-600 text-white' : 'bg-chip text-ink'}`}>Featured</button>
          </div>
          <div className="mt-10 grid gap-8 md:grid-cols-2">
            {visibleProjects.map((project) => (
              <motion.article key={project.id} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: 0.4 }} whileHover={{ y: -4 }} className="flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface">
                <div className="h-52 w-full bg-muted">
                  {project.image_url ? (
                    <img
                      src={project.image_url}
                      alt={project.title}
                      className="h-52 w-full object-cover"
                      onError={(event) => {
                        event.currentTarget.style.display = 'none'
                      }}
                    />
                  ) : null}
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <div className="mb-2 flex items-start justify-between gap-2">
                    <h3 className="text-xl font-bold">{project.title}</h3>
                    {project.featured && <span className="shrink-0 rounded bg-primary-600 px-2 py-0.5 text-xs text-white">Featured</span>}
                  </div>
                  <p className="mb-4 whitespace-pre-line text-sm leading-relaxed text-subtle">{project.description}</p>
                  <div className="mb-4 flex flex-wrap gap-2">
                    {project.technologies.map((tech) => (
                      <span key={tech} className="rounded bg-chip px-2 py-1 text-xs text-ink">{tech}</span>
                    ))}
                  </div>
                  <div className="mt-auto flex flex-wrap gap-3 text-sm">
                    {project.app_store_url && <a className="text-primary-600 hover:underline" href={project.app_store_url} target="_blank" rel="noreferrer">App Store</a>}
                    {project.play_store_url && <a className="text-primary-600 hover:underline" href={project.play_store_url} target="_blank" rel="noreferrer">Play Store</a>}
                    {project.github_url && <a className="text-primary-600 hover:underline" href={project.github_url} target="_blank" rel="noreferrer">View Code</a>}
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      <section id="experience" className="bg-surface py-14 md:py-16">
        <div className="page-gutter">
          <Reveal>
          <h2 className="text-center text-3xl font-bold">Experience & Education</h2>
          <p className="mt-3 text-center text-subtle">My professional journey and educational background.</p>
          </Reveal>
          <div className="mt-10 grid gap-8 lg:grid-cols-2">
            <div>
              <h3 className="mb-6 text-xl font-bold text-primary-600">Journey</h3>
              <div className="space-y-6">
                {work.map((item) => (
                  <motion.div key={item.id} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="rounded-xl border border-line bg-canvas p-5">
                    <h4 className="font-bold">{item.title}</h4>
                    <p className="text-primary-600">{item.company}</p>
                    <p className="text-sm text-subtle">
                      {formatMonthYear(item.start_date)} - {item.current ? 'Present' : formatMonthYear(item.end_date)} · {item.location}
                    </p>
                    <p className="mt-3 text-sm leading-relaxed text-subtle">{item.description}</p>
                  </motion.div>
                ))}
              </div>
            </div>
            <div>
              <h3 className="mb-6 text-xl font-bold text-primary-600">Education</h3>
              {education.map((item) => (
                <motion.div key={item.id} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="mb-4 rounded-xl border border-line bg-canvas p-5">
                  <h4 className="font-bold">{item.title}</h4>
                  <p className="text-primary-600">{item.company}</p>
                  <p className="text-sm text-subtle">
                    {formatMonthYear(item.start_date)} - {formatMonthYear(item.end_date)} · {item.location}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-subtle">{item.description}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="certificates" className="py-14 md:py-16">
        <div className="page-gutter">
          <Reveal>
          <h2 className="text-center text-3xl font-bold">Certificates</h2>
          </Reveal>
          <CertificateCarousel items={certificates} />
        </div>
      </section>

      <section id="testimonials" className="bg-surface py-14 md:py-16">
        <div className="page-gutter">
          <Reveal>
          <h2 className="text-center text-3xl font-bold">Testimonials</h2>
          </Reveal>
          <TestimonialCarousel items={testimonials} />
          <form noValidate onSubmit={onTestimonial} className="mx-auto mt-10 max-w-2xl space-y-3 rounded-xl border border-line bg-canvas p-4 sm:p-6">
            <h3 className="text-lg font-bold">Share Your Experience</h3>
            <p className="text-sm text-subtle">Required fields are marked with *</p>
            {testimonialSent && <p className="text-sm text-emerald-600">Thanks! Your testimonial is pending review.</p>}
            {testimonialError && <p className="text-sm text-primary-500">{testimonialError}</p>}
            <Field label="Name" required error={testimonialErrors.name}>
              <input name="name" placeholder="Name" aria-invalid={Boolean(testimonialErrors.name)} aria-required="true" className={`${fieldClass} ${testimonialErrors.name ? 'field-invalid' : ''}`} onChange={() => setTestimonialErrors((current) => ({ ...current, name: '' }))} />
            </Field>
            <Field label="Title" required error={testimonialErrors.title}>
              <input name="title" placeholder="Title" aria-invalid={Boolean(testimonialErrors.title)} aria-required="true" className={`${fieldClass} ${testimonialErrors.title ? 'field-invalid' : ''}`} onChange={() => setTestimonialErrors((current) => ({ ...current, title: '' }))} />
            </Field>
            <Field label="Company" required error={testimonialErrors.company}>
              <input name="company" placeholder="Company" aria-invalid={Boolean(testimonialErrors.company)} aria-required="true" className={`${fieldClass} ${testimonialErrors.company ? 'field-invalid' : ''}`} onChange={() => setTestimonialErrors((current) => ({ ...current, company: '' }))} />
            </Field>
            <Field label="Email" required error={testimonialErrors.email}>
              <input name="email" type="email" placeholder="Email" autoComplete="email" aria-invalid={Boolean(testimonialErrors.email)} aria-required="true" className={`${fieldClass} ${testimonialErrors.email ? 'field-invalid' : ''}`} onChange={() => setTestimonialErrors((current) => ({ ...current, email: '' }))} />
              <span className="mt-1 block text-xs text-subtle">Used only to keep one testimonial per person. It is not shown on the website.</span>
            </Field>
            <div className="rounded-lg bg-muted px-3 py-3">
              <input
                ref={testimonialImageInput}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                tabIndex={-1}
                onChange={(event) => {
                  const file = event.target.files?.[0] || null
                  setTestimonialImage(file)
                  setTestimonialPreview((current) => {
                    if (current) URL.revokeObjectURL(current)
                    return file ? URL.createObjectURL(file) : ''
                  })
                }}
              />
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => testimonialImageInput.current?.click()}
                  className="inline-flex items-center gap-2 rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink transition hover:border-primary-600"
                >
                  <ImagePlus size={16} className="text-primary-600" />
                  {testimonialImage ? 'Change image' : 'Select Your Image'}
                </button>
                <span className="text-sm text-subtle">{testimonialImage ? testimonialImage.name : 'Optional'}</span>
                {testimonialImage && (
                  <button
                    type="button"
                    className="text-sm text-subtle hover:text-ink"
                    onClick={() => {
                      setTestimonialImage(null)
                      setTestimonialPreview((current) => {
                        if (current) URL.revokeObjectURL(current)
                        return ''
                      })
                      if (testimonialImageInput.current) testimonialImageInput.current.value = ''
                    }}
                  >
                    Remove
                  </button>
                )}
              </div>
              {testimonialPreview && (
                <img
                  src={testimonialPreview}
                  alt="Selected testimonial"
                  className="mt-3 h-16 w-16 rounded-full object-cover"
                />
              )}
            </div>
            <StarRating value={testimonialRating} onChange={setTestimonialRating} />
            <Field label="Your Experience" required error={testimonialErrors.content}>
              <textarea name="content" value={testimonialContent} placeholder="Your Experience" aria-invalid={Boolean(testimonialErrors.content)} aria-required="true" className={`${fieldClass} h-28 ${testimonialErrors.content ? 'field-invalid' : ''}`} onChange={(event) => { setTestimonialContent(clampWords(event.target.value, MAX_TESTIMONIAL_WORDS)); setTestimonialErrors((current) => ({ ...current, content: '' })) }} />
              <span className={`mt-1 block text-right text-xs ${wordCount(testimonialContent) > MAX_TESTIMONIAL_WORDS ? 'text-primary-500' : 'text-subtle'}`}>{wordCount(testimonialContent)} / {MAX_TESTIMONIAL_WORDS} words</span>
            </Field>
            <button type="submit" disabled={testimonialSending} className="rounded-lg bg-primary-600 px-4 py-2 font-semibold text-white disabled:opacity-50">
              {testimonialSending ? 'Submitting...' : 'Submit Testimonial'}
            </button>
          </form>
        </div>
      </section>

      <section id="contact" className="py-14 md:py-16">
        <div className="page-gutter grid gap-10 lg:grid-cols-2">
          <div>
            <Reveal>
            <h2 className="text-3xl font-bold">Let's Connect</h2>
            <p className="mt-3 text-subtle">
              I'm always interested in new opportunities and exciting projects. Whether you have a question, want to discuss a project, or just want to say hello, I'd love to hear from you.
            </p>
            </Reveal>
            <div className="mt-8 space-y-4 text-subtle">
              {profile?.email && (
                <a href={`mailto:${profile.email}`} className="flex items-center gap-3 break-all transition hover:text-ink">
                  <Mail size={18} className="shrink-0 text-primary-600" /> {profile.email}
                </a>
              )}
              {profile?.phone && (
                <a href={telHref(profile.phone)} className="flex items-center gap-3 transition hover:text-ink">
                  <Phone size={18} className="shrink-0 text-primary-600" /> {profile.phone}
                </a>
              )}
              {profile?.location && (
                <a href={mapsHref(profile.location)} target="_blank" rel="noreferrer" className="flex items-center gap-3 break-words transition hover:text-ink">
                  <MapPin size={18} className="shrink-0 text-primary-600" /> {profile.location}
                </a>
              )}
            </div>
          </div>
          <form noValidate onSubmit={onContact} className="space-y-3 rounded-xl border border-line bg-surface p-4 sm:p-6">
            <p className="text-sm text-subtle">Required fields are marked with *</p>
            {contactSent && <p className="text-sm text-emerald-600">Message sent successfully!</p>}
            {contactError && <p className="text-sm text-primary-500">{contactError}</p>}
            <Field label="Your name" required error={contactErrors.name}>
              <input name="name" placeholder="Your name" aria-invalid={Boolean(contactErrors.name)} aria-required="true" className={`${fieldClass} ${contactErrors.name ? 'field-invalid' : ''}`} onChange={() => setContactErrors((current) => ({ ...current, name: '' }))} />
            </Field>
            <Field label="Your email" required error={contactErrors.email}>
              <input name="email" type="email" placeholder="Your email" aria-invalid={Boolean(contactErrors.email)} aria-required="true" className={`${fieldClass} ${contactErrors.email ? 'field-invalid' : ''}`} onChange={() => setContactErrors((current) => ({ ...current, email: '' }))} />
            </Field>
            <Field label="Subject">
              <input name="subject" placeholder="Subject" className={fieldClass} />
            </Field>
            <Field label="Message" required error={contactErrors.message}>
              <textarea name="message" placeholder="Message" aria-invalid={Boolean(contactErrors.message)} aria-required="true" className={`${fieldClass} h-32 ${contactErrors.message ? 'field-invalid' : ''}`} onChange={() => setContactErrors((current) => ({ ...current, message: '' }))} />
            </Field>
            <button type="submit" disabled={contactSending} className="rounded-lg bg-primary-600 px-4 py-2 font-semibold text-white disabled:opacity-50">
              {contactSending ? 'Sending...' : 'Send Message'}
            </button>
          </form>
        </div>
      </section>

      <footer className="border-t border-line py-8 text-center text-sm text-subtle">
        <div className="page-gutter">
          © {new Date().getFullYear()} {profile?.name}. Committed to building reliable, high-quality mobile experiences.
        </div>
      </footer>
    </div>
  )
}
