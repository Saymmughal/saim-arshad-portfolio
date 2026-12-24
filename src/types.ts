export type Profile = {
  id: string
  name: string
  title: string
  bio: string
  email: string
  phone: string
  location: string
  avatar_url: string
  cv_url: string
  cv_name: string
  linkedin_url: string
  github_url: string
  facebook_url: string
  instagram_url: string
  x_url: string
  whatsapp_url: string
}

export type Skill = {
  id: string
  name: string
  level: number
  category: 'technical' | 'soft'
  sort_order: number
}

export type Project = {
  id: string
  title: string
  description: string
  technologies: string[]
  image_url: string
  app_store_url: string
  play_store_url: string
  github_url: string
  featured: boolean
  sort_order: number
}

export type ExperienceSummary = {
  as_of: string | null
  years: number
  months: number
  days: number
  label: string
}

export type Experience = {
  id: string
  type: 'work' | 'education'
  title: string
  company: string
  location: string
  start_date: string | null
  end_date: string | null
  current: boolean
  description: string
  sort_order: number
}

export type Certificate = {
  id: string
  title: string
  issuer: string
  issue_date: string | null
  credential_id: string
  credential_url: string
  image_url: string
  sort_order: number
}

export type Testimonial = {
  id: string
  name: string
  title: string
  company: string
  content: string
  rating: number
  avatar_url: string
  status: 'pending' | 'approved' | 'rejected'
  email?: string
  created_at?: string
}

export type ContactMessage = {
  id: string
  name: string
  email: string
  subject: string
  message: string
  is_read: boolean
  created_at: string
}

export type AdminStats = {
  projects: number
  skills: number
  certificates: number
  testimonials: number
  pendingTestimonials: number
  contacts: number
}
