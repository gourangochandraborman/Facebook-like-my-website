/**
 * "তুমি কে?" chip — shows how the applicant answered during registration
 * (BTLDIT student + batch / BTLDIT team role / external). Renders nothing
 * for legacy applications that predate the question.
 */
import { Badge } from '@/components/ui/badge'
import { applicantChipOf } from '@/lib/applicant'
import type { RegistrationRequest } from '@/types'

export function ApplicantBadge({
  request,
  className,
}: {
  request: Pick<RegistrationRequest, 'applicantKind' | 'batchName' | 'teamRole'>
  className?: string
}) {
  const chip = applicantChipOf(request)
  if (!chip) return null
  return (
    <Badge tone={chip.tone} className={className} title="আবেদনকারীর পরিচয় — তুমি কে?">
      <span aria-hidden="true">{chip.emoji}</span>
      <span>{chip.text}</span>
    </Badge>
  )
}
