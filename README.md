<p align="center"><img src="android-res/ic_launcher-xxxhdpi.png" width="88" alt="FitnessHub app icon"></p>

<h1 align="center">FitnessHub</h1>

<p align="center">A personal trainer for gaining weight in a healthy way: food, short dumbbell sessions and a weight trend.</p>

<p align="center">
  <img src="screenshots/today.png" width="170" alt="Today: calories eaten and tonight's session">
  <img src="screenshots/train.png" width="170" alt="Train: sets and reps against last time">
  <img src="screenshots/food.png" width="170" alt="Food: ask AI for calories or tap meals">
  <img src="screenshots/progress.png" width="170" alt="Progress: weight trend toward a target">
</p>

<p align="center"><sub>Everything in these screenshots is made up.</sub></p>

## What it does

- Today shows calories eaten against a target, one-tap foods, the morning weigh-in and tonight's session.
- Train has short home dumbbell sessions. You say how tired you are and it picks 5, 10 or 20 minutes, then shows the reps to beat from last time. Each exercise has a small moving figure that shows the form.
- Food lets you tap what you ate. You can also type it or take a photo and get a calorie estimate, using your own free Gemini key.
- Progress draws a 7-day average of your weight, because daily numbers jump around. It also keeps food history and cardio.

You can try it in a browser at https://therealadamm.github.io/FitnessHub/. It starts empty, and whatever you enter stays in your browser.

## Where the data lives

Everything is saved on your own device. The Android app and the website store data separately, and you can move it with the gear icon, then Backup. Food text and photos go to Google only when you use Ask AI. Never commit a backup file or a Gemini key to this repo.

## Make your own copy

You need a free GitHub account. Don't install the APK from my Releases page if you plan to build your own: the two are signed with different keys, so yours won't install over mine.

### 1. Fork it

Tap **Fork** at the top of this page. Then open the **Actions** tab in your fork and turn workflows on.

On an iPhone, skip the APK steps. Go to **Settings > Pages**, deploy from the `main` branch and the `/ (root)` folder, then open `https://<your-username>.github.io/FitnessHub/` in Safari and add it to your home screen. Your data stays in that browser, so save a backup now and then.

### 2. Make a signing key (Android)

Android only updates an app when the new version is signed with the same key, so you make one key and keep it. On a computer with Java, or in a GitHub Codespace, run:

```bash
keytool -genkeypair -keystore release.jks -alias app -keyalg RSA -keysize 2048 -validity 10000 -storetype PKCS12
base64 < release.jks
```

It asks you to pick a password. Don't use spaces in it. The second command prints a long block of text.

### 3. Add two secrets

In your fork, go to **Settings > Secrets and variables > Actions > New repository secret** and add:

| Name | Value |
|---|---|
| `ANDROID_KEYSTORE_B64` | The long block of text |
| `ANDROID_KEYSTORE_PASSWORD` | The password you picked |

Keep `release.jks` and the password somewhere safe and out of the repo. If you lose them, you can't update the app without uninstalling it, and that deletes its data.

### 4. Build and install

Go to **Actions > Android APK > Run workflow**. When it finishes, `FitnessHub.apk` is under **Releases** in your fork. Open that page on your phone and install it. After this, every push to `main` builds a new version.

### 5. Make it yours

**The targets in the code were set for me, so change them before you use the app.** It is built for someone who wants to gain weight. If you're not sure what your numbers should be, ask a doctor or dietitian.

The whole app is `index.html`. Search for these:

| To change | Look for |
|---|---|
| Target weight | `target:49.5` in `fresh()` |
| Daily calories | `2400` in `target()`, then the other places that say `2400` or `2,400` |
| Meals and quick-add foods | `MENU` and `ADD` |
| Exercises and starting weights | `EX` and `fresh()` |
| What the AI knows about you | The prompt in `ask()` |

Lifting days and cardio days can be changed inside the app.


## Good to know before editing

- History is saved under the key `naik-v1`. Renaming it makes the app start empty.
- Each date has its own food record and starts at 0 kcal.
- The same `index.html` is both the website and the Android app.
