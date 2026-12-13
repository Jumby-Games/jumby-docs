---
title: Rewarded ads
description: Request shell-owned ads and grant in-game rewards only after completion.
---

```ts
async function offerContinue() {
  if (!jumby.ads.isAvailable("rewarded")) return false;
  try {
    const result = await jumby.ads.showRewarded({ placement: "continue" });
    return result.completed;
  } catch {
    return false;
  }
}
```

Call from an opt-in button during an active run; disable it while waiting. Restore a life only on `true`, and let the player end the run otherwise.

**Next step:** [Check ad results and cooldowns](/game-sdk/#ads).
