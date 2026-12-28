This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md

## CodeLearn: notas del proyecto

- La interfaz y los textos de la app están en español.
- La lógica pura vive en `src/lib/` (sin React ni Expo) y tiene pruebas en `src/lib/__tests__/` (`npm test`). Las pruebas importan `describe/it/expect` de `@jest/globals` porque TypeScript 6 no incluye tipos globales por defecto.
- Datos: SQLite (`expo-sqlite`). Cambios de esquema = añadir un paso al final de `MIGRATIONS` en `src/db/migrations.ts`, nunca editar los anteriores.
- Las migraciones llevan su propio SQL y no usan `repo.ts`, que siempre refleja el último esquema. Se prueban contra SQLite real (`node:sqlite`) en `src/db/__tests__/`.
- El contenido de `seed.ts` (v1) y `seed-areas.ts` (v2) ya está instalado en dispositivos: cambiarlo no actualiza las bases existentes; para eso hace falta una migración nueva.
- `src/components/database-gate.tsx` reintenta abrir la base de datos: en web, al recargar, la pestaña anterior puede mantener bloqueado el archivo OPFS un momento.
- Web: `web.output` es `single` (SQLite no puede renderizarse en servidor) y `metro.config.js` añade las cabeceras COOP/COEP que necesita SQLite en el navegador.
- Las pestañas web (`app-tabs.web.tsx`) deben tener los `TabTrigger` como hijos directos del contenido de `TabList`, o el router no detecta las pantallas.
