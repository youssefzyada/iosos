# NOVA 3.0

A phone OS that runs in a browser tab. It draws the screens, handles the gestures, keeps its state in the browser, and pulls real data from the device and the network where a web page is allowed to.

Open `index.html` (or the live page) on a phone. Below 520px wide the OS fills the screen with no device frame; on a desktop window it shows a phone frame. Built for 390x844, 375x667 and 360x800.

## What is real

- **Battery** - `navigator.getBattery()` drives the status-bar fill, the charging bolt and the lock-screen widget. When the browser hides the API the UI says so instead of faking a number.
- **Network** - `navigator.onLine` plus `navigator.connection.effectiveType` drive the Wi-Fi icon, the Cellular row in Settings and the offline state.
- **Weather** - Cairo, live from `api.open-meteo.com` (no key): current conditions, 12-hour strip, 7-day forecast, sunrise and sunset, wind, humidity, plus air quality from `air-quality-api.open-meteo.com`. The last response is cached so the app still shows something offline.
- **Maps** - real OpenStreetMap raster tiles (`tile.openstreetmap.org`), a live pin, zoom, six Cairo places with real distances, and "my location" through the Geolocation API.
- **Crypto prices** - live from CoinGecko in Stocks, marked LIVE.
- **Camera** - `getUserMedia` with the browser's own permission prompt, front/back switch, and the photo lands in Photos. Refusal, a missing camera and a busy camera each get their own message. Needs HTTPS.
- **Storage** - the Files app lists the real `localStorage` keys with their real byte sizes and shows their contents.
- **Sound** - ringtones, the keyboard click and the music player are generated with WebAudio, so nothing downloads.
- **Clock, calendar, reminders, notes, calculator, timer, converter, paint, dice** - working apps with state kept on the device.
- **Sites** - every web app (Google, YouTube, WhatsApp, GitHub, X, Gmail, TikTok, Google Maps) opens as a real top-level page in a new tab, where the browser handles sign-in.

## What is simulated

Signal bars, the email inbox, the Messages threads, stock prices for the equities (only crypto is live), Health numbers, Wallet cards and transactions, and the calendar events are demo content, and the apps say so in their footers. Music has no audio file: the player synthesises a loop.

The real Wi-Fi name can't be read by a web page. NOVA shows the real connection state and the name you type in Settings, and says so on that screen. Apple Pay, push notifications, HealthKit and NFC are not reachable from a web page either.

## Gestures

| Action | How |
| --- | --- |
| Unlock | Swipe up on the lock screen |
| Change home page | Drag left / right (rubber band, spring snap) |
| Search | Swipe down on the home screen |
| Notifications | Swipe down from the top-left, or tap the clock |
| Control Center | Swipe down from the top-right, or tap the status bar icons |
| Close an app | Swipe up from the bottom bar, or tap it once |
| App switcher | Double-tap or hold the bottom bar |

## Deep links (handy for screenshots)

`?screen=lock|home|cc|notif|search|folder|switcher`, `?app=weather`, `?page=1`,
`?install=w-youtube,dice`, `?theme=dark`, `?wp=3`, `?clock=9:41`, `?anim=0`, `?boot=0`.

## Files

```
index.html        shell markup: status bar, island, home, lock, Control Center, overlays
css/base.css      tokens, device, wallpaper, status bar, island, home, dock, lock screen
css/glass.css     Control Center, Notification Center, search, switcher, folder, sheets
css/apps.css      app chrome + lists + core apps
css/apps2.css     media, weather, maps, mail, files, stocks, books, health, wallet, camera, utilities
js/icons.js       app registry + first-party icon art
js/live.js        battery, network, weather, sun times, geolocation, crypto, storage
js/apps-a.js      shared app helpers + Settings
js/apps-b.js      Calculator, Notes, Reminders, Clock, Calendar
js/apps-c.js      Photos, Music, Weather, Maps
js/apps-d.js      Mail, Files, Stocks, Books, Health, Wallet
js/apps-e.js      Phone, Messages, Safari, Nova Store, Camera, Timer, Converter, Paint, Dice
js/os.js          OS shell: home paging, app open/close, lock, Control Center, notifications
assets/*.woff2    Inter, bundled locally
```
