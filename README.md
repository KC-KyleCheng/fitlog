# FitLog — Personal Workout Tracker

FitLog is a free, mobile-friendly workout logging web app designed for GitHub Pages. It is an English-only, client-side application: no account, paid API, or application server is required.

## Features

- **Workout logging by date** — create, view, edit, and delete workout sessions.
- **Exercise library** — browse and search the built-in exercise collection. No exercise image assets are preloaded.
- **Custom exercises** — add and edit exercises for your own workout routine.
- **User-uploaded exercise images** — upload an image for any exercise, replace it, or remove it. Every exercise starts without an image; there are no built-in image assets.
- **Automatic image fitting** — uploaded images are resized while preserving their aspect ratio and displayed using `object-fit: contain`, so the full image fits inside the exercise image area without being cropped. Exercises without an uploaded image show a neutral placeholder.
- **Exercise notes** — add notes to an exercise. Notes are also displayed beside that exercise in workout history when present.
- **Workout presets** — save groups of exercises and add them to a workout in one tap.
- **Sets, reps, and weights** — each exercise starts with three sets, pre-filled from the most recent earlier session.
- **Collapsible history** — each date shows a summary and expands to full details.
- **Flexible weight units** — the default unit is `lb`; change it to `kg` for each exercise and override it on an individual workout entry. Historical entries retain the unit recorded at the time.
- **Workout history** — review past sessions and edit or delete workout records.
- **Data export and restore** — export a JSON backup, export CSV for spreadsheets, and restore data from a JSON backup.
- **Local browser storage** — workout data is stored in the browser using IndexedDB.

## Data and Backups

- FitLog stores data locally in the browser on the current device. It does **not** automatically sync data between devices or browsers.
- Clearing browser data, using private/incognito browsing, removing a browser profile, or losing the device may cause locally stored data to be lost.
- Export a JSON backup regularly and keep a copy somewhere safe.
- CSV exports are useful for viewing workout data in spreadsheet software. Use the JSON backup to restore FitLog data.
- User-uploaded exercise images are stored locally with the app's data and are included in JSON backups when using the app's backup/export feature.
- If you use FitLog on more than one device, each device has its own local data unless you manually transfer a backup.

## Deploy with GitHub Pages

1. Sign in to GitHub and create a repository, for example `fitlog`.
2. Upload the app files (such as `index.html`, `styles.css`, `app.js`, and any other required assets) to the repository's root directory.
3. Open the repository's **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**.
5. Select the `main` branch and the `/ (root)` folder, then click **Save**.
6. After deployment completes, GitHub Pages will provide the site URL. It usually looks like `https://YOUR-USERNAME.github.io/fitlog/`.
7. Open the URL on your phone. On iPhone, use Safari's Share menu and choose **Add to Home Screen**. On Android, use Chrome's menu and choose **Add to Home screen** or **Install**, depending on the device.

## Updating the App

When you upload or edit files in the GitHub repository, GitHub Pages will redeploy the site.

If an update is provided as a `.patch` file, apply it from the local Git repository's root directory:

```bash
git apply path/to/update.patch
```

Review the changes, commit them, and push to GitHub:

```bash
git status
git add .
git commit -m "Describe the update"
git push
```

App updates generally should not delete existing IndexedDB data. However, changes to the data structure or storage logic can affect compatibility. Export a JSON backup before applying updates, and verify that the backup can be restored.

## Local Testing

Opening `index.html` directly may work for a basic preview, but browser behavior for IndexedDB and other local-file features can vary. For more reliable testing, use GitHub Pages or run the files through a local HTTP static server.

## Privacy

FitLog runs in the browser and does not require a user account or hosted application server. Workout records and uploaded exercise images are stored locally in the browser. Anyone with access to the same browser profile and device may be able to access that local data, so use device-level security and keep backups in a safe location.
