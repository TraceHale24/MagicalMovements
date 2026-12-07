/** Cat's reviews, paired with a random favorite restroom in each park (for now). */
export interface CatReview {
  stars: number; // Cat's rating, 1-5
  text: string;
}

export const CAT_REVIEWS: CatReview[] = [
  { stars: 5, text: 'Ten out of ten. Would hold it all the way across the park for this one again.' },
  { stars: 5, text: 'The hand dryer had more power than any ride I went on today.' },
  { stars: 5, text: 'Walked in hot and grumpy, walked out cool and emotionally stable. Healing.' },
  { stars: 5, text: "Zero line. I suspect a secret. I will tell no one. (I'm telling you.)" },
  { stars: 4, text: 'Mirror lighting so flattering I took three selfies. No regrets.' },
  { stars: 4, text: "Smelled faintly of churros. Unclear if that's a good sign, but I'm choosing joy." },
  { stars: 5, text: 'The air conditioning in here deserves its own fan club. I would be president.' },
  { stars: 5, text: 'Working lock, full roll, a hook for my bag. The holy trinity.' },
  { stars: 4, text: 'Shorter wait than the snack cart outside. Priorities: sorted.' },
  { stars: 4, text: 'The automatic faucet and I finally understood each other on the third wave.' },
  { stars: 5, text: "So clean I briefly considered moving in. Rent's free and there's AC." },
  { stars: 4, text: 'Sprinted past a parade to get here. Worth every dodged stroller.' },
];
