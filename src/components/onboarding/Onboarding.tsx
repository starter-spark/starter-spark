'use client'

import { useState } from 'react'
import { OnboardingDialog } from './OnboardingDialog'

interface OnboardingProps {
  user: {
    id: string
    email: string
    hasPrivateName: boolean
    avatar_seed: string | null
  }
  ownsKit: boolean
}

/** Shows the welcome pop-up to signed-in students whose first and last name aren't saved. */
export function Onboarding({ user, ownsKit }: OnboardingProps) {
  // Decided once: saving the name in step 1 must not close the later steps.
  const [isNeeded] = useState(() => !user.hasPrivateName)

  return isNeeded ? <OnboardingDialog user={user} ownsKit={ownsKit} /> : null
}
