import type {
  AdminStats,
  Certificate,
  ContactMessage,
  Experience,
  ExperienceSummary,
  Profile,
  Project,
  Skill,
  Testimonial,
} from '../types'
import { beginRequest, endRequest } from './loading'

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api'

type ApiResult<T> = { data: T | null; error: Error | null }

function headers(isForm = false): HeadersInit {
  const result: Record<string, string> = {}
  if (!isForm) result['Content-Type'] = 'application/json'
  const token = localStorage.getItem('auth_token')
  if (token) result.Authorization = `Bearer ${token}`
  return result
}

async function request<T>(path: string, options: RequestInit = {}): Promise<ApiResult<T>> {
  beginRequest()
  try {
    const isForm = options.body instanceof FormData
    const response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: { ...headers(isForm), ...(options.headers || {}) },
    })
    const contentType = response.headers.get('content-type') || ''
    if (!contentType.includes('application/json')) {
      return { data: null, error: new Error(`Backend server unreachable (${response.status}).`) }
    }
    const payload = await response.json()
    if (!response.ok || payload.success === false) {
      return {
        data: null,
        error: new Error(payload?.error?.message || payload?.message || 'Request failed'),
      }
    }
    return { data: (payload.data ?? payload) as T, error: null }
  } catch (error) {
    return { data: null, error: error instanceof Error ? error : new Error('Network error') }
  } finally {
    endRequest()
  }
}

export const api = {
  getProfile: () => request<Profile>('/profile'),
  updateProfile: (body: Partial<Profile>) =>
    request<Profile>('/profile', { method: 'PUT', body: JSON.stringify(body) }),
  getSkills: () => request<Skill[]>('/skills'),
  createSkill: (body: Partial<Skill>) =>
    request<Skill>('/skills', { method: 'POST', body: JSON.stringify(body) }),
  updateSkill: (id: string, body: Partial<Skill>) =>
    request<Skill>(`/skills/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteSkill: (id: string) => request<{ ok: boolean }>(`/skills/${id}`, { method: 'DELETE' }),
  getProjects: (featured?: boolean) =>
    request<Project[]>(featured === undefined ? '/projects' : `/projects?featured=${featured}`),
  createProject: (body: Partial<Project>) =>
    request<Project>('/projects', { method: 'POST', body: JSON.stringify(body) }),
  updateProject: (id: string, body: Partial<Project>) =>
    request<Project>(`/projects/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteProject: (id: string) => request<{ ok: boolean }>(`/projects/${id}`, { method: 'DELETE' }),
  getExperiences: () => request<Experience[]>('/experiences'),
  getExperienceSummary: () =>
    request<ExperienceSummary>('/experiences/summary'),
  createExperience: (body: Partial<Experience>) =>
    request<Experience>('/experiences', { method: 'POST', body: JSON.stringify(body) }),
  updateExperience: (id: string, body: Partial<Experience>) =>
    request<Experience>(`/experiences/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteExperience: (id: string) => request<{ ok: boolean }>(`/experiences/${id}`, { method: 'DELETE' }),
  getCertificates: () => request<Certificate[]>('/certificates'),
  createCertificate: (body: Partial<Certificate>) =>
    request<Certificate>('/certificates', { method: 'POST', body: JSON.stringify(body) }),
  updateCertificate: (id: string, body: Partial<Certificate>) =>
    request<Certificate>(`/certificates/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteCertificate: (id: string) =>
    request<{ ok: boolean }>(`/certificates/${id}`, { method: 'DELETE' }),
  getPublicTestimonials: () => request<Testimonial[]>('/testimonials'),
  getAllTestimonials: (status?: string) =>
    request<Testimonial[]>(status && status !== 'all' ? `/testimonials/all?status=${status}` : '/testimonials/all'),
  submitTestimonial: (body: Partial<Testimonial>) =>
    request<Testimonial>('/testimonials', { method: 'POST', body: JSON.stringify(body) }),
  updateTestimonialStatus: (id: string, status: string) =>
    request<Testimonial>(`/testimonials/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    }),
  deleteTestimonial: (id: string) =>
    request<{ ok: boolean }>(`/testimonials/${id}`, { method: 'DELETE' }),
  submitContact: (body: { name: string; email: string; subject: string; message: string }) =>
    request<ContactMessage>('/contacts', { method: 'POST', body: JSON.stringify(body) }),
  getContacts: () => request<ContactMessage[]>('/contacts'),
  deleteContact: (id: string) => request<{ ok: boolean }>(`/contacts/${id}`, { method: 'DELETE' }),
  getAdminStats: () => request<AdminStats>('/admin/stats'),
  uploadFile: (file: File, folder = 'uploads') => {
    const form = new FormData()
    form.append('file', file)
    form.append('folder', folder)
    return request<{ url: string }>('/upload', { method: 'POST', body: form })
  },
  uploadTestimonialImage: (file: File) => {
    const form = new FormData()
    form.append('file', file)
    return request<{ url: string }>('/testimonials/avatar', { method: 'POST', body: form })
  },
  login: (email: string, password: string) =>
    request<{ token: string; user: { id: string; email: string } }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  logout: () => request<{ ok: boolean }>('/auth/logout', { method: 'POST' }),
  me: () => request<{ id: string; email: string }>('/auth/me'),
  changePassword: (currentPassword: string, newPassword: string) =>
    request<{ ok: boolean }>('/auth/password', {
      method: 'POST',
      body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
    }),
  forgotPassword: (email: string) =>
    request<{ ok: boolean }>('/auth/forgot', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),
  recoverPassword: (accessToken: string, newPassword: string) =>
    request<{ ok: boolean }>('/auth/recover', {
      method: 'POST',
      body: JSON.stringify({ access_token: accessToken, new_password: newPassword }),
    }),
  updateTestimonial: (id: string, body: Partial<Testimonial>) =>
    request<Testimonial>(`/testimonials/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
}

export function formatMonthYear(value: string | null | undefined) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
}
