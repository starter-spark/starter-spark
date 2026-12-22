'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { rateLimitAction } from '@/lib/rate-limit'
import { saveStudentName } from '@/lib/save-student-name'
import {
  parseOnboardingAnswers,
  type OnboardingAnswers,
} from '@/lib/onboarding'

export async function saveOnboardingAnswers(
  answers: OnboardingAnswers,
): Promise<{ error?: string }> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'Please sign in again to save this.' }
  }

  const rateLimitResult = await rateLimitAction(user.id, 'profileUpdate')
  if (!rateLimitResult.success) {
    return {
      error: rateLimitResult.error || 'Too many tries. Please wait a minute.',
    }
  }

  const parsed = parseOnboardingAnswers(answers)
  if ('error' in parsed) return parsed

  if (parsed.name) {
    const result = await saveStudentName(supabase, user.id, parsed.name)
    if (result.error) return result
  }

  if (Object.keys(parsed.update).length > 0) {
    const { error } = await supabase
      .from('profiles')
      .update({ ...parsed.update, updated_at: new Date().toISOString() })
      .eq('id', user.id)

    if (error) {
      console.error('Error saving onboarding answers:', error)
      return { error: "We couldn't save that. Please try again." }
    }
  }

  revalidatePath('/', 'layout') // Refresh the name and picture in the header
  return {}
}
