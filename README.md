# BLOOM 2027 — Personal Life Planner

> **A softer year, a stronger me.**

A dreamy pastel glassmorphic 2027 digital life planner built with React, TypeScript, Vite, Tailwind CSS, Framer Motion, Recharts, Lucide Icons, Capacitor (Android APK), and Supabase-ready persistence.

## Highlights

- **Time-of-Day Animated Mountain Hero**: Automatically shifts across Morning (peach/pink sunrise), Afternoon (soft baby blue + gentle snow), Evening (lavender & warm orange sunset), and Night (deep lavender sky with stars, crescent moon & fireflies) — complete with floating clouds, swaying pine trees, a cozy cabin with warm glowing windows & rising chimney smoke, and a tiny hiker climbing the mountain path.
- **12 Integrated Sections**:
  1. **Today** — Dynamic greeting, mountain hero, completion ring, To-Do CRUD (confetti on full completion), habits with current/longest streak & weekly %, 5 moods, autosaving journal, 8-glass water tracker, Pomodoro focus timer (logs XP), and animated XP readout.
  2. **Calendar & Timetable** — Complete 2027 monthly & weekly views + editable Mon–Sat 9 AM–5 PM college timetable (Sunday holiday).
  3. **Health** — Water, sleep, exercise, steps, mood history, Recharts weekly trends, wellness journal, and monthly summary.
  4. **Goals** — Animated overall completion ring, 5 core 2027 goals (pre-seeded at 0%), milestones, +/− controls, and CRUD.
  5. **Finances (INR ₹)** — Income, expenses, savings, remaining balance, budget, animated savings jar, cashflow charts, and ₹30,000–₹40,000 strictly as income *target*.
  6. **Content Planner** — LinkedIn, Instagram, Portfolio, Project & Personal Branding CMS with Pipeline and Calendar views.
  7. **Vision Board** — Interactive free-form canvas with image upload, quotes, drag & resize, and categories.
  8. **Year in Dots** — All 365 days of 2027 as interactive mood circles + distribution chart.
  9. **Progress (Analytics)** — Real-data Recharts dashboards for daily tasks, weekly productivity, monthly habit consistency, goals, INR cashflow, wellness trends, and yearly mood distribution with date filters.
  10. **Rewards (Achievements)** — Deduplicated XP ledger (prevents duplicate XP awards), progressive level curve, glowing locked/unlocked badges (`First Bloom`, `3-Day Spark`, `Week of Bloom`, `Fortnight Glow`, `Moonlight Rhythm`, `Century Maker`, `Quiet Chronicler`, `Peak Stepper`), and per-habit streak analytics table.
  11. **Monthly Reset** — 12 monthly reflection pages with auto-computed summaries & printable report.
  12. **Settings** — Profile & avatar, 4 pastel themes, gentle notifications, Save & Verify status, JSON backup export/import, confirmed reset, and honest Supabase cloud sync panel.

## Run Locally on Your Laptop (macOS / Web)

```bash
npm install
npm run dev
```

Or double-click `Launch-Bloom-2027.command` on macOS to start the local app at `http://localhost:4173`. You can also click **"Install Bloom 2027"** in Chrome/Edge (or Safari *File → Add to Dock*) to use it as a standalone desktop app.

## Android APK

Download `BLOOM-2027.apk` from the **GitHub Releases** page (installs on Android phones/tablets or in an Android emulator like BlueStacks / AVD on a laptop).

To rebuild the APK from source:

```bash
npm run build
npx cap sync android
cd android && ./gradlew assembleDebug
```

## Optional Supabase Cloud Sync

Without environment variables, Bloom 2027 saves reliably to browser `localStorage` and clearly displays **Local Persistence Only**. To enable cross-device sync, copy `.env.example` to `.env`, add your Supabase URL and anon key, and run [`supabase/schema.sql`](./supabase/schema.sql) in Supabase.
