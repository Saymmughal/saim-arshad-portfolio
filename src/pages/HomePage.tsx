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
  Star,
  X,
} from 'lucide-react'
import { GithubIcon, InstagramIcon, WhatsappIcon } from '../components/BrandIcons'
import ThemeToggle from '../components/ThemeToggle'
import { api, formatMonthYear } from '../lib/api'
import { calculateExperienceLabel } from '../lib/experience'
import type { Certificate, Experience, Profile, Project, Skill, Testimonial } from '../types'

const DEFAULT_AVATAR = '/default-avatar.svg'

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

function StarRating({
  value,
  onChange,
}: {
  value: number
  onChange: (rating: number) => void
}) {
  const [hover, setHover] = useState(0)
  const shown = hover || value

  return (
    <div>
      <p className="mb-2 text-sm text-subtle">Rating</p>
      <div className="flex items-center gap-1" role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((star) => {
          const filled = star <= shown
          return (
            <button
              key={star}
              type="button"
              role="radio"
              aria-checked={value === star}
              aria-label={`${star} star${star === 1 ? '' : 's'}`}
              onMouseEnter={() => setHover(star)}
              onMouseLeave={() => setHover(0)}
              onFocus={() => setHover(star)}
              onBlur={() => setHover(0)}
              onClick={() => onChange(star)}
              className="rounded p-1 text-primary-600 transition hover:scale-110"
            >
              <Star size={26} fill={filled ? 'currentColor' : 'none'} className={filled ? 'text-primary-600' : 'text-subtle'} />
            </button>
          )
        })}
      </div>
    </div>
  )
}

function telHref(phone: string) {
  return `tel:${phone.replace(/[^\d+]/g, '')}`
}

