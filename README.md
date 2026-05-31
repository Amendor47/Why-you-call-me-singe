# WHY YOU CALL ME SINGE 🐒🗼

> *a love story told at 200%*

A 2D platformer about **Lou**, a franco-maghrébine streamer ("Loupiote") trying
to run to Paris to escape the *far too intense* love of **Elias** — a very tall,
very blond Swedish boy from the College of Europe who folds her hoodies, books
the sunset, and does not understand irony.

Reach the glowing **Eiffel Tower** at the end of each stage. Elias always arrives
half a second too late… and says something deeply cringe.

If he catches you, you briefly turn into a **singe** (monkey) and he yells
**"NOW YOU ARE MY SINGE"**. Grab the **fried chicken** for a speed/invincibility
boost — *"Chicken, MY FAVORITE!!"*

---

## ▶ Play

No build step, no dependencies. Just open it:

```
open index.html        # macOS
xdg-open index.html    # Linux
# or double-click index.html, or serve the folder with any static server
```

> Tip: serving over `http://` (e.g. `python3 -m http.server`) lets the web font
> load; opening the file directly still works and falls back to system fonts.

### Controls

| Action | Keys |
|---|---|
| Move | `←` `→` or `A` `D` |
| Jump | `↑` / `W` / `Space` (hold for higher) |
| Pause | `Esc` |
| Restart level | `R` |
| Mute | `M` |
| Advance dialogue | `Enter` / `Space` |

Touch is supported too: left edge = move left, next strip = move right, rest of
the screen = jump.

---

## The five worlds

1. **Campus of Doom** — lockers, bikes, "Good morning Lou ☀️"
2. **Beach Episode** — North Sea, seagulls, "I booked beach 🏖️"
3. **Laundry Hell** — folded mountains, irons, matched-by-mood socks
4. **The Cringe DM Caverns** — glowing notifications, "seen 14:02"
5. **Escape to Paris** — last train, rain, the giant final tower

Each world has its own chromatic identity, parallax sky, and props.

## Endings

Determined by how often Elias caught you across the whole run:

- **Paris Escape** — he never caught you (0 singe).
- **True Ending** — a few catches; they meet in the middle (~180%).
- **Singe Ending** — caught a lot (6+); permanent dramatic monkey.

---

## Mechanics

- **Elias chase** — homes in during stages, hops obstacles, lobs cringe emoji
  projectiles (`❤️ 😭 🥺 😘 😔`). Touch = temporary singe transformation
  (partial loss of control) + he gets shoved back so you can recover.
- **Chicken 🍗** — speed boost, short invincibility, ridiculous music, and you
  smash straight through emoji walls. Snaps you out of singe.
- **Emoji walls** — floating cringe messages (`Good morning Lou ☀️`) block the
  path; smash them while boosted, or get knocked back if vulnerable.
- **Eiffel Tower goal** — reach it to trigger the cutscene + Elias's late, cringe
  one-liner, then on to the next world.

---

## Project structure

Everything is hand-drawn with the Canvas 2D API — **no image or audio assets**.
Music and SFX are generated procedurally with the Web Audio API.

```
index.html            # canvas + ordered <script> tags (no bundler)
css/style.css         # page shell / letterbox / font
js/
  util.js             # math + canvas helpers
  input.js            # keyboard + touch, edge-detected presses
  audio.js            # procedural chiptune sequencer + sfx (moods)
  particles.js        # hearts, dust, sparkles, dissolving notifications
  dialogue.js         # typewriter dialogue boxes + portraits
  sprites.js          # all characters/icons drawn procedurally (Lou, Elias,
                      #   chicken, emoji, faces, Eiffel Tower)
  backgrounds.js      # per-world parallax skies, ground palettes, overlays
  entities.js         # AABB platformer physics: Lou, Elias, Chicken, EmojiHazard
  levels.js           # data for all 5 worlds (solids, props, dialogue, goals)
  game.js             # state machine, camera, rendering, HUD, all mechanics
  main.js             # bootstrap: canvas scaling + game loop
```

### Dev tests (optional, Node only)

Headless smoke tests stub the canvas/DOM and drive the game so runtime errors
surface without a browser:

```
node test_harness.js   # title -> all 5 worlds -> ending, hammering inputs
node test_units.js     # catch/singe, chicken, emoji, pause, ending variants
```

---

*The tone is absurd, romantic, deliberately cringe — never mean. Elias really
does love her; Lou really does just want croissant and peace.*
