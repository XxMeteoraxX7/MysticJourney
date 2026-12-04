# Mystic Journey Player’s Guide

[Open the guide](https://xxmeteoraxx7.github.io/MysticJourney/) · [Play on BYOND](https://www.byond.com/games/StealthyPsycho/MysticJourney) · [Community Discord](https://discord.gg/rsh4f2ZaR) · [Message StealthyPsycho](https://discord.com/users/899316115577114644) · [BYOND forums](https://www.byond.com/forum/StealthyPsycho/MysticJourney)

This is the public companion to **Mystic Journey v509.3.0 / Build 561**. The live host is `StealthyPsycho.MysticJourney` on port **52120**. Choose among seven callings, plan 13 disciplines, find sources for equipment and workshop recipes, and explore ten map layers. The level-300 Meridian Watch leads into progression through level 500. The Halloween and Frostbell Watch chapters describe the independently enabled events.

## Build 561 field notes

- A new Ranger starts with **1,000 Fletched Arrows** in one loaded stack in the equipped Reed Field Quiver. [Ranger](https://xxmeteoraxx7.github.io/MysticJourney/#record/calling.ranger)
- At an anvil, choose **Repair Durability → Repair All** to review damaged equipped and backpack gear. For a full repair, the Gold plus the local retail value of the Iron Ore together cost at most 25% of that item’s regional replacement value. One confirmation repairs affordable items, starting with equipped gear and skipping anything the remaining Gold or materials cannot cover. Workshop quotes and other in-game prompts expand to fit their text and keep the controls within the viewport. [Anvil repairs](https://xxmeteoraxx7.github.io/MysticJourney/#record/guide.field.repair)
- During **Frostbell Watch**, each of the 186 wilderness Tree Hopper homes rolls 30% Tree Hopper, 35% Frostbell Hare, or 35% Hollyback Boar on respawn. All 40 tutorial homes always respawn Tree Hoppers. [Christmas event](https://xxmeteoraxx7.github.io/MysticJourney/#record/season.christmas)
- All seven callings can cast a spell or class technique during double-click auto-attack. Basic attacks pause while casting and resume against the same living target after completion or fizzle. Press **Esc** to cancel. Target death also ends the engagement. [Combat controls](https://xxmeteoraxx7.github.io/MysticJourney/#record/interface.field.auto_attack)
- In **Character → Actions**, open a category to see its commands. Click a command to run it. Commands that need input open their own prompt. [Character drawer](https://xxmeteoraxx7.github.io/MysticJourney/#record/interface.menu.character)

## Finding things

- Press **/** to search across guide sections. Use the arrow keys and Enter to open a suggestion, or press Enter without a selection to see all results.
- Open **Equipment** to combine an exact slot with calling, level, tier, or region. An item’s details connect to its applicable shops, recipes, drops, and rewards. Use **Compare** to put two pieces or two callings side by side.
- Choose **Show on Atlas** on a city, dungeon, NPC, or quest. Drag the map to pan. Use the mouse wheel, pinch, or zoom buttons for detail. Map coordinates use the in-game orientation, with (1, 1) at the southwest corner.
- Copy a location or bookmark a record to share it. For example, [Loriel](https://xxmeteoraxx7.github.io/MysticJourney/#atlas/3/15/15) opens directly on layer 3. **Show spoilers** controls encounter discoveries, search results, related entries, and Atlas pins. The preference stays in the current browser.

The catalog contains all **4,552 public Build 561 records** plus **14 guide articles and reference entries**, for **4,566 searchable entries**.

## Site contents

| Directory | Contents |
| --- | --- |
| `assets/` | Application, typefaces and licenses, official Hub illustration, title-folio artwork, regional scenery, and native pixel-art previews |
| `assets/sprites/` | Individual frequently used previews, small lossless PNG packs, artwork index, and a ZIP of individual PNG frames |
| `data/` | Search index, approved public catalog, acquisition relationships, and Atlas pins |
| `maps/` | Ten full-resolution charts, overview images, zoom manifest, and content-addressed PNG tile packs |

Each chart is **8000 × 8000** at 32 pixels per map tile. Each layer has a **1000 × 1000** overview plus five zoom levels. The viewer fetches small packs and decodes visible 500 × 500 PNG tiles. The separate full PNG opens or downloads on request. Charts use the approved house and restricted-area masks before rendering static terrain and fixtures. Only public coordinates enter the pin and guide indexes.

[Download the individual native sprite previews](assets/sprites/native-previews.zip). The archive includes a guide-ID index for finding a specific character, creature, or piece of gear.

The site runs as plain static files from this repository’s Pages root. All local URLs are relative to that root. To preview the published tree on a computer with Python, run `python -m http.server 8000` in this directory and open `http://localhost:8000/`. Game hosting, authoring sources, private saves, and build tools stay outside this repository.

## Player feedback

[Player reviews](https://xxmeteoraxx7.github.io/MysticJourney/#reviews) and [change requests and bug reports](https://xxmeteoraxx7.github.io/MysticJourney/#feedback) are open to guests. Visitors can leave the name blank to post as Anonymous. The guide publishes the display name and comment. Optional email addresses and Discord handles are private reply details.

[Managing feedback, moderation and the GitHub archive](.github/PLAYER_FEEDBACK.md)

## Copyright

Copyright 2026 StealthyPsycho (Vioi). All rights reserved in original contributions.

[Copyright, third-party materials, and font licenses](COPYRIGHT.md)
