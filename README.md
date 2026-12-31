# mobile-keep

Mobile app for [Keep](https://github.com/matigfv/api-keep), built with Expo.

## What it does

- Connects to your own server: you type its address once and the app reads the sign-in settings from it.
- Browses workspaces and folders, and opens or shares any file.
- Uploads files, photos, videos and camera shots.
- Appears in the system share sheet: share something from another app, pick a folder and upload it.

## Server requirements

1. A Keep server reachable over HTTPS with its initial setup already done.
2. In your OpenID Connect provider, create a public client named `keep-mobile` with the authorization code flow, PKCE (S256) and `keep://redirect` as its redirect URI. The app requests the `offline_access` scope to stay signed in.

## Run

The app uses native modules, so it needs a development build (Expo Go is not enough).

```sh
pnpm install
pnpm android
```

`pnpm ios` needs a Mac.

## Checks

```sh
pnpm lint
pnpm typecheck
pnpm test
```
