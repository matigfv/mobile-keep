# UI critique fixes (mobile-keep, main, single-pr, tests: pnpm test)

## Specs
- S1 Brand: logo blue #125c99 as accent, light and dark.
- S2 Folder color/icon from the web; file icons by type; thumbnails; dates and folder item counts.
- S3 Tapping a file opens it; Share is a separate action; visible download state.
- S4 Workspace selector in the title; sign out separate with confirmation.
- S5 Search, recent and favorites.
- S6 Errors name the cause; upload progress; empty state with upload; login logo and host; a11y labels; dark splash; iOS uses a bar button instead of the FAB.

## Tasks
- T1 (S1,S2) inline
- T2 (S3) inline
- T3 (S4,S5) inline
- T4 (S6) inline

## Log
- L1 "Arreglá todo" (2026-12-31), after the critique of the app.
- L2 User: second critique and do not stop until 35/40. Added item actions, undo, new folder, sort, transfer cancel/retry, breadcrumbs, remembered workspace, help texts.
- Evidence: typecheck ok, 17 tests, lint 0 errors, release build installed without crashes. Screen not observed (phone dozing). Not committed.
- L3 User (2026-12-31): "fijate que tab tiene como botones squish revisate todo tab, y luego copia mismo efectos. y que el modo oscuro y claro el pasaje sea como una tinta.. falta el boton de configuracion tambine. abrir la app y pida huella.. revisate la configuracion de tab replicala tambien. agregale el idioma ingles y español a keep"
- Done: squish, entrance and skeleton animations, swipe rows, hide-on-scroll button, ink theme switch, settings screen (account, appearance, language, biometric lock, default workspace), lock on cold start. RED seen for settings-logic; 22 tests, typecheck, lint 0 errors, release installed. Not observed on device. Not committed.
