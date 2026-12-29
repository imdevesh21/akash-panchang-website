# श्री मोहन कृति आर्ष पत्रकम् (Vedic Panchang Website)

Next.js App Router web app implementing the **ritubaddh (tropical)** Vedic Panchang following the printed **2027–28 Shri Mohan Kriti Arsh Patrakam** (`सृष्टि संवत् 1972949129 · शक संवत् 1949 · विक्रम संवत् 2084 "दुर्मति"`).

## Quick Start

```bash
pnpm install
pnpm run dev        # Start local dev server
pnpm run build      # Production build
pnpm test           # Run automated panchang engine tests
pnpm run validate:data  # Validate data/*.json files
```

## Slides / Structure
1. **कालदर्शक (`VedicCalendar.jsx`)** — Full solar-month calendar with `kdc5|` `localStorage` cache, kshaya tithi indicator, PNG share card (`ShareCardModal.jsx`), and day pop-up modal containing:
   - `PanchangLimbs.jsx` (`वार`, `तिथि`, `नक्षत्र`)
   - `SolarMonthCard.jsx` & `LunarMonthCard.jsx` (Amanta chandra masa)
   - `AyanaCard.jsx` & `Ayana3DCard.jsx` (3D tilted-Earth orbit)
   - `NakshatraAndFestivals.jsx`
   - `LearnPanchangCard.jsx` (`समझें`: Moon-Sun dial, tithi/nakshatra/sun strips, term tabs)
2. **आकाश (`SkyCanvas.jsx` + `TimeControls.jsx`)** — Interactive planetarium sky map with time scrubber, compass sensor mode, and two-planet angular distance tool.
3. **ग्रह (`PlanetsTable.jsx` + `DailyMantra.jsx`)** — Planet altitudes & ritubaddh signs + daily Veda mantra (with TTS and WhatsApp sandesh sharing).
4. **राशि चक्र (`ZodiacWheelPanel.jsx` + `YogataraTable.jsx`)** — Circular zodiac wheel with 28 unequal nakshatras + yogatara reference table.

## Data Files Guide (for Non-Developers)
All editable content lives in `data/`:
- `data/cities.json` — Array of `[name, lat, lon, state]`.
- `data/mantras.json` — Array of `{ v: "rv"|"yv"|"av", ref: [...], name, text, bhav, bhavarth }`.
- `data/skydata.json` — Hipparcos star catalog & constellation lines.

After editing any JSON file, run:
```bash
pnpm run validate:data
```

## Astronomical Design Note
- **Convention:** All displayed solar months, gates (`गते`), rashis, and nakshatras use **ritubaddh (tropical)** ecliptic longitude (`0°` = vernal equinox, `90°` = Dakshinayana / Kark Sankranti, `180°` = autumnal equinox, `270°` = Uttarayana / Makar Sankranti).
- **Tithi:** Each `12°` step of `(Moon − Sun)` longitude (`15` Shukla + `15` Krishna).
- **Nakshatras:** `28` unequal yogatara-bounded segments (including Abhijit) per the 1952 Calendar Reform Committee table.
- **Solar Month / Gate:** Starts on the IST civil day of the Sun's `30°` crossing, respecting a minimum length of `max(30, round(stayDays))`.
- **Chandra Masa:** Amanta naming from the solar month at the opening new moon.
- **Delta-T:** Set to `0` (`TT = UT`) to match printed Indian ephemeris conventions.
