# Magical Movements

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
  parks.ts                  walkway graphs for each park (nodes and edges, in meters)
  mockBathrooms.ts          sample restrooms and seed ratings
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
2. In the SQL editor, run `supabase/migrations/0001_init.sql`, then `0002_api_grants.sql`, then `supabase/seed.sql`.
3. Copy `.env.example` to `.env` and fill in `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY`.
4. Restart `npx expo start --clear`. The app switches to Supabase automatically; no screen code changes.

If you edit `mockBathrooms.ts`, run `npm run seed:sql` to regenerate `seed.sql`.

The schema allows anonymous ratings for now. Once you add sign-in, change the `anyone can rate` policy to require `auth.uid()`.

## Maps

- iOS uses Apple Maps and Android uses Google Maps, through `react-native-maps`. Pins, your location and the route are drawn on top. The globe button switches to satellite view.
- Web has no real map: it uses the drawn map in `ParkMap.web.tsx`.
- Expo Go and iOS need no map key. **Android store builds** need a Google Maps key: enable "Maps SDK for Android" in Google Cloud, then set `GOOGLE_MAPS_API_KEY` in `.env`. `app.config.js` passes it to the build.

## Data caveats

Restroom names, positions and the walkway graphs are **approximate sample data**. Before launch:

- Verify each restroom's location, ideally by walking the parks and recording GPS points.
- Refine the walkway nodes in `parks.ts` to match real paths. The park origins are real lat/lng, so GPS positions line up once the coordinates are accurate.
- "Disney", the park names and related marks are Disney trademarks. Check the branding rules before publishing to the App Store or Google Play.

## Next steps

- Import park walkways and restroom locations from OpenStreetMap so pins and routes match the real map.
- Sign-in (Supabase Auth) to tie ratings to users and limit spam.
- Live "line right now" reports that expire after about 30 minutes.
- Builds for the stores with EAS: `npx eas-cli@latest build`.
