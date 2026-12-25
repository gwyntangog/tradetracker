# tradetracker

Private Pokemon card trade tracker. Accounts, trades, cash, and a trade binder. Traded and received cards live in History.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Sign up with email or Google. The SQLite file is stored in `data/tradetracker.db`.

## Sealed product and prize pack search

1. Create a free account at [tcgapi.dev](https://tcgapi.dev).
2. Create an API key.
3. Copy `.env.example` to `.env.local` and paste the key as `TCGAPI_KEY`.
4. Restart `npm run dev`.

Regular cards still come from TCGdex. Prize pack cards are downloaded once from tcgapi.dev and cached locally so search does not spend a request on every keystroke.

## Google sign-in

1. Create a project in [Google Cloud Console](https://console.cloud.google.com/).
2. Configure the OAuth consent screen.
3. Create an OAuth client of type **Web application**.
4. Add this authorized redirect URI:
   `http://localhost:3000/api/auth/google/callback`
5. Copy `.env.example` to `.env.local` and paste the client ID and secret.
6. Restart `npm run dev`.
