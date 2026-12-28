// Product photos per flavor id (used when the offer from the dashboard has no image for a flavor)
import cola from './assets/cola.webp'
import pineapple from './assets/pineapple.webp'
import lemon from './assets/lemon_mint.webp'
import greenApple from './assets/green_apple.webp'
import mixBerries from './assets/mix_berries.webp'
import spreadOriginal from './assets/spread/spread-chocolate.webp'
import spreadKids from './assets/spread/spread-kids.webp'
import spreadProtein from './assets/spread/spread-protein.webp'
import spreadVegan from './assets/spread/spread-vegan.webp'
import spreadPrestige from './assets/spread/spread-prestige.webp'
import spreadSeyami from './assets/spread/spread-seyami.webp'
import spreadDark from './assets/spread/spread-dark.webp'
import spreadKeto from './assets/spread/spread-keto.webp'
import spreadPeanut from './assets/spread/spread-peanuts.webp'

export const flavorImageById = {
  cola: { cola, pineapple, lemon, greenApple, mixBerries },
  spread: {
    original: spreadOriginal, kids: spreadKids, protein: spreadProtein, vegan: spreadVegan,
    prestige: spreadPrestige, seyami: spreadSeyami, dark: spreadDark, keto: spreadKeto, peanut: spreadPeanut,
  },
}
