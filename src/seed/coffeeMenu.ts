/**
 * More coffee for the Coffee & Eatery menu (client request, Dec 2026). Shared by the seed (fresh databases)
 * and src/scripts/coffee-menu.ts (existing ones). Prices are not known yet: showPrice stays off, like the
 * other coffee items. Photos are temporary Unsplash photos (stockPhotos.ts), keyed `menu-<key>`.
 */
export type CoffeeItem = {
  /** Photo slot: temp-menu-<key>.webp */
  key: string
  en: { name: string; description: string }
  id: { name: string; description: string }
}

export const COFFEE_MENU: CoffeeItem[] = [
  {
    key: 'espresso',
    en: { name: 'Espresso', description: 'A short, rich shot with golden crema' },
    id: { name: 'Espresso', description: 'Satu shot kopi pekat dengan crema keemasan' },
  },
  {
    key: 'americano',
    en: { name: 'Americano', description: 'Espresso with hot water, hot or iced' },
    id: { name: 'Americano', description: 'Espresso dengan air, panas atau dingin' },
  },
  {
    key: 'cappuccino',
    en: { name: 'Cappuccino', description: 'Espresso, steamed milk and thick foam' },
    id: { name: 'Cappuccino', description: 'Espresso, susu, dan busa tebal' },
  },
  {
    key: 'mont-blanc',
    en: { name: 'Mont Blanc', description: 'Iced coffee under a thick, sweet cream topping' },
    id: { name: 'Mont Blanc', description: 'Es kopi dengan topping krim manis yang tebal' },
  },
  {
    key: 'kopi-susu-aren',
    en: { name: 'Es Kopi Susu Gula Aren', description: 'Iced coffee with milk and palm sugar' },
    id: { name: 'Es Kopi Susu Gula Aren', description: 'Es kopi susu dengan gula aren' },
  },
  {
    key: 'affogato',
    en: { name: 'Affogato', description: 'Espresso poured over vanilla ice cream' },
    id: { name: 'Affogato', description: 'Espresso disiram di atas es krim vanila' },
  },
]
