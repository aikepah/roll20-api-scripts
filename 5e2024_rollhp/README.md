# 5e 2024 Roll HP

Roll HP for selected NPC tokens that use the 5e 2024 (Beacon) sheet technology.

## Usage

- Select one or more NPC tokens that represent a character (token `represents` must be set).
- Run the API command (GM only):

```bash
!5e2024-rollhp
```

## Behavior

- For each selected token the script attempts to find an HP formula using Beacon's `npc_hpformula` attribute.
- If a formula is found, the script evaluates the formula (the 1.0 implementation prefers `getSheetItem` when available) and sets `bar1_value` and `bar1_max` on the token to the rolled result.

Tokens with a linked `bar1` (via `bar1_link`) are skipped to avoid overriding sheet-managed HP. Unlink the token (or use the sheet UI) if you want the token bar updated.

## Notes

This script uses Beacon's `getSheetItem` exclusively to read computed sheet attributes. Note: getSheetItem and Beacon computed attributes are only available in the Experimental API sandbox — this script requires the campaign to be running in the Experimental sandbox and will abort with an error message if it is not available.

## Examples & testing

- Set up an NPC token that represents a character using the 5e 2024 sheet and has an `npc_hpformula` like `3d8+6`.
- Select the token and run the command above (GM only). The script should evaluate `3d8+6` and set bar1 current and max to the computed total.
