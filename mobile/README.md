# PoE2Index mobile

Independent Expo / React Native app for iOS and Android. No changes to the Vercel web app or pnpm workspace are required. Uses the production HTTPS endpoints on www.poe2index.com, without credentials.

## Preview on your phone

In a terminal in this directory:

```sh
npm ci
npm run start
```

Use an Expo Go version compatible with SDK 58, or use a development build. Scan the QR code on the same network; alternatively run `npx expo start --tunnel`. Simulator commands: `npm run ios` / `npm run android`.

## Checks

```sh
npm run typecheck
npm test
npx expo export --platform android --platform ios
```

## Installable builds

Expo Application Services (EAS) requires your own Expo account. Run `npx eas-cli login`, then `npx eas-cli init` in this directory to assign the project to your account. No build or submission is initiated by the source project.

- Android test APK: `npx eas-cli build --platform android --profile preview`.
- iOS simulator: `npx eas-cli build --platform ios --profile preview` (not installable on an iPhone).
- Stores: `npx eas-cli build --platform all --profile production`. Signing and store registration are required, as are device testing, privacy disclosures and store review. Confirm that the chosen identifiers `com.poe2index.app` are available in your developer accounts before registering.
- Submit only after reviewing the builds: `npx eas-cli submit --platform android` or `npx eas-cli submit --platform ios`.

## Functionality

Native economy overview; 24H/3D/7D chart using the site's GGG API; currency calculator; Road to Mirror goal; unique price search and 14-day history; Market Movers daily-snapshot comparison; watchlist and goal saved locally. Refresh on pull, periodically and on foreground. Missing quotes are never replaced by synthetic prices. League-specific watchlists remain local. Forum, membership, alert management, and detailed build guides open inside the app via a PoE2Index WebView, using its existing backend and authentication. The application has no advertising or native analytics SDK and does not collect accounts or request device permissions. External websites retain their own cookie and privacy policies.

Before publishing: test both real devices, slow/offline connections, league changes, keyboard layouts, assistive technology and external browser links. Prepare a public privacy policy, review any rights to item imagery and data sources, and complete Apple/Google store requirements; store acceptance is not guaranteed.
