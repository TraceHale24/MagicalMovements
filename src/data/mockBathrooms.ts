import { Bathroom, BathroomFeature, ParkId, Rating } from '@/types';

/**
 * Sample restroom data. Names and positions are approximate placeholders,
 * good enough to build and test the app; replace them with verified data in Supabase.
 */
type Row = [id: string, name: string, land: string, x: number, y: number, nodeId: string, features: BathroomFeature[], description: string];

const rows: Record<ParkId, Row[]> = {
  'magic-kingdom': [
    ['mk-town-square', 'Town Square Restrooms', 'Main Street, U.S.A.', -40, -430, 'ent', ['large', 'companion'], 'Just inside the gate near City Hall.'],
    ['mk-casey', "Restrooms near Casey's Corner", 'Main Street, U.S.A.', 40, -180, 'hub', ['large'], "Tucked behind Casey's Corner off the hub."],
    ['mk-first-aid', 'First Aid & Baby Care Center', 'Main Street, U.S.A.', 60, -140, 'hub', ['companion', 'baby-care', 'changing-table', 'air-conditioned'], 'Quiet companion restrooms and nursing rooms.'],
    ['mk-jungle', 'Restrooms near Jungle Cruise', 'Adventureland', -220, -100, 'adv', ['changing-table'], 'Across from the Sunshine Tree Terrace.'],
    ['mk-pirates', 'Restrooms near Pirates of the Caribbean', 'Adventureland', -390, 0, 'adv2', ['large', 'changing-table'], 'Bridge side of the Pirates courtyard.'],
    ['mk-pecos', "Restrooms near Pecos Bill's", 'Frontierland', -380, 100, 'front', ['large'], 'Next to the Frontierland trading post.'],
    ['mk-tiana', "Restrooms near Tiana's Bayou Adventure", 'Frontierland', -500, 200, 'front2', ['changing-table'], 'Past the Big Thunder walkway.'],
    ['mk-liberty', 'Liberty Square Restrooms', 'Liberty Square', -220, 180, 'lib', ['air-conditioned'], 'Near Columbia Harbour House.'],
    ['mk-tangled', 'Tangled Restrooms', 'Fantasyland', -60, 230, 'fanW', ['large', 'changing-table'], "Themed to Rapunzel's tower, between Liberty Square and Fantasyland."],
    ['mk-gaston', "Restrooms near Gaston's Tavern", 'Fantasyland', 120, 280, 'fan2', ['changing-table'], "Inside Belle's village."],
    ['mk-dumbo', 'Storybook Circus Restrooms', 'Fantasyland', 300, 320, 'storyb', ['large', 'companion', 'air-conditioned'], 'Big restroom by Dumbo with a cool-down area.'],
    ['mk-cosmic', "Restrooms near Cosmic Ray's", 'Tomorrowland', 180, -30, 'tom', ['large'], "Beside Cosmic Ray's Starlight Café."],
    ['mk-space', 'Restrooms near Space Mountain', 'Tomorrowland', 400, 20, 'tom2', ['changing-table'], 'At the Space Mountain plaza.'],
  ],
  epcot: [
    ['ep-entrance', 'Main Entrance Restrooms', 'World Celebration', 40, 90, 'ent', ['large', 'companion'], 'Left of the turnstiles before Spaceship Earth.'],
    ['ep-test-track', 'Restrooms near Test Track', 'World Discovery', 300, -230, 'east', ['changing-table'], 'Along the Test Track exit path.'],
    ['ep-mission', 'Restrooms near Mission: SPACE', 'World Discovery', 230, -150, 'east', ['air-conditioned'], 'Inside the Mission: SPACE plaza.'],
    ['ep-land', 'The Land Pavilion Restrooms', 'World Nature', -280, -230, 'west', ['large', 'air-conditioned', 'changing-table'], 'Lower level near Sunshine Seasons.'],
    ['ep-seas', 'The Seas Restrooms', 'World Nature', -300, -160, 'west', ['air-conditioned'], 'Inside The Seas pavilion.'],
    ['ep-odyssey', 'Odyssey Center Restrooms', 'World Celebration', 90, -320, 'plaza', ['companion', 'baby-care', 'air-conditioned'], 'Near First Aid and Baby Care.'],
    ['ep-mexico', 'Mexico Pavilion Restrooms', 'World Showcase', -270, -470, 'mex', ['air-conditioned'], 'Left of the pyramid entrance.'],
    ['ep-norway', 'Norway Pavilion Restrooms', 'World Showcase', -400, -570, 'nor', [], 'Behind the Stave Church.'],
    ['ep-germany', 'Germany Pavilion Restrooms', 'World Showcase', -450, -800, 'ger', ['changing-table'], 'Between Germany and China.'],
    ['ep-usa', 'American Adventure Restrooms', 'World Showcase', 30, -1000, 'usa', ['large', 'changing-table'], 'Next to the American Adventure rotunda.'],
    ['ep-japan', 'Japan Pavilion Restrooms', 'World Showcase', 320, -950, 'jpn', [], 'Near the Mitsukoshi store.'],
    ['ep-morocco', 'Morocco Pavilion Restrooms', 'World Showcase', 450, -800, 'mor', ['air-conditioned'], 'Through the archway on the left.'],
    ['ep-france', 'France / International Gateway Restrooms', 'World Showcase', 480, -660, 'fra', ['large'], 'By the International Gateway path.'],
    ['ep-uk', 'United Kingdom Restrooms', 'World Showcase', 400, -540, 'uk', [], 'Behind the Rose & Crown pub.'],
    ['ep-canada', 'Canada Pavilion Restrooms', 'World Showcase', 270, -470, 'can', [], 'Between Canada and the UK.'],
  ],
  'hollywood-studios': [
    ['hs-entrance', 'Guest Relations Restrooms', 'Hollywood Boulevard', 280, 20, 'ent', ['companion', 'baby-care'], 'Just inside the park on the left.'],
    ['hs-oscars', "Restrooms near Oscar's", 'Hollywood Boulevard', 150, 30, 'blvd', ['large'], 'Behind the Oscar’s Super Service station.'],
    ['hs-rosies', "Restrooms near Rosie's All-American", 'Sunset Boulevard', 130, -170, 'sunset', ['changing-table'], 'Across from the Sunset Ranch Market.'],
    ['hs-tower', 'Tower of Terror / Rock ’n’ Roller Restrooms', 'Sunset Boulevard', 260, -280, 'tot', ['large'], 'At the end of Sunset Blvd between the two coasters.'],
    ['hs-echo', 'Echo Lake Restrooms', 'Echo Lake', 60, 170, 'echo', ['changing-table'], 'Near Star Tours.'],
    ['hs-commissary', 'Commissary Lane Restrooms', 'Commissary Lane', -90, 100, 'comm', ['air-conditioned'], 'Next to the ABC Commissary.'],
    ['hs-grand', 'Grand Avenue Restrooms', 'Grand Avenue', -170, 220, 'grand', [], 'Beside BaseLine Tap House.'],
    ['hs-docking', 'Docking Bay 7 Restrooms', "Star Wars: Galaxy's Edge", -380, 280, 'ge', ['large', 'changing-table'], 'Themed restrooms in Black Spire Outpost.'],
    ['hs-rise', 'Restrooms near Rise of the Resistance', "Star Wars: Galaxy's Edge", -470, 80, 'ge2', [], 'On the path toward the Resistance base.'],
    ['hs-toy', 'Toy Story Land Restrooms', 'Toy Story Land', -270, -70, 'tsl', ['large', 'changing-table'], "Near Woody's Lunch Box."],
    ['hs-animation', 'Animation Courtyard Restrooms', 'Animation Courtyard', -160, -50, 'anim', ['air-conditioned'], 'Behind the courtyard arch.'],
  ],
  'animal-kingdom': [
    ['ak-oasis', 'Oasis Restrooms', 'Oasis', 30, 320, 'oasis', ['large', 'companion'], 'Right after the entry plaza.'],
    ['ak-island-n', 'Restrooms near Island Mercantile', 'Discovery Island', -70, 90, 'diN', ['changing-table'], 'Facing the Tree of Life.'],
    ['ak-flame', 'Restrooms near Flame Tree Barbecue', 'Discovery Island', 60, -120, 'diS', ['large'], 'On the path toward DinoLand.'],
    ['ak-baby', 'Discovery Island Baby Care Center', 'Discovery Island', -120, -40, 'diW', ['companion', 'baby-care', 'changing-table', 'air-conditioned'], 'Next to First Aid.'],
    ['ak-satuli', "Restrooms near Satu'li Canteen", 'Pandora', -370, -80, 'pan', ['large', 'changing-table'], 'Across the bridge into Pandora.'],
    ['ak-fop', 'Restrooms near Flight of Passage', 'Pandora', -510, -170, 'pan2', [], 'Near the ride exit.'],
    ['ak-tusker', 'Restrooms near Tusker House', 'Africa', -270, 220, 'har', ['changing-table'], 'In Harambe village.'],
    ['ak-safari', 'Kilimanjaro Safaris Restrooms', 'Africa', -420, 320, 'kili', ['large'], 'Next to the safari entrance.'],
    ['ak-yak', 'Restrooms near Yak & Yeti', 'Asia', 240, 130, 'asia', ['air-conditioned'], 'On the Asia path by the lake.'],
    ['ak-everest', 'Expedition Everest Restrooms', 'Asia', 420, -60, 'ever', ['large'], 'Past the Everest gift shop.'],
    ['ak-resto', 'Restaurantosaurus Restrooms', 'DinoLand U.S.A.', 210, -220, 'dino', ['changing-table'], 'Just inside DinoLand.'],
    ['ak-dinosaur', 'Restrooms near DINOSAUR', 'DinoLand U.S.A.', 260, -360, 'dino2', [], 'By the DINOSAUR plaza.'],
  ],
};