function mapsHref(location: string) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`
}

function TestimonialCard({ item }: { item: Testimonial }) {
  return (
    <article className="flex min-h-[240px] flex-col rounded-xl border border-line bg-canvas p-5 sm:p-6">
      <StarDisplay rating={item.rating} />
      <p className="text-subtle">{item.content}</p>
      <div className="mt-auto flex items-center gap-3 pt-4">
        <img
          src={item.avatar_url || DEFAULT_AVATAR}
          alt={item.name}
          className="h-10 w-10 rounded-full object-cover"
          onError={(event) => {
            event.currentTarget.src = DEFAULT_AVATAR
          }}
        />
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
    }, 3000)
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
      <div className="relative">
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

function StarDisplay({ rating }: { rating: number }) {
  return (
    <div className="mb-3 flex gap-1 text-primary-600" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          size={16}
          fill={star <= rating ? 'currentColor' : 'none'}
          className={star <= rating ? 'text-primary-600' : 'text-subtle'}
        />
      ))}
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
    setContactSending(true)
    setContactError('')
    const { error } = await api.submitContact({
      name: String(form.get('name') || ''),
      email: String(form.get('email') || ''),
      subject: String(form.get('subject') || ''),
      message: String(form.get('message') || ''),
    })
    setContactSending(false)
    if (error) {
      setContactError(error.message)
      return
    }
    setContactSent(true)
    formEl.reset()
  }

  const onTestimonial = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const formEl = event.currentTarget
    const form = new FormData(formEl)
    setTestimonialSending(true)
    setTestimonialError('')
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
      name: String(form.get('name') || ''),
      title: String(form.get('title') || ''),
      company: String(form.get('company') || ''),
      content: String(form.get('content') || ''),
      rating: testimonialRating,
      avatar_url: avatarUrl,
    })
    setTestimonialSending(false)
    if (error) {
      setTestimonialError(error.message)
      return
    }
    setTestimonialSent(true)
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
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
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
        <div className="container mx-auto grid items-center gap-8 px-4 py-8 sm:gap-10 sm:py-10 lg:grid-cols-2 lg:gap-12 lg:py-12">
          <motion.div initial={{ opacity: 0, x: -40 }} animate={{ opacity: 1, x: 0 }} className="order-2 text-center lg:order-1 lg:text-left">
            <p className="mb-2 text-lg font-medium text-primary-600">Hello, I'm</p>
            <h1 className="mb-3 text-3xl font-bold sm:text-4xl lg:text-5xl">{profile?.name}</h1>
            <p className="mb-8 text-lg text-subtle">{profile?.title}</p>
            <div className="flex flex-col gap-3 sm:flex-row sm:justify-center lg:justify-start">
              <a
                href={profile?.cv_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary-600 px-6 py-3 font-semibold text-white hover:bg-primary-700"
              >
                <Download size={18} /> Download CV
              </a>
              <button
                type="button"
                onClick={() => scrollTo('contact')}
                className="rounded-lg border border-primary-600 px-6 py-3 font-semibold text-primary-600 hover:bg-primary-600 hover:text-white"
              >
                Let's Talk
              </button>
            </div>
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
              <img
                src={profile?.avatar_url || DEFAULT_AVATAR}
                alt={profile?.name}
                className="relative h-[86%] w-[86%] rounded-full bg-muted object-cover object-top"
                onError={(event) => {
                  event.currentTarget.src = DEFAULT_AVATAR
                }}
              />
            </div>
          </motion.div>
        </div>
      </section>

      <section id="about" className="bg-surface py-14 md:py-16">
        <div className="container mx-auto px-4">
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
        <div className="container mx-auto px-4">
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
        <div className="container mx-auto px-4">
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
        <div className="container mx-auto px-4">
          <Reveal>
          <h2 className="text-center text-3xl font-bold">Certificates</h2>
          </Reveal>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {certificates.map((item) => (
              <motion.div key={item.id} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="flex h-full flex-col overflow-hidden rounded-xl border border-line bg-surface">
                <div className="h-44 w-full bg-muted">
                  {item.image_url ? (
                    <img
                      src={item.image_url}
                      alt={item.title}
                      className="h-44 w-full object-cover"
                      onError={(event) => {
                        event.currentTarget.style.display = 'none'
                      }}
                    />
                  ) : null}
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="font-bold">{item.title}</h3>
                  <p className="text-sm text-subtle">{item.issuer}</p>
                  <p className="text-sm text-subtle">{formatMonthYear(item.issue_date)}</p>
                  {item.credential_url && (
                    <a href={item.credential_url} className="mt-auto inline-flex items-center gap-1 pt-3 text-sm text-primary-600" target="_blank" rel="noreferrer">
                      Verify Certificate <ExternalLink size={14} />
                    </a>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section id="testimonials" className="bg-surface py-14 md:py-16">
        <div className="container mx-auto px-4">
          <Reveal>
          <h2 className="text-center text-3xl font-bold">Testimonials</h2>
          </Reveal>
          <TestimonialCarousel items={testimonials} />
          <form onSubmit={onTestimonial} className="mx-auto mt-10 max-w-2xl space-y-3 rounded-xl border border-line bg-canvas p-4 sm:p-6">
            <h3 className="text-lg font-bold">Share Your Experience</h3>
            {testimonialSent && <p className="text-sm text-emerald-600">Thanks! Your testimonial is pending review.</p>}
            {testimonialError && <p className="text-sm text-primary-500">{testimonialError}</p>}
            <input name="name" required placeholder="Name" className="w-full rounded-lg bg-muted px-3 py-2 text-ink" />
            <input name="title" placeholder="Title" className="w-full rounded-lg bg-muted px-3 py-2 text-ink" />
            <input name="company" placeholder="Company" className="w-full rounded-lg bg-muted px-3 py-2 text-ink" />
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
                  {testimonialImage ? 'Change image' : 'Select image'}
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
            <textarea name="content" required placeholder="Your Experience" className="h-28 w-full rounded-lg bg-muted px-3 py-2 text-ink" />
            <button type="submit" disabled={testimonialSending} className="rounded-lg bg-primary-600 px-4 py-2 font-semibold text-white disabled:opacity-50">
              {testimonialSending ? 'Submitting...' : 'Submit Testimonial'}
            </button>
          </form>
        </div>
      </section>

      <section id="contact" className="py-14 md:py-16">
        <div className="container mx-auto grid gap-10 px-4 lg:grid-cols-2">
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
          <form onSubmit={onContact} className="space-y-3 rounded-xl border border-line bg-surface p-4 sm:p-6">
            {contactSent && <p className="text-sm text-emerald-600">Message sent successfully!</p>}
            {contactError && <p className="text-sm text-primary-500">{contactError}</p>}
            <input name="name" required placeholder="Your name" className="w-full rounded-lg bg-muted px-3 py-2 text-ink" />
            <input name="email" type="email" required placeholder="Your email" className="w-full rounded-lg bg-muted px-3 py-2 text-ink" />
            <input name="subject" placeholder="Subject" className="w-full rounded-lg bg-muted px-3 py-2 text-ink" />
            <textarea name="message" required placeholder="Message" className="h-32 w-full rounded-lg bg-muted px-3 py-2 text-ink" />
            <button type="submit" disabled={contactSending} className="rounded-lg bg-primary-600 px-4 py-2 font-semibold text-white disabled:opacity-50">
              {contactSending ? 'Sending...' : 'Send Message'}
            </button>
          </form>
        </div>
      </section>

      <footer className="border-t border-line py-8 text-center text-sm text-subtle">
        © {new Date().getFullYear()} {profile?.name}. Committed to building reliable, high-quality mobile experiences.
      </footer>
    </div>
  )
}
