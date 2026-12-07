import { Badge } from '@/components/ui/badge'
import { REVIEW_LABEL, REVIEW_TONE, reviewStateOf } from '@/lib/security'
import type { RegistrationRequest } from '@/types'

export function ReviewBadge({ request }: { request: RegistrationRequest }) {
  const state = reviewStateOf(request)
  return <Badge tone={REVIEW_TONE[state]}>{REVIEW_LABEL[state]}</Badge>
}
