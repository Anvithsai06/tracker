# AESTHETIC — Version Beta

**AESTHETIC** is a fitness and workout tracking platform designed to help users plan workouts, record exercise performance, monitor progress and manage their training experience.

Version Beta introduces a modern multi-platform architecture with separate web and mobile applications supported by shared TypeScript packages.

## Highlights

- Separate web and mobile applications.
- Shared exercise library and workout engine.
- Structured workout and exercise data.
- Offline-first persistence architecture.
- Workout tracking and progress management.
- Account and cloud integration architecture.
- Shared TypeScript packages for reusable functionality.

## Technology Stack

| Layer | Technology |
|---|---|
| Web application | Next.js 16, React 19 |
| Mobile application | Expo SDK 54, React Native 0.81 |
| Language | TypeScript |
| Monorepo | pnpm Workspaces, Turborepo |
| Database / Cloud integration | Supabase |
| Web persistence | IndexedDB |
| Mobile persistence | Expo SQLite |
| Validation | Zod |
| Testing | Vitest, Node.js test runner |
| Code quality | ESLint, TypeScript |

## Requirements

Install the following before running the project:

- Node.js 22.18 or newer
- pnpm 10.20.0
- Git

For mobile development, install Expo Go on a compatible phone or configure an Android emulator or iOS simulator.

## Installation

Clone the repository:

```bash
git clone https://github.com/Anvithsai06/tracker.git
```

Enter the project directory:

```bash
cd tracker
```

Install dependencies using the frozen lockfile:

```bash
pnpm install --frozen-lockfile
```

## Running the Web Application

Start the Next.js development server:

```bash
pnpm web
```

Open:

```text
http://localhost:3000
```

## Running the Mobile Application

Start Expo:

```bash
pnpm mobile
```

Follow the Expo terminal instructions to open the application on a compatible device or emulator.

## Testing and Validation

Run the automated tests:

```bash
pnpm test
```

Run the Node.js tests:

```bash
pnpm test:node
```

Run TypeScript checks:

```bash
pnpm typecheck
```

Run linting:

```bash
pnpm lint
```

Validate the mobile application configuration:

```bash
pnpm --filter @aesthetic/mobile validate
```

Build the web and mobile packages:

```bash
pnpm build
```

Run the project's combined checks:

```bash
pnpm check
```

## Environment Configuration

Some account and cloud functionality requires Supabase configuration.

The project uses environment-variable prefixes including:

```text
NEXT_PUBLIC_SUPABASE_*
EXPO_PUBLIC_SUPABASE_*
```

Configure the appropriate variables using the project's environment configuration instructions before testing cloud-connected features.

Do not commit private keys, access tokens, passwords or production secrets to GitHub.

The application can have different local and cloud capabilities depending on the configured environment.

## Project Structure

```text
tracker/
├── apps/
│   ├── web/
│   └── mobile/
├── packages/
│   ├── exercise-library/
│   ├── workout-engine/
│   └── persistence/
├── scripts/
├── tests/
├── docs/
├── package.json
├── pnpm-lock.yaml
├── pnpm-workspace.yaml
├── turbo.json
└── README.md
```

## Architecture

The project follows a monorepo structure:

- **apps/web:** Next.js web application.
- **apps/mobile:** Expo React Native application.
- **packages/exercise-library:** Shared exercise information and definitions.
- **packages/workout-engine:** Shared workout domain and execution logic.
- **packages/persistence:** Shared persistence interfaces and platform-specific storage implementations.

This structure allows the web and mobile applications to reuse core workout functionality while retaining platform-specific interfaces and storage.

## Version Information

**Release:** Version Beta
**Git tag:** `version-beta`
**Repository:** https://github.com/Anvithsai06/tracker

Version Beta represents the transition from the original standalone browser application to a shared multi-platform architecture.

---

*Built as part of the AESTHETIC fitness tracking project.*