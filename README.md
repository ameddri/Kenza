# Kenza Club

A private members' club for conversation, laughs, games, and a calmer day.

## Local

```bash
npm install
npm run dev
```

The app uses Postgres when `DATABASE_URL` is set, and a local PGlite database otherwise.

## Membership

New members start a 5-day free trial through Stripe Checkout, then continue at $9.99/mo (US) unless they cancel. There is one plan, set in `src/lib/membership.ts`. `STRIPE_PRICE_MEMBER` is optional and must match that price. Membership access opens when the Stripe subscription is `trialing` or `active`. Join, trial checkout, and the waitlist all require an 18+ confirmation.

Each account gets one free trial. Someone who comes back after cancelling is charged at checkout, and the join page says so.

Daily limits per member are in `src/lib/daily-limits.ts` and reset at midnight UTC. The founder has no limit, and crisis replies never count.

Until Stripe keys are configured, checkout stays closed and the waitlist remains available.

The companion lounge is a private video-call style conversation. Members can choose a mood and a language, including Auto-detect. Replies stay tasteful and non-explicit. Lounge starter chips send a first line immediately. Parlor games answer with varied host reactions whose warmth follows the joke, the guess, or the score.

When `ELEVENLABS_API_KEY` is set, the lounge speaks with ElevenLabs `eleven_flash_v2_5`. Each look has its own voice in `src/lib/look-voices.ts`, with a built-in voice as the fallback on the free ElevenLabs plan. `ELEVENLABS_VOICE_ID` overrides them all. Otherwise `OPENAI_API_KEY` unlocks OpenAI HD speech. Without either key, the lounge uses the best available browser voice. Live companion replies use `XAI_API_KEY`, `OPENAI_API_KEY`, or `ANTHROPIC_API_KEY` when one of those is set.

## Honesty and safety

Companions are always labelled as AI characters. `src/lib/safety.ts` answers "are you real?" and crisis messages with fixed text before any AI provider is called. Do not remove either.

Members cancel at `/account`. The Terms, Privacy, and Refunds pages are drafts and need a review before launch. Set `SUPPORT_EMAIL` so they show a contact address.

## Founder

The founder signs in at `/login` or `/login?founder=1` with `founder@soraya.club` or `founder@kenza.club`. Either screen opens the full club and the founder **API Keys** panel.

If no founder password hash is stored yet, the founder entrance shows a one-time **Set your founder password** form. That password is saved as a salted scrypt hash and signs the founder in. After it is set, the one-time form stays locked. A signed-in founder can change the password from API Keys.

A signed-in founder can paste ElevenLabs, OpenAI, and xAI keys in **API Keys**. Those values are encrypted in the club database and never returned to the browser. Environment keys still win when they are set.

`KENZA_FOUNDER_KEY` still works as a founder sign-in secret when it is configured. The founder dashboard is not available without a founder sign-in.

## Hosting on Netlify

`netlify.toml` holds the build settings. The `@netlify/database` package makes Netlify create the database on deploy and set `NETLIFY_DB_URL`; `DATABASE_URL` wins if both are set. The build runs the migrations.

Set these variables in Netlify:

- `SITE_PASSWORD`: visitors need it while the site is private. With none set, the site answers "not open yet".
- `KENZA_FOUNDER_KEY`: the founder's sign-in password on this host.
- `FOUNDER_SETUP`: set it to `yes` to choose the founder password on the sign-in page instead of using `KENZA_FOUNDER_KEY`. Only do this while Netlify's own sign-in locks the project. The form works once.
- `SESSION_SECRET`: a long random text that protects saved API keys. Changing it later makes the saved keys unreadable.
- `SUPPORT_EMAIL`: shown on the legal pages.

Chat uses Gemini through Netlify's AI Gateway, with no key to add. It spends the project's credits, the same pool that hosting uses, and the free plan pauses the site when they run out. A key saved in **API Keys** is used first.

Set `SITE_PUBLIC` to `yes` only to open the site to everyone. The Stripe webhook is always reachable.
