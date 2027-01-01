# SavvyMe for iPhone and Android

The same quiz and app as the website, put inside iPhone and Android apps with Capacitor 8 (MIT). `build.mjs` copies the
web files into `www/`; nothing here is deployed to the website.

## What is different in the phone apps
`src/native.js` sets `window.SavvyNative`; the web code checks it through `shared/native.js`.
- The first week of every course opens without internet (`offline.json` lists the files). With internet, lessons come
  from the lesson sites, with their recorded voice.
- Daily reminder on the Me tab: off until the learner turns it on, planned on the phone, no push server.
- Every lesson is open and nothing is for sale: no plans, prices, checkout, "at launch" promises or ads. Selling
  inside the apps needs Apple and Google billing first, and makes Google show the developer's full address.
- Sign-in by email code or password. Google sign-in is left out: Google refuses it inside an app's web view, and
  Apple may then ask for an equivalent private sign-in too.
- "Delete my account" (also on the website): Apple and Google both require it. It removes the SavvyMe record; the shared
  Onyx account is separate.

## Build
Needs Node 22, Xcode 26 or newer on a Mac for iPhone, Android Studio 2025.2.1 or newer for Android.

    cd mobile && npm install
    npm run build      # www/, then copied into ios/ and android/
    npm run ios        # opens Xcode
    npm run android    # opens Android Studio

`npm run snapshot` rewrites `offline.json` after the courses or the lesson sites change (needs Playwright).
Icons: change the pictures in `assets/`, then `npx capacitor-assets generate --ios --android`.

The app id is `com.amaete.savvyme`. It can't be changed once the app is in a store. Never commit signing keys.
