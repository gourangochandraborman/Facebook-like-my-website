import type {
  RegistrationRequest,
  VerificationDocType,
  VerificationReviewState,
} from '@/types'

export type BadgeTone =
  | 'neutral'
  | 'brand'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'outline'

export function reviewStateOf(request: {
  status: RegistrationRequest['status']
  reviewState?: RegistrationRequest['reviewState']
}): VerificationReviewState {
  if (request.reviewState) return request.reviewState
  if (request.status === 'approved') return 'approved'
  if (request.status === 'rejected') return 'rejected'
  return 'pending'
}

export const REVIEW_TONE: Record<VerificationReviewState, BadgeTone> = {
  pending: 'warning',
  approved: 'success',
  rejected: 'danger',
  resubmission: 'info',
}

export const REVIEW_LABEL: Record<VerificationReviewState, string> = {
  pending: 'Pending review',
  approved: 'Approved',
  rejected: 'Rejected',
  resubmission: 'Resubmission',
}

export function applicationCode(id: string): string {
  const suffix = id.replace(/^req-/, '').replace(/[^a-zA-Z0-9]/g, '')
  return `BTL-${new Date().getFullYear()}-${suffix.slice(0, 8).toUpperCase()}`
}

export function formatDateTime(iso?: string): string {
  if (!iso) return '—'
  return new Intl.DateTimeFormat('bn-BD', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(iso))
}

export function formatDate(iso?: string): string {
  if (!iso) return '—'
  return new Intl.DateTimeFormat('bn-BD', { dateStyle: 'medium' }).format(
    new Date(iso),
  )
}

export function maskPhone(phone: string): string {
  const digits = phone.replace(/\s/g, '')
  if (digits.length < 6) return phone
  return `${digits.slice(0, 5)}•••••${digits.slice(-2)}`
}

export function maskNid(nid?: string): string {
  if (!nid) return '—'
  if (nid.length <= 7) return nid
  return `${nid.slice(0, 4)}•••••${nid.slice(-3)}`
}

export function docTypeLabel(docType?: VerificationDocType): string {
  return docType === 'passport' ? 'Passport' : 'National ID (NID)'
}
