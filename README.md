# Project Violette

WhatsApp bot built with Baileys. The bot runs through its separate `BOT_NUMBER`
account. Both `OWNER_NUMBER` and `BOT_NUMBER` have owner permissions; additional
owner numbers can be configured with `OWNER_NUMBERS`.

## Setup

1. Install Node.js 20 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env` and set `OWNER_NUMBER` and `BOT_NUMBER` in international format without spaces. They must be different. The example contains no real phone numbers or credentials.
4. Run `npm start`.
5. Scan the QR code shown in the terminal using WhatsApp on the **bot account** under **Linked devices → Link a device**.

The authentication credentials are stored in `auth/bot-account/` and command
data in `data/bot-data.json`. Both locations are excluded from Git. Keep the
auth directory private; it grants access to the bot's WhatsApp account. If
WhatsApp logs out the bot account, only that dedicated auth directory is reset
and the bot reconnects to display a fresh QR code; command data is preserved.

The `#menu` command sends the Violette menu image with the main menu in its
caption. Open a category with commands such as `#menu1`; category commands are
sent as a text list. The bot additionally sends interactive WhatsApp menu
controls where supported. WhatsApp may not render these interactive message
types in every client or group; use the text commands as a fallback. The bot
only processes incoming messages that begin with the configured command
prefix; other messages are ignored.

Command handlers are organized under `commands/` by menu category:
`account/`, `fun/`, `economy/`, `casino/`, `moderation/`, `team/`, `owner/`,
`spicy/`, and `general/`. The parent `index.js` keeps shared helpers and loads
the category modules in their original registration order, preserving aliases.

See [the command reference](docs/commands/README.md) for all menu commands and
the other registered commands, including their aliases and usage.

Run the smoke tests with `npm test`.

## Multiple bot sessions

For two or more bot accounts, copy `sessions/instances.example.json` to
`sessions/instances.json` and define the corresponding `OWNER_NUMBER_1`,
`BOT_NUMBER_1`, `OWNER_NUMBER_2`, and `BOT_NUMBER_2` values in your local
`.env`. The local instance file is Git-ignored. Each entry must use its own
`authDirectory` and `dataFile`; the launcher rejects overlapping auth paths,
shared data files, and duplicate bot numbers before starting any WhatsApp
connection. `npm start` starts the configured instances in parallel and shows
a colored terminal dashboard for every configured session. It displays the
design season, `Session NNN` label, full bot number, and `starting`, `online`,
`reconnecting`, `offline`, or `error` state. `online` is shown only after
WhatsApp reports an open connection. A misconfigured session shows its error
while other valid instances continue starting. If the manifest itself cannot
be read, the dashboard shows a configuration error. If
`sessions/instances.json` is absent, the legacy single-instance variables
above continue to work.

Each instance selects a `designId` from `sessions/designs/<designId>.json`.
Design files contain the display name, season label, tagline, reply style, and
optional banner path. Presets `season-002` through `season-006` are included.
Add a design file and banner under `commands/assets/` to create a different
edition; assign its ID to any instance. The added presets are `season-004`
Orbit, `season-005` Bloom, and `season-006` Eclipse. Session name and season
appear in the terminal dashboard, startup banner, and menu. If a session is
missing, verify it has an entry in the local `sessions/instances.json`; if it
shows `ERROR`,
use the displayed reason to check only that entry's environment-variable names
and paths. Never commit `sessions/instances.json`, phone numbers, or WhatsApp
authentication folders.
