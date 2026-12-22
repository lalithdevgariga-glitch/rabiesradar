# 🐶 RabiesRadar

**Report stray dogs that need help, and show NGOs where to run their next vaccination drive.**

Built for GenHacks 2026 (Healthcare & Environmental track).

🔗 **Live app:** https://rabiesradar.vercel.app
🎥 **Demo video:** _add your YouTube link here_

## The problem

Rabies kills an estimated **5,726 people in India every year**, and domestic dogs cause up to 99% of human rabies cases worldwide ([WHO India](https://www.who.int/india/health-topics/rabies)). In Hyderabad, people see sick or injured stray dogs every day but have no easy way to tell anyone *where* they are or *how serious* it looks. NGOs that run vaccination and sterilisation drives have to guess where they are needed most.

## What it does

**For anyone (the report page)**
1. Take a photo of the dog from a safe distance.
2. Tap **Get my location**.
3. Tick what you can see: wound, limping, very thin, drooling or foaming, aggressive, staggering.
4. Press **Send report**.

**For NGOs (the dashboard)**
- 🗺️ **Map** of every report, coloured by urgency (red, orange, green). Tap a pin to see the photo, signs and notes.
- 🚨 **Urgent list**: the dogs most likely to need help first. Tap one to jump to it on the map.
- 📍 **Hotspots**: areas where 3 or more reports are within 500 m of each other, ranked by total urgency. These are the best places for the next vaccination drive.

## How the urgency score works

The score is a **triage** score, not a diagnosis. Rabies signs count most:

| Sign | Points |
|---|---|
| Drooling or foaming | 3 |
| Staggering or wobbly | 3 |
| Aggressive or biting at things | 3 |
| Wound or bleeding | 2 |
| Limping | 1 |
| Very thin | 1 |

The **database calculates the score itself** from the ticks, so nobody can send a fake score.

## How it's built

| Part | Tool |
|---|---|
| Website | HTML, CSS and JavaScript with [Vite](https://vite.dev) |
| Database and photo storage | [Supabase](https://supabase.com) (Postgres) |
| Map | [Leaflet](https://leafletjs.com) with OpenStreetMap |
| Hotspots | DBSCAN clustering from [Turf.js](https://turfjs.org) |
| Hosting | [Vercel](https://vercel.com) |
| Keeping the database awake | A daily GitHub Action |

**Safety and privacy choices**
- **Row Level Security** is on: anyone can add and view reports, but nobody can edit or delete them.
- Photos are **shrunk in the browser** to 1280 px before upload. This makes uploads fast on mobile data and removes hidden location data from the photo file.
- Notes typed by reporters are shown as plain text, so nobody can inject code into the dashboard.
- Only the public "publishable" key is used in the website. The secret key is never in the code.

## Run it yourself

1. Create a free Supabase project and run [`supabase/schema.sql`](supabase/schema.sql) in its SQL Editor.
2. Create a file called `.env.local`:
   ```
   VITE_SUPABASE_URL=your-project-url
   VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
   ```
3. Run:
   ```
   npm install
   npm run dev
   ```

## Safety note for reporters

Stay a few metres away. Don't touch or feed the dog. If you are bitten or scratched, wash the wound with soap and running water for 15 minutes and go to a hospital the same day for rabies shots.

## AI tools used

- **Claude (Anthropic)** helped plan the project, explained each step, wrote and debugged code with me, and helped draft this README.
- **GitHub Copilot** was available in the editor.

## What's next

- Ask Blue Cross of Hyderabad and other NGOs what else they need on the dashboard.
- Let NGOs mark a dog as "helped" or "vaccinated".
- Work offline and send reports when the phone is back online.
- Telugu and Hindi versions of the report page.

## License

MIT, see [LICENSE](LICENSE).
