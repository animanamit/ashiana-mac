# Ashiana Mac (Native)

A fully native macOS app built with SwiftUI/AppKit.

This repo contains:
- A native desktop app implementation in `native/AshianaMac/`
- The original web code as feature reference while parity work continues

No WebView runtime is used for the product UI.

## Native Tech Stack

- Swift 5.10+
- SwiftUI + AppKit
- Swift Charts
- Local JSON persistence in Application Support

## Current Native Features

- Dashboard with native metrics/charts
- LeetCode tracker:
  - add/import problems (markdown/CSV/plain text)
  - difficulty/status filters
  - notes per problem
- Spaced repetition review queue with rating-based scheduling
- Course tracking:
  - status/priority/tags
  - session history
- Sleep tracking:
  - nightly + nap entries
  - stage breakdown charts (7/30 day views)
- Settings:
  - backend URL
  - GitHub username/token
  - GitHub contribution fetch (GraphQL)

## Run

```bash
npm run mac:dev
```

or release mode:

```bash
npm run mac:run
```

## Package `.app`

```bash
npm run mac:package
```

Output:

```text
dist/Ashiana.app
```

## Notes

- App data is stored locally at:
  - `~/Library/Application Support/AshianaMac/ashiana-state.json`
- The initial launch seeds sample data so you can validate each module immediately.
