import type { Experience } from '../types'

type DayRange = { start: number; end: number }

function dayValue(value: string) {
  const [year, month, day] = value.slice(0, 10).split('-').map(Number)
  return Date.UTC(year, month - 1, day)
}

function todayValue(now = new Date()) {
  return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
}

function addMonths(start: number, months: number) {
  const date = new Date(start)
  const year = date.getUTCFullYear()
  const month = date.getUTCMonth() + months
  const day = date.getUTCDate()
  const target = new Date(Date.UTC(year, month, 1))
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate()
  return Date.UTC(target.getUTCFullYear(), target.getUTCMonth(), Math.min(day, lastDay))
}

function diffYmd(start: number, end: number) {
  let months = (new Date(end).getUTCFullYear() - new Date(start).getUTCFullYear()) * 12
    + (new Date(end).getUTCMonth() - new Date(start).getUTCMonth())
  if (addMonths(start, months) > end) months -= 1
  const anchor = addMonths(start, months)
  const days = Math.round((end - anchor) / 86_400_000)
  return {
    years: Math.floor(months / 12),
    months: months % 12,
    days,
  }
}

function formatExperience(years: number) {
  return `${years}+ Years`
}

export function calculateExperienceLabel(experiences: Experience[], now = new Date()) {
  const today = todayValue(now)
  const ranges: DayRange[] = experiences
    .filter((item) => item.type === 'work' && item.start_date)
    .map((item) => {
      const start = dayValue(item.start_date as string)
      const rawEnd = item.current || !item.end_date ? today : dayValue(item.end_date)
      return { start, end: Math.min(rawEnd, today) }
    })
    .filter((item) => item.start <= today && item.end >= item.start)
    .sort((a, b) => a.start - b.start || a.end - b.end)

  const merged: DayRange[] = []
  for (const range of ranges) {
    const last = merged[merged.length - 1]
    if (!last || range.start > last.end) merged.push({ ...range })
    else last.end = Math.max(last.end, range.end)
  }

  let years = 0
  let months = 0
  let days = 0
  for (const range of merged) {
    const part = diffYmd(range.start, range.end)
    years += part.years
    months += part.months
    days += part.days
  }
  months += Math.floor(days / 30)
  days %= 30
  years += Math.floor(months / 12)
  months %= 12
  return formatExperience(years)
}
