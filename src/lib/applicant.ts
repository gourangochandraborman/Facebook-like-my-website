/**
 * "তুমি কে?" — how an applicant answered the registration question.
 * Shared by every admin surface that reviews applications (and by the
 * approved-user record, which carries the same fields forward).
 */
import { TEAM_ROLE_LABEL, type RegistrationRequest, type TeamRole } from '@/types'

export interface ApplicantChip {
  emoji: string
  text: string
  tone: 'brand' | 'success' | 'outline'
}

export function applicantChipOf(
  source: Pick<RegistrationRequest, 'applicantKind' | 'batchName' | 'teamRole'> | null | undefined,
): ApplicantChip | null {
  if (!source?.applicantKind) return null
  switch (source.applicantKind) {
    case 'btldit_student':
      return {
        emoji: '🎓',
        text: `BTLDIT স্টুডেন্ট${source.batchName ? ` — ${source.batchName}` : ''}`,
        tone: 'brand',
      }
    case 'btldit_team': {
      const role = source.teamRole as TeamRole | undefined
      return {
        emoji: '🧑‍🏫',
        text: `BTLDIT${role ? ` · ${TEAM_ROLE_LABEL[role]}` : ' টিম'}`,
        tone: 'success',
      }
    }
    case 'external':
      return {
        emoji: '🌐',
        text: 'External (স্টুডেন্ট নন)',
        tone: 'outline',
      }
  }
}
