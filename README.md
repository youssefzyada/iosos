# Instinct OS 1.0 (browser prototype)

A phone operating system UI that runs in a browser tab. It is a **front-end simulation**, not a real operating system: it draws the screens, handles the gestures and keeps a little state in the browser, but it has no access to the device, no network and no audio.

## Open it

Double-click `index.html`. No server, no install, no internet. It works in Chrome, Safari, Firefox and Edge, and looks best in a phone-sized window (it fills the screen below 520px wide and shows a device frame above that).

## Gestures and controls

| Action | How |
| --- | --- |
| Unlock | Swipe up on the lock screen (or click it) |
| Open an app | Tap its icon or a home widget |
| Close an app | Tap the bar at the bottom of the screen, swipe up from the bottom, or press Esc |
| Control Center | Click the status bar icons (top right), or drag down from the top edge |
| App switcher | Double-tap or press-and-hold the bottom bar |
| Re-lock | Reload the page |

## What actually works

- **Lock screen**: live clock, date, Arabic greeting, battery and next-up widgets, notifications, flashlight and camera buttons.
- **Home screen**: 16 app icons, 4 dock icons, two live widgets (latest note, now playing), animated open and close from the icon you tapped.
- **Control Center**: airplane / Wi-Fi / cellular / Bluetooth toggles, brightness (really dims the screen), volume, music transport, flashlight, timer, calculator and camera shortcuts.
- **Settings**: connectivity toggles, dark mode (repaints the whole OS), wallpaper picker (4 gradients), brightness and volume sliders, About, reset.
- **Calculator**: four-function calculator with chained operations, sign flip, percent and error handling.
- **Notes**: list, editor, autosave to `localStorage`, delete by emptying, relative timestamps.
- **Photos**: 12 generated images, full-screen viewer, swipe or Next to move through them.
- **Music**: now playing screen, play/pause, previous/next, seek, queue, and the same player mirrored in Control Center and the home widget.
- **Clock**: live clock plus Cairo, London, New York and Tokyo with real timezone offsets.
- **Calendar**: real month grid with today highlighted, month navigation.
- **Reminders**: add, check off and persist items.
- **Phone, Safari, Messages**: working keypad, start page and thread list with a conversation view.
- **Weather, Maps, Camera, Mail, Files, Stocks, Books, Health, Wallet**: opening screen only, they say so.

## What is simulated

Battery level, Wi-Fi and cellular status, the notifications, calendar events and message threads are mock content for the demo. Music has no audio. Nothing here touches real system APIs.

## Demo links

Add these to the URL to jump straight to a screen (handy for screenshots):

- `index.html?screen=lock` lock screen
- `index.html?unlocked=1` home screen
- `index.html?app=calculator` (or `notes`, `music`, `photos`, `settings`, `clock`, `calendar`, `reminders`, `phone`, `safari`, `messages`)
- `index.html?screen=cc` Control Center, `?screen=switcher` app switcher
- `?theme=dark`, `?wp=2`, `?clock=9:41` (pin the clock for demos), `?anim=0` (no transitions)

## Files

```
index.html          markup for the shell, lock screen and Control Center
css/style.css       all styling: wallpaper, icons, app chrome, animations
js/apps.js          app registry, icons and the app implementations
js/app.js           OS shell: home, lock, app windows, Control Center, gestures
assets/*.woff2      Inter, bundled locally so nothing loads from the network
screenshots/        full-size captures (1170 x 2532)
```
