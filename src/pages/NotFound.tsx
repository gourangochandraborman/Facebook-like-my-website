import { Link } from 'react-router-dom'
import { buttonClasses } from '@/components/ui/button'
import { ErrorState } from '@/components/ui/state'

export default function NotFoundPage() {
  return (
    <div className="grid min-h-dvh place-items-center bg-canvas px-4">
      <ErrorState
        code="404"
        title="এই পেজটি খুঁজে পাওয়া যায়নি"
        body="ঠিকানাটি ভুল, অথবা পেজটি সরানো হয়েছে। নিচের বোতামে গিয়ে আবার শুরু করুন।"
        action={
          <>
            <Link to="/feed" className={buttonClasses()}>
              ফিডে যান
            </Link>
            <Link to="/" className={buttonClasses({ variant: 'outline' })}>
              হোমে ফিরুন
            </Link>
          </>
        }
      />
    </div>
  )
}
