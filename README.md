# FitnessHub

Personal health trainer for healthy weight gain: calories eaten today against a target, short home dumbbell sessions that track reps against last time, cardio logging, a 7-day weight average and progress photos.

The whole app is `index.html`. The same file is the website and the Android app.

## Open it

Live at https://therealadamm.github.io/FitnessHub/. Food estimates run on Claude inside the Claude artifact. Everywhere else they use your own Gemini API key, pasted in the app and kept in local storage under `fitnesshub-gemini-key`. Never put the key in this repo.

## Data

- Everything is saved in local storage under the key `naik-v1`. Do not rename it: it holds real history.
- Each date has its own food record and starts at 0 kcal. Past days stay in Progress > Food history.
- The Android app and the website store data separately. Move it with gear icon > Backup.
- Never commit a backup file here.

## Android APK

Every push to `main` builds and signs an APK with Capacitor and puts it under Releases. Latest: https://github.com/therealadamm/FitnessHub/releases/latest/download/FitnessHub.apk

It needs two repository secrets: `ANDROID_KEYSTORE_B64` and `ANDROID_KEYSTORE_PASSWORD`. Keep a private copy of both. An APK signed with a different key cannot update the installed app, and uninstalling deletes its data.
