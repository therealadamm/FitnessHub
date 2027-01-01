<p align="center"><img src="android-res/ic_launcher-xxxhdpi.png" width="88" alt="FitnessHub app icon"></p>

<h1 align="center">FitnessHub</h1>

<p align="center">A personal trainer for gaining weight in a healthy way: food, short dumbbell sessions and a weight trend, each in its own live 3D room.</p>

<p align="center">
  <img src="screenshots/today.png" width="170" alt="Today: a gym on a workout day, with calories eaten below">
  <img src="screenshots/train.png" width="170" alt="Train: a figure doing the current exercise">
  <img src="screenshots/food.png" width="170" alt="Food: a dinner table holding the food tapped so far">
  <img src="screenshots/progress.png" width="170" alt="Progress: a figure climbing stairs to the target weight">
  <img src="screenshots/sick.png" width="170" alt="Sick day: a figure asleep in bed while it rains">
</p>

<p align="center"><sub>Everything in these screenshots is made up.</sub></p>

## What it does

- Today shows calories eaten against a target, one-tap foods, the morning weigh-in and tonight's session.
- The plan is two lifting days a week, Wednesday and Saturday. Miss one and it moves to the next day. It only shows as missed once both days have passed.
- A day ends at 4am, so food, weight or a workout logged after midnight still counts for the evening before.
- Today shows one activity at a time. On weekends it asks if you're lifting, playing badminton, swimming or resting.
- Train has home dumbbell sessions of 5, 10, 20 or 40 minutes, and shows the reps to beat from last time. Once you reach the heaviest dumbbell your plates allow, it adds reps instead of weight. Each exercise has a small moving figure that shows the form.
- Food lets you tap what you ate. You can also type it or take a photo and get a calorie estimate, using your own free Gemini key.
- The calorie target starts at 2,200. Hit it on 5 of the last 7 days and the app offers 100 more. From 2,400 up, it only offers more if your weight has stopped climbing.
- Progress draws a 7-day average of your weight, because daily numbers jump around. It also keeps food history and cardio.
- Sick day pauses the plan. Tap "I'm sick" and the workout and calorie target stop, nothing counts as missed, and the day stays out of your averages and weight pace. The first session back is the short one.
- An evening reminder, at 8:30 pm unless you change it, asks about whatever is still open: the workout, your weight or food. Android may deliver it a few minutes late. It stays quiet when everything is done. Android app only.

## Getting around

Swipe left or right on the cards to open the tab next to the one you're on, or tap the tab. Dragging on the 3D room still looks around the room.

## The design

Green glass over a live 3D room that follows your real numbers. Drag to look around, and tap to make something happen.

- Gym: a figure does the exercise you are on, and a light on the wall turns on for each set you tick.
- Pool or badminton court: shown on Today when you log a swim or badminton.
- Dinner table: every food you tap lands on it, and the ring around the edge closes at your target.
- Stairs: the figure climbs from your first weight to your target.
- Bedroom: rest days, and sick days with rain on the window.

Everything is modelled in code, with no image files. If a phone can't draw 3D, the app still works without the rooms. The same look without the rooms is kept in the `design-green-glass` branch.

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

The app is `index.html`, and the 3D rooms are in `world.js`. Swiping between tabs is in `swipe.js`. In `index.html`, search for these:

| To change | Look for |
|---|---|
| Target weight | `target:49.5` in `fresh()` |
| Starting calories | `kcal:2200` in `fresh()` |
| When calories go up | `raise()` |
| Meals and quick-add foods | `MENU` and `ADD` |
| Exercises and starting weights | `EX` and `fresh()` |
| Reminder wording | `reminder()` |
| What the AI knows about you | The prompt in `ask()` |

Lifting days, cardio days and your heaviest dumbbell can be changed inside the app.

## Good to know before editing

- History is saved under the key `naik-v1`. Renaming it makes the app start empty.
- `python3 tests/plan.py` checks the weekly plan, old data, calorie steps and rep targets. It needs Playwright and Chrome.
- Each date has its own food record and starts at 0 kcal.
- The same files are both the website and the Android app. If you add a new file, also add it to the `cp` line in `.github/workflows/android.yml`.
- `vendor/` holds three.js (MIT) and `fonts/` holds Figtree (SIL Open Font License).