export const MOCK_BATHROOMS: Bathroom[] = (Object.keys(rows) as ParkId[]).flatMap((parkId) =>
  rows[parkId].map(([id, name, land, x, y, nodeId, features, description]) => ({
    id, parkId, name, land, x, y, nodeId, features, description,
  })),
);

// Deterministic seed ratings so the app has something to show on first launch.
const comments = [
  'Spotless and the line moved fast.',
  'A little crowded after the parade.',
  'Great AC, a nice break from the heat.',
  'Needed paper towels restocked.',
  'Hidden gem, barely anyone here.',
  'Long line midday, go early.',
  undefined,
];
const names = ['Ashley', 'Marcus', 'Priya', 'Dan', 'Jo', 'Sam', 'Lee'];

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

export const MOCK_RATINGS: Rating[] = MOCK_BATHROOMS.flatMap((b, i) => {
  const rand = seeded(i + 7);
  const n = 2 + Math.floor(rand() * 4);
  return Array.from({ length: n }, (_, j) => {
    const overall = 2 + Math.round(rand() * 3);
    return {
      id: `seed-${b.id}-${j}`,
      bathroomId: b.id,
      overall,
      cleanliness: Math.max(1, Math.min(5, overall + Math.round(rand() * 2 - 1))),
      waitMinutes: Math.round(rand() * 10),
      comment: comments[Math.floor(rand() * comments.length)],
      userName: names[Math.floor(rand() * names.length)],
      createdAt: new Date(Date.UTC(2026, 10, 1 + ((i + j) % 30))).toISOString(),
    };
  });
});
