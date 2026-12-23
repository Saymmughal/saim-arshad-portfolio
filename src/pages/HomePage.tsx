import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { motion } from 'framer-motion'
import {
  Download,
  ExternalLink,
  Mail,
  MapPin,
  Menu,
  Phone,
  Star,
  X,
} from 'lucide-react'
import { api, formatMonthYear } from '../lib/api'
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

function SocialIcon({ href, children }: { href?: string; children: ReactNode }) {
  if (!href) return null
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="flex h-10 w-10 items-center justify-center rounded-lg bg-gray-800 text-gray-200 transition hover:bg-primary-600 hover:text-white"
    >
      {children}
    </a>
  )
}

export default function HomePage() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [active, setActive] = useState('home')
  const [profile, setProfile] = useState<Profile | null>(null)
  const [skills, setSkills] = useState<Skill[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [experiences, setExperiences] = useState<Experience[]>([])
  const [certificates, setCertificates] = useState<Certificate[]>([])
  const [testimonials, setTestimonials] = useState<Testimonial[]>([])
  const [filter, setFilter] = useState<'all' | 'featured'>('all')
  const [loading, setLoading] = useState(true)
  const [contactSent, setContactSent] = useState(false)
  const [testimonialSent, setTestimonialSent] = useState(false)

  useEffect(() => {
    const load = async () => {
      const [p, s, pr, e, c, t] = await Promise.all([
        api.getProfile(),
        api.getSkills(),
        api.getProjects(),
        api.getExperiences(),
        api.getCertificates(),
        api.getPublicTestimonials(),
      ])
      if (p.data) setProfile(p.data)
      if (s.data) setSkills(s.data)
      if (pr.data) setProjects(pr.data)
      if (e.data) setExperiences(e.data)
      if (c.data) setCertificates(c.data)
      if (t.data) setTestimonials(t.data)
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
    const form = new FormData(event.currentTarget)
    const { error } = await api.submitContact({
      name: String(form.get('name') || ''),
      email: String(form.get('email') || ''),
      subject: String(form.get('subject') || ''),
      message: String(form.get('message') || ''),
    })
    if (!error) {
      setContactSent(true)
      event.currentTarget.reset()
    }
  }

  const onTestimonial = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const { error } = await api.submitTestimonial({
      name: String(form.get('name') || ''),
      title: String(form.get('title') || ''),
      company: String(form.get('company') || ''),
      content: String(form.get('content') || ''),
      rating: Number(form.get('rating') || 5),
      avatar_url: String(form.get('avatar_url') || ''),
    })
    if (!error) {
      setTestimonialSent(true)
      event.currentTarget.reset()
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-black">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-primary-600 border-t-transparent" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-black text-white">
      <header className="fixed left-0 right-0 top-0 z-50 border-b border-primary-600 bg-black/90 backdrop-blur-sm">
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
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-600 text-xs font-bold sm:h-10 sm:w-10">
                  SA
                </div>
              )}
            </button>
            <nav className="hidden space-x-6 lg:flex xl:space-x-8">
              {NAV.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollTo(item.id)}
                  className={`text-sm font-medium transition-colors ${
                    active === item.id ? 'text-primary-600' : 'text-gray-300 hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </nav>
            <button type="button" className="p-2 text-gray-300 lg:hidden" onClick={() => setMenuOpen((v) => !v)}>
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
          {menuOpen && (
            <div className="border-t border-gray-800 py-4 lg:hidden">
              {NAV.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollTo(item.id)}
                  className={`block w-full px-4 py-3 text-left text-base font-medium ${
                    active === item.id ? 'bg-gray-900 text-primary-600' : 'text-gray-300'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </header>

      <section id="home" className="flex min-h-screen items-center bg-gradient-to-b from-gray-950 to-black pt-20">
        <div className="container mx-auto grid items-center gap-12 px-4 py-16 lg:grid-cols-2">
          <motion.div initial={{ opacity: 0, x: -40 }} animate={{ opacity: 1, x: 0 }} className="order-2 text-center lg:order-1 lg:text-left">
            <p className="mb-2 text-lg font-medium text-primary-600">Hello, I'm</p>
            <h1 className="mb-3 text-4xl font-bold sm:text-5xl">{profile?.name}</h1>
            <p className="mb-8 text-lg text-gray-400">{profile?.title}</p>
            <div className="flex flex-col gap-3 sm:flex-row sm:justify-center lg:justify-start">
              <a
                href={profile?.cv_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary-600 px-6 py-3 font-semibold hover:bg-primary-700"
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
            <div className="mt-8 flex justify-center gap-3 lg:justify-start">
              <SocialIcon href={profile?.github_url}><span className="text-sm font-bold">GH</span></SocialIcon>
              <SocialIcon href={profile?.linkedin_url}><span className="text-sm font-bold">in</span></SocialIcon>
              <SocialIcon href={profile?.x_url}><span className="text-sm font-bold">𝕏</span></SocialIcon>
              <SocialIcon href={profile?.facebook_url}><span className="text-sm font-bold">f</span></SocialIcon>
              <SocialIcon href={profile?.instagram_url}><span className="text-sm font-bold">◎</span></SocialIcon>
              <SocialIcon href={profile?.whatsapp_url ? `https://wa.me/${profile.whatsapp_url.replace(/\D/g, '')}` : undefined}>
                <Phone size={18} />
              </SocialIcon>
              <SocialIcon href={profile?.email ? `mailto:${profile.email}` : undefined}><Mail size={18} /></SocialIcon>
            </div>
          </motion.div>
          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="order-1 flex justify-center lg:order-2">
            <div className="relative">
              <div className="absolute inset-[-18px] rounded-full border border-dashed border-primary-600/40" />
              <img
                src={profile?.avatar_url}
                alt={profile?.name}
                className="relative h-64 w-64 rounded-[2rem] border-4 border-primary-600 bg-gray-900 object-cover sm:h-80 sm:w-80"
                onError={(event) => {
                  event.currentTarget.src = '/favicon.svg'
                }}
              />
            </div>
          </motion.div>
        </div>
      </section>

      <section id="about" className="bg-gray-950 py-20">
        <div className="container mx-auto px-4">
          <h2 className="text-center text-3xl font-bold">About Me</h2>
          <p className="mx-auto mt-3 max-w-2xl text-center text-gray-400">
            Get to know more about my background, skills, and what drives my passion for development.
          </p>
          <div className="mt-12 grid gap-12 lg:grid-cols-2">
            <div>
              <h3 className="mb-4 text-2xl font-bold">Personal Info</h3>
              <p className="mb-6 text-justify leading-relaxed text-gray-300">{profile?.bio}</p>
              <div className="space-y-2 text-gray-300">
                <p><span className="text-white">Email:</span> {profile?.email}</p>
                <p><span className="text-white">Phone:</span> {profile?.phone}</p>
                <p><span className="text-white">Location:</span> {profile?.location}</p>
                <p><span className="text-white">Experience:</span> 5+ Years</p>
              </div>
            </div>
            <div>
              <h3 className="mb-4 text-2xl font-bold">Skills & Expertise</h3>
              <p className="mb-3 font-semibold text-primary-600">Technical Skills</p>
              <div className="mb-6 flex flex-wrap gap-2">
                {technical.map((skill) => (
                  <span key={skill.id} className="rounded-full bg-gray-800 px-3 py-1 text-sm text-gray-200">{skill.name}</span>
                ))}
              </div>
              <p className="mb-3 font-semibold text-primary-600">Soft Skills</p>
              <div className="flex flex-wrap gap-2">
                {soft.map((skill) => (
                  <span key={skill.id} className="rounded-full bg-gray-800 px-3 py-1 text-sm text-gray-200">{skill.name}</span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="portfolio" className="py-20">
        <div className="container mx-auto px-4">
          <h2 className="text-center text-3xl font-bold">My Portfolio</h2>
          <p className="mx-auto mt-3 max-w-2xl text-center text-gray-400">
            A showcase of my recent work and projects that demonstrate my skills and creativity.
          </p>
          <div className="mt-8 flex justify-center gap-3">
            <button type="button" onClick={() => setFilter('all')} className={`rounded-lg px-4 py-2 ${filter === 'all' ? 'bg-primary-600' : 'bg-gray-800'}`}>All Projects</button>
            <button type="button" onClick={() => setFilter('featured')} className={`rounded-lg px-4 py-2 ${filter === 'featured' ? 'bg-primary-600' : 'bg-gray-800'}`}>Featured</button>
          </div>
          <div className="mt-10 grid gap-8 md:grid-cols-2">
            {visibleProjects.map((project) => (
              <article key={project.id} className="overflow-hidden rounded-2xl border border-gray-800 bg-gray-950">
                <img
                  src={project.image_url}
                  alt={project.title}
                  className="h-52 w-full bg-gray-900 object-cover"
                  onError={(event) => {
                    event.currentTarget.style.display = 'none'
                  }}
                />
                <div className="p-6">
                  <div className="mb-2 flex items-center gap-2">
                    <h3 className="text-xl font-bold">{project.title}</h3>
                    {project.featured && <span className="rounded bg-primary-600 px-2 py-0.5 text-xs">Featured</span>}
                  </div>
                  <p className="mb-4 whitespace-pre-line text-sm leading-relaxed text-gray-400">{project.description}</p>
                  <div className="mb-4 flex flex-wrap gap-2">
                    {project.technologies.map((tech) => (
                      <span key={tech} className="rounded bg-gray-800 px-2 py-1 text-xs text-gray-300">{tech}</span>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-3 text-sm">
                    {project.app_store_url && <a className="text-primary-600 hover:underline" href={project.app_store_url} target="_blank" rel="noreferrer">App Store</a>}
                    {project.play_store_url && <a className="text-primary-600 hover:underline" href={project.play_store_url} target="_blank" rel="noreferrer">Play Store</a>}
                    {project.github_url && <a className="text-primary-600 hover:underline" href={project.github_url} target="_blank" rel="noreferrer">View Code</a>}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="experience" className="bg-gray-950 py-20">
        <div className="container mx-auto px-4">
          <h2 className="text-center text-3xl font-bold">Experience & Education</h2>
          <p className="mt-3 text-center text-gray-400">My professional journey and educational background.</p>
          <div className="mt-12 grid gap-10 lg:grid-cols-2">
            <div>
              <h3 className="mb-6 text-xl font-bold text-primary-600">Journey</h3>
              <div className="space-y-6">
                {work.map((item) => (
                  <div key={item.id} className="rounded-xl border border-gray-800 bg-black p-5">
                    <h4 className="font-bold">{item.title}</h4>
                    <p className="text-primary-600">{item.company}</p>
                    <p className="text-sm text-gray-400">
                      {formatMonthYear(item.start_date)} - {item.current ? 'Present' : formatMonthYear(item.end_date)} · {item.location}
                    </p>
                    <p className="mt-3 text-sm leading-relaxed text-gray-300">{item.description}</p>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <h3 className="mb-6 text-xl font-bold text-primary-600">Education</h3>
              {education.map((item) => (
                <div key={item.id} className="rounded-xl border border-gray-800 bg-black p-5">
                  <h4 className="font-bold">{item.title}</h4>
                  <p className="text-primary-600">{item.company}</p>
                  <p className="text-sm text-gray-400">
                    {formatMonthYear(item.start_date)} - {formatMonthYear(item.end_date)} · {item.location}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-gray-300">{item.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="certificates" className="py-20">
        <div className="container mx-auto px-4">
          <h2 className="text-center text-3xl font-bold">Certificates</h2>
          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {certificates.map((item) => (
              <div key={item.id} className="overflow-hidden rounded-xl border border-gray-800 bg-gray-950">
                {item.image_url && <img src={item.image_url} alt={item.title} className="h-44 w-full object-cover" />}
                <div className="p-5">
                  <h3 className="font-bold">{item.title}</h3>
                  <p className="text-sm text-gray-400">{item.issuer}</p>
                  <p className="text-sm text-gray-500">{formatMonthYear(item.issue_date)}</p>
                  {item.credential_url && (
                    <a href={item.credential_url} className="mt-3 inline-flex items-center gap-1 text-sm text-primary-600" target="_blank" rel="noreferrer">
                      Verify Certificate <ExternalLink size={14} />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="testimonials" className="bg-gray-950 py-20">
        <div className="container mx-auto px-4">
          <h2 className="text-center text-3xl font-bold">Testimonials</h2>
          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {testimonials.map((item) => (
              <div key={item.id} className="rounded-xl border border-gray-800 bg-black p-6">
                <div className="mb-3 flex gap-1 text-primary-600">
                  {Array.from({ length: item.rating }).map((_, index) => <Star key={index} size={16} fill="currentColor" />)}
                </div>
                <p className="text-gray-300">{item.content}</p>
                <div className="mt-4 flex items-center gap-3">
                  {item.avatar_url && <img src={item.avatar_url} alt={item.name} className="h-10 w-10 rounded-full object-cover" />}
                  <div>
                    <p className="font-semibold">{item.name}</p>
                    <p className="text-sm text-gray-400">{item.title} · {item.company}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <form onSubmit={onTestimonial} className="mx-auto mt-12 max-w-2xl space-y-3 rounded-xl border border-gray-800 p-6">
            <h3 className="text-lg font-bold">Share Your Experience</h3>
            {testimonialSent && <p className="text-sm text-green-400">Thanks! Your testimonial is pending review.</p>}
            <input name="name" required placeholder="Name" className="w-full rounded-lg bg-gray-900 px-3 py-2" />
            <input name="title" placeholder="Title" className="w-full rounded-lg bg-gray-900 px-3 py-2" />
            <input name="company" placeholder="Company" className="w-full rounded-lg bg-gray-900 px-3 py-2" />
            <input name="avatar_url" placeholder="Avatar URL (Optional)" className="w-full rounded-lg bg-gray-900 px-3 py-2" />
            <select name="rating" className="w-full rounded-lg bg-gray-900 px-3 py-2" defaultValue="5">
              {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} Stars</option>)}
            </select>
            <textarea name="content" required placeholder="Your Experience" className="h-28 w-full rounded-lg bg-gray-900 px-3 py-2" />
            <button type="submit" className="rounded-lg bg-primary-600 px-4 py-2 font-semibold">Submit Testimonial</button>
          </form>
        </div>
      </section>

      <section id="contact" className="py-20">
        <div className="container mx-auto grid gap-10 px-4 lg:grid-cols-2">
          <div>
            <h2 className="text-3xl font-bold">Let's Connect</h2>
            <p className="mt-3 text-gray-400">
              I'm always interested in new opportunities and exciting projects. Whether you have a question, want to discuss a project, or just want to say hello, I'd love to hear from you.
            </p>
            <div className="mt-8 space-y-4 text-gray-300">
              <p className="flex items-center gap-3"><Mail size={18} className="text-primary-600" /> {profile?.email}</p>
              <p className="flex items-center gap-3"><Phone size={18} className="text-primary-600" /> {profile?.phone}</p>
              <p className="flex items-center gap-3"><MapPin size={18} className="text-primary-600" /> {profile?.location}</p>
            </div>
          </div>
          <form onSubmit={onContact} className="space-y-3 rounded-xl border border-gray-800 bg-gray-950 p-6">
            {contactSent && <p className="text-sm text-green-400">Message sent successfully!</p>}
            <input name="name" required placeholder="Your name" className="w-full rounded-lg bg-gray-900 px-3 py-2" />
            <input name="email" type="email" required placeholder="Your email" className="w-full rounded-lg bg-gray-900 px-3 py-2" />
            <input name="subject" placeholder="Subject" className="w-full rounded-lg bg-gray-900 px-3 py-2" />
            <textarea name="message" required placeholder="Message" className="h-32 w-full rounded-lg bg-gray-900 px-3 py-2" />
            <button type="submit" className="rounded-lg bg-primary-600 px-4 py-2 font-semibold">Send Message</button>
          </form>
        </div>
      </section>

      <footer className="border-t border-gray-800 py-8 text-center text-sm text-gray-500">
        © {new Date().getFullYear()} {profile?.name}. Built with passion and lots of coffee.
      </footer>
    </div>
  )
}
