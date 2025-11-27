# Token Ping


Small utility script that pings a token's location and (for GMs) moves the view of all players to that location.

## Usage

- Select a token in the UI and copy its ID (or use other tools to get a token's id).

- Run the API command (GM only):

```bash
!token-ping <token-id>
```

## What it does

- Sends a tabletop ping to the token's coordinates using `sendPing(left, top, pageid, null, true)`.
- Moves all players' views to the ping location (GM-only operation for safety).

## Notes

- This is intentionally simple: it accepts a token's graphic id and pings/moves everyone to that position.
- Behavior is implemented in `1.0/token_ping.js`.
