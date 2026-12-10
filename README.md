# Bee Sharp 🐝🎸

A 12-week fingerpicking course for guitar beginners. Each week teaches one picking pattern with a lesson, an animated pattern player (with plucked-string sound and a metronome), chord diagrams, recommended songs, a practice timer and a practice log. The next week unlocks when the player is ready.

- Works offline and can be installed as an app on phones and computers (PWA).
- Optional sign-in (email and password, or Google) syncs progress across devices with Firebase.
- Without Firebase set up, everything still works and progress is saved on the device.

## Files

| File | What it does |
|---|---|
| `index.html` | The whole app (layout, lessons, player, log) |
| `js/firebase-config.js` | Your Firebase project settings (you fill this in) |
| `js/cloud.js` | Sign-in and Firestore sync |
| `manifest.webmanifest` | App name, colours and icons for installing |
| `sw.js` | Service worker: offline support and install |
| `icons/` | App icons (SVG source plus PNG sizes) |
| `firestore.rules` | Security rules: each person can only read and write their own progress |
| `firebase.json`, `.firebaserc` | Only needed if you deploy with the Firebase CLI |
| `.nojekyll` | Tells GitHub Pages to serve files as they are |

## 1. Put it on GitHub Pages

1. Upload all files (keep the folder structure) to the `bee-sharp` repository, on the `main` branch.
2. In the repo go to **Settings > Pages**. Under **Build and deployment** choose **Deploy from a branch**, branch `main`, folder `/ (root)`, then **Save**.
3. After a minute the app is live at `https://<your-username>.github.io/bee-sharp/`.

## 2. Set up Firebase (for sign-in and sync)

1. Go to the [Firebase console](https://console.firebase.google.com), create a project (Google Analytics is not needed).
2. **Project settings > Your apps > Add app > Web**. Give it a name, skip Hosting, and copy the `firebaseConfig` values into `js/firebase-config.js`.
3. **Build > Authentication > Get started > Sign-in method**, enable:
   - **Email/Password** (leave "Email link" off)
   - **Google** (choose a support email)
4. **Authentication > Settings > Authorized domains**: add `<your-username>.github.io`.
5. **Build > Firestore Database > Create database**, choose a location close to your users (for Zambia, `europe-west` or `africa-south1` if offered), start in **production mode**.
6. In Firestore open the **Rules** tab, replace everything with the contents of `firestore.rules`, and **Publish**.
7. Commit the updated `js/firebase-config.js`. A "Sign in to sync" button now appears under the stats.

The values in `firebase-config.js` are not secret; they identify the project. The data is protected by the Firestore rules and by sign-in.

## 3. Install it as an app

- **Android (Chrome):** open the site and tap **Install app** (or menu ⋮ > Install app).
- **iPhone/iPad (Safari):** tap **Share > Add to Home Screen**.
- **Windows/Mac (Chrome or Edge):** click the install icon in the address bar, or the **Install app** button.

## Publishing updates

After changing files, open `sw.js` and bump the cache name (for example `beesharp-v1` to `beesharp-v2`). Installed apps then fetch the new version the next time they open.

## Optional: Firebase Hosting instead of GitHub Pages

Google sign-in works most smoothly on iPhone when the app is hosted on the same domain as Firebase Auth. If you see sign-in issues in the installed iPhone app, you can host on Firebase instead:

```bash
npm install -g firebase-tools
firebase login
# put your project ID in .firebaserc
firebase deploy
```

That publishes the site to `https://<project-id>.web.app` and deploys the Firestore rules at the same time. Email and password sign-in works on both hosts.

## How sync works

- Progress is always saved on the device first.
- When signed in, it is also saved to Firestore at `users/{uid}`.
- On sign-in, whichever copy (device or cloud) was updated most recently wins. A fresh device with no progress always takes the cloud copy.

Song links open YouTube lesson searches; the app does not include any song lyrics or tabs.
