# NOVA 2.0

A phone OS that runs in a browser tab. It draws the screens, handles the gestures, keeps its state in the browser, and runs a few real device features: the camera, sound, and links out to real websites.

Open `index.html` (or the live page) on a phone. Below 520px wide the OS fills the screen with no device frame; on a desktop window it shows a phone frame.

## What is real

- **Camera** - `getUserMedia` with the browser's own permission prompt, front/back switch, and the photo lands in Photos. Refusal, a missing camera and a busy camera each get their own message. Needs HTTPS (GitHub Pages is).
- **Google and other sites** - a real top-level page in a new tab, where the browser handles sign-in. Google blocks being embedded in another page, so NOVA shows an "opening" state and hands off to the browser. Same for every site link: Safari favourites, Nova Store web apps, the project link.
- **Sound** - the ringtone picker and the keyboard click are generated with WebAudio, so nothing downloads.
- **Storage** - the Storage pane reads the real bytes in browser storage.
- **Brightness, dark mode, wallpaper, True Tone, text you save** - all applied for real.
- **Notes, reminders, timer, converter, paint, dice, calculator, music player, clock, calendar** - working apps with state kept on the device.

## What is simulated

Battery level, the signal and Wi-Fi icons, the calendar events and the message threads are demo content. Music has no audio track. Weather, Maps, Mail, Files, Stocks, Books, Health and Wallet are opening screens only.

The real Wi-Fi name can't be read by a web page - the browser blocks it. NOVA shows a connection state and the name you type in Settings > Wi-Fi, and says so on that screen.

## Gestures

| Action | How |
| --- | --- |
| Unlock | Swipe up on the lock screen |
| Change home page | Swipe left / right |
| Search | Swipe down on the home screen |
| Notifications | Swipe down from the top-left of the screen, or tap the clock |
| Control Center | Swipe down from the top-right, or tap the status bar icons |
| Close an app | Swipe up from the bottom bar, or tap it once |
| App switcher | Double-tap or hold the bottom bar |
| Leave the camera | The X at the top left |

## Deep links (handy for screenshots)

`?screen=lock|home|cc|notif|search|folder|switcher`, `?app=settings`, `?page=1`,
`?install=w-youtube,dice`, `?theme=dark`, `?wp=3`, `?clock=9:41`, `?anim=0`, `?boot=0`.

## Files

```
index.html        shell markup: status bar, home, lock, Control Center, overlays
css/style.css     v1 chrome: wallpaper, icons, app shell, animations
css/nova.css      v2 additions: paging, folders, search, notifications, store, camera
js/apps.js        app registry, icons, v1 app implementations
js/apps2.js       Google, Nova Store, Camera, Timer, Converter, Paint, Dice
js/apps3.js       Settings, Photos, Safari, sound helpers
js/app.js         OS shell: home pages, folders, search, notifications, gestures
assets/*.woff2    Inter, bundled locally
screenshots/      captures at 1170 x 2532
```
