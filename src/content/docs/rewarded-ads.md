---
title: Rewarded ads
description: Request shell-owned ads and grant in-game rewards only after completion.
---

## Ads API

- `jumby.ads.isAvailable(kind?: "commercial" | "rewarded"): boolean` checks advertised capabilities, not ad inventory.
- `jumby.ads.showCommercial({ onStart }?): Promise<{ completed: boolean }>` requests a midroll.
- `jumby.ads.showRewarded({ placement, onStart }?): Promise<{ completed: boolean }>` requests a rewarded ad. Grant the reward only when `completed` is true.

`placement` is an optional string (the current house ad does not use it); `onStart` is an optional `() => void` callback invoked once when the shell acknowledges the start. Offer a rewarded ad as a player choice during play or on the game-over screen:

```ts
const { completed } = await jumby.ads.showRewarded();
if (completed) grantReward();
```

The current shell shows a five-second house ad for rewarded requests in the running or game-over phase. It pauses and mutes gameplay as needed, blocks interaction with the game during the overlay, and restores play and audio as appropriate when it closes. The countdown awards completion; skipping, an overlapping ad, or an unavailable feature returns `completed: false`. Grant a reward only for a completed result. The 60-second cooldown applies to **commercial** requests, which require the running phase. A commercial request can show a Jumby promo when no commercial provider is available, without marking it complete. **Never include AdSense or other ad-network code in a game build.**

See how the SDK handles [optional capabilities](/game-sdk/#optional-features). See the [rewarded-ad continue recipe](/cookbook/#rewarded-ad-continue).
