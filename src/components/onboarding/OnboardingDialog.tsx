'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Loader2, MessageCircle, UserCog, Wrench } from 'lucide-react'
import { ClaimCodeForm } from '@/app/(marketing)/workshop/ClaimCodeForm'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { UserAvatar } from '@/components/ui/user-avatar'
import {
  isQuietPath,
  isSnoozed,
  type OnboardingAnswers,
  type SkillLevel,
} from '@/lib/onboarding'
import {
  MAX_NAME_PART_LENGTH,
  parseStudentName,
  publicName,
} from '@/lib/student-name'
import { saveOnboardingAnswers } from './actions'

interface OnboardingDialogProps {
  user: { id: string; email: string; avatar_seed: string | null }
  ownsKit: boolean
}

type Step = 'name' | 'picture' | 'experience' | 'kit' | 'tour'

const AVATAR_COUNT = 8

const EXPERIENCE_OPTIONS: { value: SkillLevel; label: string }[] = [
  { value: 'beginner', label: 'None yet' },
  { value: 'intermediate', label: 'A little, like LEGO or craft kits' },
  { value: 'advanced', label: "A lot, I'm always building something" },
]

const TOUR = [
  {
    icon: Wrench,
    title: 'Workshop',
    text: 'Your kits, lessons and progress. Finish a course to get a certificate.',
  },
  {
    icon: MessageCircle,
    title: 'Community',
    text: 'Stuck? Ask a question, or help someone else with theirs.',
  },
  {
    icon: UserCog,
    title: 'Account',
    text: 'Change your name or picture any time.',
  },
]

function snoozeKey(userId: string) {
  return `onboarding_snoozed_${userId}`
}

function readSnooze(userId: string): string | null {
  try {
    return localStorage.getItem(snoozeKey(userId))
  } catch {
    return null
  }
}

function writeSnooze(userId: string) {
  try {
    localStorage.setItem(snoozeKey(userId), String(Date.now()))
  } catch {
    // Storage can be blocked. The pop-up then returns on the next full load.
  }
}

