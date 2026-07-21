# End-of-Life and Preservation Plan

This is the plan as the game itself states it, near the end of the credits roll,
played as one more absurd credit card rather than a policy page.

> **END-OF-LIFE PLAN**
>
> Someday I will stop updating this game.
>
> Tragic, I know.
>
> The good news is the game does not need me to keep existing.
>
> - No required account.
> - No required online authentication.
> - No developer-run server required to play.
> - No mandatory cloud service holding the game hostage.
>
> The complete game is intended to remain playable as a self-contained build even
> after active support ends. If an optional online feature is ever added and later
> disappears, the actual game should continue working without it.
>
> In other words:
>
> **When I stop maintaining the game, you still have the game.**
>
> Apparently this needed to be said.
>
> **SERVER SHUTDOWN PLAN**
>
> **There is no server.**

## What backs that claim up

The statement above is not aspirational. Every clause is a property the build
actually has, and most are enforced:

- No account, hosted leaderboard, analytics, telemetry, or remote asset, font,
  script, audio, or API host is used. This is enforced by the build's automated
  checks, which fail on an unapproved runtime asset and block remote requests
  outright rather than trusting that none were added.
- The game continues to run from its downloaded files when served by any basic
  static web server.
- Records, settings, and best-run ghosts are browser local storage, on this
  device, and never require a server.
- The complete save can be exported and imported as human-readable JSON.
- Source and build manifests provide file hashes for preservation and
  verification.

If the jam page, developer account, or original hosting disappears, the
downloaded ZIP remains playable. The game intentionally makes its first-place
claim local to the preserved build rather than depending on a remote ranking
service — which is also the joke, and the reason the joke outlives the shutdown.
