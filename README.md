[![make.fun · news-image-20261204](https://make.fun/badge/news-image-20261204.svg)](https://make.fun/bounty/news-image-20261204?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204)
[![rank](https://make.fun/badge/news-image-20261204/zaidanainunn/news-image-20261204-v2/rank.svg)](https://make.fun/bounty/news-image-20261204/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204)
[![reward](https://make.fun/badge/news-image-20261204/zaidanainunn/news-image-20261204-v2/reward.svg)](https://make.fun/bounty/news-image-20261204?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204)

# THE WORLD TODAY — 4 December 2026 (v2)

A one-page newspaper front page for Friday 4 December 2026, drawn entirely in
code (Node 22, no dependencies, no network, no image assets).

## What it is

45 verified stories from Friday 4 December 2026, layered like a real front
page:

- **Lead row:** Sydney heatwave (40C, total fire bans) + the RBI rate decision
- **Features row:** WBBL Super Over, NBN $690M fibre deals, eSafety 1-in-3
  workers, China's October space-weapon test (first reported today)
- **Markets band:** Kospi, Nikkei, gold, Bitcoin, Brent, yen
- **The Day in Brief:** 36 more one-liners, each with a region chip and a
  source tag
- **Later Today:** five scheduled items, clearly labelled as scheduled,
  not results
- **World strip:** cities placed by longitude + a local-time timeline
- **Date-check box:** every story happened or was first reported on
  4 December 2026

Every story card carries a drawn visual (sun + skyline, bank, cricket,
fibre, shield, satellite) and a source tag (CONFIRMED / REPORTED + outlet).

## Run

```sh
MAKEFUN_OUTPUT_DIR=/output node main.ts
```

Writes `/output/entry.png` (1024×1024, ≤1 MiB, deterministic: two runs
produce byte-identical output). Temp file is written inside the output
directory and renamed into place, so the program never writes into the
repository folder.

## Why v2

v1 was four stories, all Australian. v2 attacks breadth: 46 stories,
10 regions, 6 fields — the post-mortem lesson (GAP-12) from the thin
18 November edition.
