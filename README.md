# tradetracker

Private Pokemon card trade tracker. Accounts, trades, cash, and a binder with For trade, Traded, and Received lists.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Sign up with email or Google. The SQLite file is stored in `data/tradetracker.db`.

## Google sign-in

1. Create a project in [Google Cloud Console](https://console.cloud.google.com/).
2. Configure the OAuth consent screen.
3. Create an OAuth client of type **Web application**.
4. Add this authorized redirect URI:
   `http://localhost:3000/api/auth/google/callback`
5. Copy `.env.example` to `.env.local` and paste the client ID and secret.
6. Restart `npm run dev`.
