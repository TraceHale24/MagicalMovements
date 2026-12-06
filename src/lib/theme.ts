export const colors = {
  bg: '#F6F7FB',
  card: '#FFFFFF',
  text: '#1B1E28',
  muted: '#6B7183',
  border: '#E4E7EF',
  star: '#F5B301',
  user: '#1C7ED6',
  good: '#2F9E44',
  warn: '#E67700',
  bad: '#E03131',
};

export const featureLabels = {
  companion: 'Companion',
  'baby-care': 'Baby Care',
  'changing-table': 'Changing Table',
  large: 'Large',
  'air-conditioned': 'A/C',
} as const;

export const fmtMin = (m: number) => (m < 1 ? '<1 min' : `${Math.round(m)} min`);
export const fmtDist = (meters: number) => {
  const ft = meters * 3.281;
  return ft < 1000 ? `${Math.round(ft / 10) * 10} ft` : `${(ft / 5280).toFixed(2)} mi`;
};
