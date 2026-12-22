import type { createClient } from '@/lib/supabase/server'
import { publicName, type StudentName } from '@/lib/student-name'

/** Saves the full name privately and the short form on the public profile. */
export async function saveStudentName(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  name: StudentName,
): Promise<{ error?: string }> {
  // Public profile first: the pop-up stops asking once the private name exists.
  const { error: profileError } = await supabase
    .from('profiles')
    .update({
      full_name: publicName(name),
      updated_at: new Date().toISOString(),
    })
    .eq('id', userId)

  if (profileError) {
    console.error('Error saving public name:', profileError)
    return { error: "We couldn't save your name. Please try again." }
  }

  const { error: userError } = await supabase.auth.updateUser({
    data: { first_name: name.firstName, last_name: name.lastName },
  })

  if (userError) {
    console.error('Error saving private name:', userError)
    return { error: "We couldn't save your name. Please try again." }
  }

  return {}
}
