# Architecture

## Phase 1: web

packages/core has no platform runtime imports. It owns domain types, clipboard and OCR text normalization, craft eligibility and probability calculations, build plans, normalization of official orb exchange data, character scoring, and versioned campaign datasets.

apps/web contains presentation and platform services. LocalStorageAdapter and MockOcrProvider implement interfaces declared in core. The Economy page calls a server route that retrieves GGG's public PoE2 Currency Exchange hourly aggregate and normalizes orb pairs into Exalted Orb ranges. Build plans show gear checklists without item prices or trade links. Components call core functions and render their results; they do not duplicate rule logic.

## Phase 2: Expo mobile

Add apps/mobile to the workspace and depend on @poe2/core. Implement the same contracts with AsyncStorage for StorageAdapter, an ML Kit or Expo camera backed OcrProvider, an orb exchange client adapter that respects service limits, and ExpoPushNotifier for NotificationAdapter. Import the parser, craft, build, doctor, and market engines directly from core. No business rules need to move into the mobile app.

Keep network polling behind one shared service or backend poller. Mobile and web clients should subscribe to a cached orb exchange snapshot rather than each polling an upstream game service. The product has no item marketplace or sales flow.

## Data and estimates

Starter JSON data is versioned where progression data changes. Orb metadata IDs are used to map official GGG exchange pairs. Exchange rates are never seeded or replaced with simulated values; unavailable hourly pairs remain unavailable in the UI.
