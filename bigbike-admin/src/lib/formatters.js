import i18n from './i18n'

/**
 * Maps the active UI language to a number/date locale.
 * BigBike chỉ có VI và EN — mặc định VI cho mọi ngôn ngữ khác.
 */
function activeLocale() {
  return i18n.language === 'en' ? 'en-US' : 'vi-VN'
}

/** Current calendar date in Vietnam, independent of the viewer machine time zone. */
export function currentVietnamIsoDate(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now)
  const value = Object.fromEntries(parts.map((part) => [part.type, part.value]))
  return `${value.year}-${value.month}-${value.day}`
}

/**
 * Canonical VND formatter for admin — "1.250.000 ₫" (VI) / "1,250,000 ₫" (EN).
 * Tiền tệ luôn là VND; chỉ cách nhóm chữ số đổi theo ngôn ngữ đang chọn.
 * Accepts integer or float; rounds to nearest integer.
 * Returns em-dash for null/undefined/NaN.
 */
export function formatCurrencyVnd(amount, locale = activeLocale()) {
  if (amount == null || Number.isNaN(Number(amount))) return '—'
  return `${new Intl.NumberFormat(locale).format(Math.round(Number(amount)))} ₫`
}

export function formatChoicePriceRange(min, max, locale = activeLocale()) {
  if (min == null || max == null || min === max) return formatCurrencyVnd(min, locale)
  const numbers = new Intl.NumberFormat(locale)
  return `${numbers.format(min)} – ${numbers.format(max)} ₫`
}

/** Alias kept for backward compatibility — same output as formatCurrencyVnd. */
export const formatVndShort = formatCurrencyVnd

/** Whole-number formatter for operational counts. Returns em-dash for absent or invalid data. */
export function formatNumber(value, locale = activeLocale()) {
  if (value == null || !Number.isFinite(Number(value))) return '—'
  return new Intl.NumberFormat(locale).format(Math.trunc(Number(value)))
}

/** ISO "yyyy-mm-dd" → "d/m" (no leading zeros, no year) — chart axis/tooltip labels. */
export function fmtIsoDateShort(isoDate) {
  if (!isoDate || typeof isoDate !== 'string') return ''
  const parts = isoDate.split('-')
  if (parts.length < 3) return isoDate
  const m = Number.parseInt(parts[1], 10)
  const d = Number.parseInt(parts[2], 10)
  // Ngày hỏng (thiếu phần/không phải số) → trả nguyên chuỗi gốc, tránh hiện "NaN/NaN".
  if (Number.isNaN(m) || Number.isNaN(d)) return isoDate
  return `${d}/${m}`
}

export function formatDateTime(value) {
  if (!value) {
    return '—'
  }

  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) {
    return '—'
  }

  return parsed.toLocaleString(activeLocale(), {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Ho_Chi_Minh',
  })
}

/**
 * Relative time like "2 phút trước", "3 ngày trước". Falls back to absolute
 * date for anything older than ~30 days because relative time gets fuzzy.
 * @param {string|Date} value
 * @param {(key: string, opts?: object) => string} [t]  i18next translator
 */
export function formatRelativeTime(value, t) {
  if (!value) return '—'
  const parsed = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(parsed.getTime())) return '—'

  const diffMs = Date.now() - parsed.getTime()
  const sec = Math.round(diffMs / 1000)
  const min = Math.round(sec / 60)
  const hr = Math.round(min / 60)
  const day = Math.round(hr / 24)

  const tt =
    t ||
    ((k, o) => {
      const map = {
        'time.justNow': 'vừa xong',
        'time.minutesAgo': `${o?.count} phút trước`,
        'time.hoursAgo': `${o?.count} giờ trước`,
        'time.daysAgo': `${o?.count} ngày trước`,
      }
      return map[k] || k
    })

  if (sec < 60) return tt('time.justNow')
  if (min < 60) return tt('time.minutesAgo', { count: min })
  if (hr < 24) return tt('time.hoursAgo', { count: hr })
  if (day < 30) return tt('time.daysAgo', { count: day })
  return formatDateTime(parsed)
}

export function formatText(value, fallback = '—') {
  if (typeof value !== 'string') {
    return fallback
  }

  const normalized = value.trim()
  return normalized || fallback
}

export function stripHtml(value, fallback = '—') {
  if (typeof value !== 'string' || !value.trim()) return fallback
  try {
    const doc = new DOMParser().parseFromString(value, 'text/html')
    const text = (doc.body.textContent ?? '').trim()
    return text || fallback
  } catch {
    return value.replace(/<[^>]*>/g, '').trim() || fallback
  }
}

export function normalizeSeoText(value, maxLength = 165) {
  const plain = stripHtml(value, '')
  if (!plain || maxLength <= 0 || plain.length <= maxLength) return plain
  const candidate = plain.slice(0, maxLength + 1).trim()
  const boundary = candidate.lastIndexOf(' ')
  return boundary >= Math.max(1, Math.floor(maxLength / 2))
    ? candidate.slice(0, boundary).trim()
    : plain.slice(0, maxLength).trim()
}

export function formatDateTimeWithSeconds(value) {
  if (!value) return '—'
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return '—'
  return parsed.toLocaleString(activeLocale(), {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    timeZone: 'Asia/Ho_Chi_Minh',
  })
}
