# Cat's Magical Movements

An iOS and Android app (Expo / React Native) for finding and rating restrooms at Walt Disney World's four theme parks: Magic Kingdom, EPCOT, Hollywood Studios and Animal Kingdom.

## Features

- **Restrooms by park**: every restroom, with its land, description and features (companion, baby care, A/C…).
- **Fastest route**: your live GPS position is placed on a walkway map of the park. A shortest-path search (Dijkstra) along the walkways ranks restrooms by **walk time + average reported wait**.
  - When you're not in the park (or location is off), routing starts from the park entrance.
  - Tap anywhere on the map to set your position yourself; tap a pin to route to that restroom.
  - "Open walking directions in Maps" hands off to Apple Maps or Google Maps.
- **Ratings**: overall stars, cleanliness stars, wait time and a comment. Wait times feed back into the "fastest" ranking.
- Sort by Fastest, Closest or Top Rated, and filter by features.

## Run it

```bash
npm install
npx expo start          # then press i (iOS simulator), a (Android emulator), or scan the QR with Expo Go
npx expo start --web    # quick check in a browser
```

Checks: `npx tsc --noEmit`, `npx expo lint`.

## Project layout

```
src/app/                    screens (Expo Router)
  index.tsx                 park picker
  park/[parkId].tsx         map, fastest pick, sortable list
  bathroom/[id].tsx         details and reviews
  rate/[id].tsx             rating form (modal)
src/components/             ParkMap (real map on iOS/Android, drawn SVG map on web), Stars, FeatureChips
src/data/
  parkMeta.ts               park names, colors, map origin, OSM outline id, entrance hint
  parks.ts                  parks = parkMeta + the imported OSM paths
  osm/<park>.json           walking paths, outline, entrance and lands (generated)
  restrooms.json            restrooms (generated from OSM)
  mockBathrooms.ts          restrooms + sample ratings for mock mode
  repository.ts             BathroomRepository interface (the data contract)
  mockRepository.ts         mock backend; your ratings persist on the device
  supabaseRepository.ts     Supabase backend
  index.ts                  picks Supabase when env vars are set, otherwise the mock
src/lib/                    routing (Dijkstra), geo math, location hook, data context
supabase/migrations/        database schema
supabase/seed.sql           restrooms generated from the mock data
```

## Hooking up Supabase

1. Create a Supabase project.
2. In the SQL editor, run the files in `supabase/migrations/` in order (`0001`, `0002`, `0003`), then `supabase/seed.sql`.
3. Copy `.env.example` to `.env` and fill in `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY`.
4. Restart `npx expo start --clear`. The app switches to Supabase automatically; no screen code changes.

## Park data from OpenStreetMap

Walking paths and restrooms come from [OpenStreetMap](https://www.openstreetmap.org) (© OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright)). The app shows this credit under the map; keep it there.

To refresh the data:

```bash
npm run import:osm   # downloads from the Overpass API, writes src/data/osm/*.json and src/data/restrooms.json
npm run seed:sql     # regenerates supabase/seed.sql
```

Then run `seed.sql` in Supabase. It removes restrooms that are no longer in the data, along with their ratings.

What the import does:
- Keeps walking paths (footways, steps, pedestrian areas) and leaves out service roads, ride tracks and private paths.
- Merges restrooms mapped as separate men's/women's points, skips portable and staff-only ones, and skips any more than 120 m from a guest path (backstage, or train-only like Rafiki's Planet Watch).
- Names each restroom after the nearest attraction or restaurant, and takes its land from the land outlines in OSM.
- Starts routing at the walkway nearest each park's entrance hint in `parkMeta.ts`.

Restrooms you find missing or wrong are best fixed in OpenStreetMap itself, then re-imported.

`npx tsx --tsconfig tsconfig.json scripts/dev/check-routing.ts` checks that every restroom is reachable from each entrance.

The schema allows anonymous ratings for now. Once you add sign-in, change the `anyone can rate` policy to require `auth.uid()`.

## Maps

- iOS uses Apple Maps and Android uses Google Maps, through `react-native-maps`. Pins, your location and the route are drawn on top. The globe button switches to satellite view.
- Web has no real map: it uses the drawn map in `ParkMap.web.tsx`.
- Expo Go and iOS need no map key. **Android store builds** need a Google Maps key: enable "Maps SDK for Android" in Google Cloud, then set `GOOGLE_MAPS_API_KEY` in `.env`. `app.config.js` passes it to the build.

## Data caveats

- OpenStreetMap is community-maintained: a restroom may be missing, closed or slightly off. Spot-check in the parks before launch.
- Ratings in mock mode are generated samples.
- "Disney", the park names and related marks are Disney trademarks. Check the branding rules before publishing to the App Store or Google Play.

## Next steps

- Sign-in (Supabase Auth) to tie ratings to users and limit spam.
- Live "line right now" reports that expire after about 30 minutes.
- Builds for the stores with EAS: `npx eas-cli@latest build`.