export function OnboardingDialog({ user, ownsKit }: OnboardingDialogProps) {
  const pathname = usePathname()
  const router = useRouter()
  // Fixed when it opens, so claiming a kit doesn't renumber the steps.
  const [steps] = useState<Step[]>(() => [
    'name',
    'picture',
    'experience',
    ...(ownsKit ? [] : (['kit'] as const)),
    'tour',
  ])
  const [status, setStatus] = useState<'waiting' | 'open' | 'closed'>('waiting')
  const [stepIndex, setStepIndex] = useState(0)
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  // Also fixed: saving a picture changes user.avatar_seed.
  const [avatarSeeds] = useState(() => {
    const variants = Array.from(
      { length: AVATAR_COUNT },
      (_, index) => `${user.id}-${index + 1}`,
    )
    return [...new Set([user.avatar_seed || user.id, ...variants])].slice(
      0,
      AVATAR_COUNT,
    )
  })
  const [avatarSeed, setAvatarSeed] = useState(user.avatar_seed || user.id)
  const [skillLevel, setSkillLevel] = useState<SkillLevel | ''>('')
  const [hasClaimed, setHasClaimed] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)

  const quiet = isQuietPath(pathname)

  useEffect(() => {
    if (status !== 'waiting' || quiet) return
    if (isSnoozed(readSnooze(user.id), Date.now())) return
    // Let the page they came for show up first.
    const timer = setTimeout(() => {
      setStatus('open')
    }, 600)
    return () => {
      clearTimeout(timer)
    }
  }, [status, quiet, user.id])

  // Move focus with the step so screen readers announce it.
  useEffect(() => {
    if (stepIndex > 0) titleRef.current?.focus()
  }, [stepIndex])

  // eslint-disable-next-line security/detect-object-injection -- bounded index
  const step = steps[stepIndex]

  const goTo = (index: number) => {
    setError(null)
    setStepIndex(index)
  }

  const close = () => {
    writeSnooze(user.id)
    setStatus('closed')
  }

  const save = async (answers: OnboardingAnswers) => {
    setIsSaving(true)
    setError(null)
    try {
      const result = await saveOnboardingAnswers(answers)
      if (result.error) {
        setError(result.error)
      } else {
        goTo(stepIndex + 1)
      }
    } catch {
      setError("We couldn't save that. Please try again.")
    } finally {
      setIsSaving(false)
    }
  }

  const parsedName = parseStudentName(firstName, lastName)

  const handleNext = () => {
    if (step === 'name') {
      if ('error' in parsedName) {
        setError(parsedName.error)
        return
      }
      void save({ name: parsedName.name })
    } else if (step === 'picture') {
      void save({ avatarSeed })
    } else if (step === 'experience') {
      if (!skillLevel) {
        setError('Please pick one of the answers.')
        return
      }
      void save({ skillLevel })
    } else if (step === 'kit') {
      goTo(stepIndex + 1)
    } else {
      close()
    }
  }

  // eslint-disable-next-line security/detect-object-injection -- typed key
  const heading = {
    name: {
      title: 'Welcome to StarterSpark!',
      description: "Let's get you set up. What's your name?",
    },
    picture: {
      title: `Nice to meet you, ${firstName.trim()}!`,
      description: 'Pick a picture for your profile.',
    },
    experience: {
      title: 'How much tinkering have you done?',
      description: 'Any answer is fine. Everyone starts somewhere.',
    },
    kit: {
      title: 'Do you have a kit?',
      description: 'Type the code from your card to unlock its lessons.',
    },
    tour: {
      title: `You're all set, ${firstName.trim()}!`,
      description: "Here's where to find things.",
    },
  }[step]

  // eslint-disable-next-line security/detect-object-injection -- typed key
  const nextLabel = {
    name: 'Next',
    picture: 'Next',
    experience: 'Next',
    kit: hasClaimed ? 'Next' : "I don't have a code yet",
    tour: 'Done',
  }[step]

  return (
    <Dialog
      open={status === 'open' && !quiet}
      onOpenChange={(open) => {
        if (!open) close()
      }}
    >
      <DialogContent
        className="max-h-[calc(100dvh-2rem)] gap-6 overflow-y-auto rounded border-slate-200 bg-white p-6 sm:max-w-md sm:p-8"
        // A stray click on the page shouldn't throw away their answers.
        onInteractOutside={(e) => {
          e.preventDefault()
        }}
      >
        <div>
          <p className="text-sm text-slate-600">
            Step {stepIndex + 1} of {steps.length}
          </p>
          <div aria-hidden="true" className="mt-2 flex gap-1.5">
            {steps.map((id, index) => (
              <div
                key={id}
                className={`h-1 flex-1 ${index <= stepIndex ? 'bg-cyan-700' : 'bg-slate-200'}`}
              />
            ))}
          </div>
        </div>

        <div>
          <DialogTitle
            ref={titleRef}
            tabIndex={-1}
            className="font-mono text-2xl font-normal leading-tight text-slate-900 outline-none break-words"
          >
            {heading.title}
          </DialogTitle>
          <DialogDescription className="mt-2 text-base text-slate-600">
            {heading.description}
          </DialogDescription>
        </div>

        <form
          id="onboarding-step"
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            handleNext()
          }}
          className={step === 'kit' ? 'hidden' : undefined}
        >
          {step === 'name' && (
            <div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label
                    htmlFor="onboarding-first-name"
                    className="mb-2 font-mono text-slate-700"
                  >
                    First name
                  </Label>
                  <Input
                    id="onboarding-first-name"
                    autoComplete="given-name"
                    value={firstName}
                    onChange={(e) => {
                      setFirstName(e.target.value)
                    }}
                    className="bg-slate-50 border-slate-200 focus:border-cyan-700"
                    maxLength={MAX_NAME_PART_LENGTH}
                    disabled={isSaving}
                    aria-invalid={!!error && !firstName.trim()}
                    aria-describedby="onboarding-name-help"
                  />
                </div>
                <div>
                  <Label
                    htmlFor="onboarding-last-name"
                    className="mb-2 font-mono text-slate-700"
                  >
                    Last name
                  </Label>
                  <Input
                    id="onboarding-last-name"
                    autoComplete="family-name"
                    value={lastName}
                    onChange={(e) => {
                      setLastName(e.target.value)
                    }}
                    className="bg-slate-50 border-slate-200 focus:border-cyan-700"
                    maxLength={MAX_NAME_PART_LENGTH}
                    disabled={isSaving}
                    aria-invalid={!!error && !lastName.trim()}
                    aria-describedby="onboarding-name-help"
                  />
                </div>
              </div>
              <p
                id="onboarding-name-help"
                className="mt-3 text-sm text-slate-600 break-words"
              >
                Your full name goes on your course certificates. On the forum,
                people only see{' '}
                {'name' in parsedName
                  ? publicName(parsedName.name)
                  : 'your first name and last initial'}
                {'name' in parsedName ? '' : '.'}
              </p>
            </div>
          )}

          {step === 'picture' && (
            <RadioGroup
              value={avatarSeed}
              onValueChange={setAvatarSeed}
              disabled={isSaving}
              aria-label="Profile picture"
              className="grid-cols-4 gap-3"
            >
              {avatarSeeds.map((seed, index) => (
                <Label
                  key={seed}
                  className="cursor-pointer justify-center rounded border-2 border-transparent p-2 hover:bg-slate-50 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-cyan-700 has-[[data-state=checked]]:border-cyan-700 has-[[data-state=checked]]:bg-cyan-50"
                >
                  <RadioGroupItem
                    value={seed}
                    aria-label={`Picture ${index + 1}`}
                    className="sr-only"
                  />
                  <UserAvatar
                    user={{
                      id: user.id,
                      full_name: firstName,
                      avatar_seed: seed,
                    }}
                    size="xl"
                    className="aspect-square h-auto w-full max-w-16"
                  />
                </Label>
              ))}
            </RadioGroup>
          )}

          {step === 'experience' && (
            <RadioGroup
              value={skillLevel}
              onValueChange={(value) => {
                setSkillLevel(value as SkillLevel)
                setError(null)
              }}
              disabled={isSaving}
              aria-label="Your experience"
            >
              {EXPERIENCE_OPTIONS.map((option) => (
                <Label
                  key={option.value}
                  className="cursor-pointer gap-3 rounded border border-slate-200 p-4 text-base font-normal text-slate-900 hover:border-slate-300 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-cyan-700 has-[[data-state=checked]]:border-cyan-700 has-[[data-state=checked]]:bg-cyan-50"
                >
                  <RadioGroupItem value={option.value} />
                  {option.label}
                </Label>
              ))}
            </RadioGroup>
          )}

          {step === 'tour' && (
            <ul className="space-y-4">
              {TOUR.map(({ icon: Icon, title, text }) => (
                <li key={title} className="flex gap-3">
                  <Icon
                    className="mt-0.5 h-5 w-5 flex-shrink-0 text-cyan-700"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-mono text-slate-900">{title}</p>
                    <p className="text-sm text-slate-600">{text}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </form>

        {step === 'kit' && (
          <ClaimCodeForm
            onClaimed={() => {
              setHasClaimed(true)
              router.refresh() // Show the kit on the page behind the pop-up
            }}
          />
        )}

        {error && (
          <p
            role="alert"
            className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-600"
          >
            {error}
          </p>
        )}

        <div className="flex items-center justify-between gap-3">
          {step === 'name' ? (
            <Button
              type="button"
              variant="ghost"
              onClick={close}
              className="font-mono text-slate-600"
            >
              Not now
            </Button>
          ) : (
            <Button
              type="button"
              variant="ghost"
              disabled={isSaving}
              onClick={() => {
                goTo(stepIndex - 1)
              }}
              className="font-mono text-slate-600"
            >
              Back
            </Button>
          )}

          <div className="flex gap-3">
            {step === 'tour' && pathname !== '/workshop' && (
              <Button asChild variant="outline" className="font-mono">
                <Link href="/workshop" onClick={close}>
                  Go to Workshop
                </Link>
              </Button>
            )}
            <Button
              type="submit"
              form="onboarding-step"
              disabled={isSaving}
              variant={step === 'kit' && !hasClaimed ? 'outline' : 'default'}
              className={
                step === 'kit' && !hasClaimed
                  ? 'font-mono'
                  : 'bg-cyan-700 font-mono text-white hover:bg-cyan-600'
              }
            >
              {isSaving && (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              )}
              {nextLabel}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
