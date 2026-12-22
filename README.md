# FitnessHub

Personal health trainer for healthy weight gain: calories eaten today against a target, short home dumbbell sessions that track reps against last time, cardio logging, a 7-day weight average and progress photos.

This is the web prototype (`index.html`, a single self-contained page). Once the design settles it becomes an Android APK, like FinanceHub.

## Open it

Live at https://therealadamm.github.io/FitnessHub/. Food estimates run on Claude inside the Claude artifact. Everywhere else they use your own Gemini API key, pasted in the app and kept in local storage under `fitnesshub-gemini-key`. Never put the key in this repo.

## Data

- Everything is saved in local storage under the key `naik-v1`. Do not rename it: it holds real history.
- Each date has its own food record and starts at 0 kcal. Past days stay in Progress > Food history.
- An Android WebView has separate storage from Chrome, so the APK cannot see the website's data. Move it with Plan (gear icon) > Backup > Save backup file, then Restore from file in the app.
- The APK must therefore support the WebView file chooser, and DOM storage must be enabled. Pasting a copied backup also works. Sign every APK build with the same key so updates keep the data.
- Never commit a backup file here.
