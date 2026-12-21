import { getContents } from '@/lib/content'
import { HeroFilm } from './HeroFilm'

const DEFAULT_CONTENT = {
  'home.hero.headline': 'Smart kits. Zero stress.',
  'home.hero.cta_primary': 'Shop Kits',
  'home.hero.cta_secondary': 'Explore Free Courses',
}

export async function HeroWrapper() {
  const content = await getContents(
    Object.keys(DEFAULT_CONTENT),
    DEFAULT_CONTENT,
  )

  return (
    <HeroFilm
      headline={content['home.hero.headline']}
      ctaPrimary={content['home.hero.cta_primary']}
      ctaSecondary={content['home.hero.cta_secondary']}
    />
  )
}
