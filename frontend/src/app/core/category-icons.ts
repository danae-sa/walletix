// Icon gallery of the categories (names of Google's Material Icons font).
// The API keeps the chosen name in "urlIconoCategoria", so the database does not change.

export const CATEGORY_ICONS: string[] = [
  // Expenses
  'restaurant', 'local_grocery_store', 'local_cafe', 'directions_bus', 'local_gas_station', 'flight',
  'home', 'bolt', 'water_drop', 'wifi', 'smartphone', 'local_hospital', 'fitness_center', 'spa',
  'school', 'menu_book', 'sports_esports', 'movie', 'music_note', 'celebration', 'shopping_bag',
  'checkroom', 'pets', 'child_care', 'card_giftcard', 'volunteer_activism', 'receipt_long',
  // Incomes
  'payments', 'work', 'laptop', 'trending_up', 'savings', 'attach_money',
  // Generic
  'category',
];

export const DEFAULT_CATEGORY_ICON = 'category';

// Colors of the palette: all of them keep the white check mark readable
export const CATEGORY_COLORS: { hex: string; name: string }[] = [
  { hex: '#C46F6F', name: 'color.red' },
  { hex: '#C88252', name: 'color.orange' },
  { hex: '#AC8E3F', name: 'color.yellow' },
  { hex: '#869A51', name: 'color.lime' },
  { hex: '#6C9D7B', name: 'color.green' },
  { hex: '#5D9A94', name: 'color.teal' },
  { hex: '#6697BD', name: 'color.sky' },
  { hex: '#6C84C0', name: 'color.blue' },
  { hex: '#7F7FBE', name: 'color.indigo' },
  { hex: '#9A7DBE', name: 'color.purple' },
  { hex: '#BF7DA1', name: 'color.pink' },
  { hex: '#8A848E', name: 'color.gray' },
];

// Older categories were saved with an image URL: they show the generic icon
export function categoryIcon(value: string | null | undefined): string {
  return value && CATEGORY_ICONS.includes(value) ? value : DEFAULT_CATEGORY_ICON;
}
