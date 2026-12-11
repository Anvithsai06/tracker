# AESTHETIC — Version Alpha

**AESTHETIC** is a browser-based workout planning and fitness tracking application designed to help users organize training sessions, track exercise performance, and monitor fitness progress.

## Features

- **Dashboard:** View today's workout, weekly schedule, workout streaks and recent activity.
- **Exercise Library:** Browse 22 exercises across 11 muscle groups.
- **Exercise Demonstrations:** View stylized movement illustrations and exercise instructions.
- **Workout Planner:** Create, edit, copy and organize workout routines.
- **Workout Tracking:** Record sets, repetitions, weights and rest periods.
- **Rest Timer:** Track rest intervals between sets.
- **Progress Analytics:** Review workout history, training volume and exercise performance.
- **Body Statistics:** Record body measurements and track changes.
- **Achievements:** Track workout milestones and consistency.
- **Coach:** Get exercise suggestions based on training preferences.
- **Data Backup:** Export workout data as a JSON file.

## Technology Stack

- HTML5
- CSS3
- Vanilla JavaScript
- Browser Local Storage
- Python 3 (optional, for building and serving the application)

## Requirements

- A modern web browser (Chrome, Firefox, Safari or Edge).
- Python 3, if you want to run a local development server or rebuild the application.

No database installation or backend server is required.

## How to Run

### Option 1: Run directly

1. Download or clone the repository.
2. Open the project folder.
3. Open `index.html` in your browser.

### Option 2: Run using a local server (recommended)

Open Terminal inside the project directory and run:

```bash
python3 -m http.server 8000
```

Open the following address in your browser:

```text
http://localhost:8000
```

Press `Ctrl + C` in Terminal to stop the server.

## Building the Application

The project includes `build.py`, which combines the application source files into `index.html`.

Run:

```bash
python3 build.py
```

The build script combines:

- `theme.css`
- `library.js`
- `motion.js`
- `app.js`
- `session.js`
- `reports.js`

It generates the browser-ready `index.html`.

After building, run the local server using the instructions above.

## Data Storage

Version Alpha uses browser Local Storage to save workout information.

- Data is stored locally in the browser.
- Data is associated with the browser and its origin.
- Clearing browser storage may remove saved workout data.
- Use the Export Backup option in Settings to download a JSON backup.

## Project Structure

```text
tracker/
├── index.html
├── app.js
├── library.js
├── motion.js
├── session.js
├── reports.js
├── theme.css
├── build.py
├── check.html
├── qa.py
└── test.cjs
```

## Version Information

**Release:** Version Alpha
**Git tag:** `version-alpha`
**Repository:** https://github.com/Anvithsai06/tracker

Version Alpha represents the original standalone AESTHETIC application. Later versions may introduce architectural changes, additional platforms, improved persistence and expanded functionality.

---

*Built as part of the AESTHETIC fitness tracking project.*
