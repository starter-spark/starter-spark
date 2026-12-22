'use client'

import { useState } from 'react'
import { OnboardingDialog } from './OnboardingDialog'

interface OnboardingProps {
  user: {
    id: string
    email: string
    full_name: string | null
    avatar_seed: string | null
  }
  ownsKit: boolean
}

/** Shows the welcome pop-up to signed-in students who have no saved name. */
export function Onboarding({ user, ownsKit }: OnboardingProps) {
  // Decided once: saving the name in step 1 must not close the later steps.
  const [isNeeded] = useState(() => !user.full_name?.trim())

  return isNeeded ? <OnboardingDialog user={user} ownsKit={ownsKit} /> : null
}
