# Mystic Journey Player’s Guide

[Open the guide](https://xxmeteoraxx7.github.io/MysticJourney/) · [Play on BYOND](https://www.byond.com/games/StealthyPsycho/MysticJourney) · [Community Discord](https://discord.gg/rsh4f2ZaR) · [Message StealthyPsycho](https://discord.com/users/899316115577114644) · [BYOND forums](https://www.byond.com/forum/StealthyPsycho/MysticJourney)

This is the public companion to Mystic Journey. Choose among seven callings, plan 13 disciplines, find sources for equipment and workshop recipes, and explore ten map layers. The level-300 Meridian Watch leads into progression through level 500. The Halloween and Frostbell Watch chapters describe the independently enabled events.

## Finding things

- Press **/** to search across guide sections. Use the arrow keys and Enter to open a suggestion, or press Enter without a selection to see all results.
- Open **Equipment** to combine an exact slot with calling, level, tier, or region. An item’s details connect to its applicable shops, recipes, drops, and rewards. Use **Compare** to put two pieces or two callings side by side.
- Choose **Show on Atlas** on a city, dungeon, NPC, or quest. Drag the map to pan. Use the mouse wheel, pinch, or zoom buttons for detail. Map coordinates use the in-game orientation, with (1, 1) at the southwest corner.
- Copy a location or bookmark a record to share it. For example, [Loriel](https://xxmeteoraxx7.github.io/MysticJourney/#atlas/3/15/15) opens directly on layer 3. **Show spoilers** controls encounter discoveries, search results, related entries, and Atlas pins. The preference stays in the current browser.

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
