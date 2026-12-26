# First Place, Obviously

**A Totally Legitimate Game Jam Climber**

You are `final_FINAL_v7_ACTUAL.zip`. You have been submitted to a game jam. You
are currently ranked **#1061**. This is obviously an error, so you are going to
climb the page and correct it personally.

Made for the [Stop Killing Games Community Jam 2026](https://itch.io/jam/skg-jam-2026),
theme **High Score Chasers**.

Current public build: **v1.1.0**. New in this one: made-up jam games to pass by
score, a theme that changes daily, a flood that keeps up, faces on the rivals and
the boss, and a page that keeps every narrator line you have heard.

**▶ Play it in your browser on itch.io:** https://sevenfoldstories.itch.io/first-place-obviously

---

## Running it yourself

This repository *is* the game. There is no build step, no bundler, and no
dependencies — it is native ES modules, so the source you are reading is the
source that runs.

It does need to be served over HTTP rather than opened as a file, because
browsers block ES module imports from `file://`. Any static server works:

```bash
# Python
python -m http.server 8000

# Node
npx serve .
```

Then open `http://localhost:8000`.

## What's in here

| | |
|---|---|
| `index.html` | Entry point |
| `src/` | All game code, 74 modules |
| `assets/` | Audio and art the game loads at runtime |
| `styles/` | Interface stylesheet |
| `END_OF_LIFE_PLAN.md` | Preservation plan — see below |

## Preservation

The game requires **no account, no online authentication, no developer-run
server, and no cloud service.** It works offline once downloaded. Save data and
score records can be exported and imported as human-readable JSON.

This repository exists so that remains true regardless of what happens to me,
the itch page, or any service involved. The full plan is in
[END_OF_LIFE_PLAN.md](END_OF_LIFE_PLAN.md), and the game states it in its own
credits, as one more absurd credit card:

> When I stop maintaining the game, you still have the game.

There is no server. There is no shutdown plan, because there is nothing to
shut down.

## Controls

Keyboard `A`/`D` move · `Space` jump · `Shift` dash · `F` strike · `Esc` pause
Gamepad and touch are supported; the game names the right control for whichever
you are using.

## AI disclosure

AI tools assisted with production inside a custom workflow developed, directed,
tested, and repeatedly yelled at by the developer. Design, direction, writing,
music, voice recording, and every decision about what shipped are mine.

## Credits

Built by **SevenFoldStories**. Music by SevenFoldStories. Narration performed by
the guy holding the microphone. No AI voices.
