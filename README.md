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
| Jump / **Double jump** | `↑` / `W` / `Space` (hold = higher; press again midair) |
| **Wall jump / slide** | hold toward a wall while airborne, then jump |
| **Dash** | `Shift` / `K` |
| **Banana throw** | `J` / `F` |
| **Second Degree** (joke) | `L` / `X` |
| Pause | `Esc` |
| Restart level | `R` |
| Mute | `M` |
| Advance dialogue / choose | `Enter` · `1`/`2` or `←`/`→` at goal |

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

- **The constant chase** — Elias is *always* a stable, on-screen presence behind
  Lou. He uses a **rubber-band** model: he tracks Lou's own velocity plus a
  proportional catch-up term, holding a readable gap that shrinks as pressure
  rises — so he never falls infinitely behind *or* teleports. A safety net
  quietly re-anchors him if he ever falls in a pit or drifts fully off-screen,
  so the pursuit can never desync from the level. State machine: `chase → reach
  → overlove`, plus `trip`, `stunned`, `confused`; he pathfinds (jumps walls +
  gaps proactively), reaches with grabby hands, and faceplants for close calls.
- **Bounce pads** — trampolines that launch Lou (and a comically airborne Elias)
  high for vertical traversal and reaching secrets.
- **Emotional Pressure meter** — the longer Elias stays close, the higher it
  climbs: music intensifies, the camera zooms, the screen darkens, Lou panics
  (sweat + wide eyes), and Elias speeds up. Fill it and **Overlove Mode** kicks
  in — an ultra-fast chase with an emoji flood and pink screen pulse. Survive
  until it cools.
- **Double jump + dash** — a floaty-but-snappy variable-gravity jump arc with
  apex hang, an air double jump (flip + ring FX), and a dash with afterimage
  trails (also smashes through emoji walls).
- **Wall slide / wall jump** — cling and kick off solid walls (used in the
  optional Laundry Hell shaft).
- **Banana Throw 🍌** (`J`) — lob a banana at Elias to **stun + knock him back**.
  Has a cooldown shown on the HUD. He reacts: *"LOU WHY?" · "THIS IS NOT LOVE." ·
  "You weaponize banana against me?"*
- **Second Degree** (`L`) — make a joke Elias can't parse. His AI freezes, `?`s
  float around him, and you get a head start. Long cooldown.
- **Chicken 🍗** — speed boost, short invincibility, ridiculous music; smashes
  emoji walls and repels Elias. Snaps you out of singe.
- **Lost State** (capture consequence) — if he catches you bare, it's **not** a
  game-over. Lou briefly becomes a flailing monkey ("NOW YOU ARE MY SINGE"), the
  camera pushes into an intimate close-up, and Elias **fawns** right next to her
  — harmless, over-emotional, "helpfully" trying to fold things ("I finally
  found you…", "Please don't disconnect…"). You **mash any key to shake it off**
  (a soft auto-recover guarantees it's never frustrating); on recovery the chase
  resumes at an adjusted distance with a brief grace period.
- **Streamer identity** — Lou is "Loupiote": curly hair (that bounces as she
  runs and jumps), a lightweight headset with a mic boom, and a pulsing **LIVE**
  dot. In calm moments a minimal LIVE/viewer HUD appears and stylized **chat
  reactions** drift by ("Lou run!! 🏃", "KEKW", "not Elias again 💀"); Elias
  sometimes reacts to the stream ("say hi to chat? 🥺").
- **Collectibles** — croissants, Paris tickets, lost hoodies, beach photos, and
  hidden cringe letters tucked in secret nooks.
- **Moving platforms, dream zones** — kinematic platforms you ride, and a
  low-gravity "imagining Paris" stretch in World 5 for emotional contrast.
- **Eiffel Tower goal + choice** — reach it for the cutscene and Elias's late
  cringe one-liner, then a quick **relationship choice** (wait for him / keep
  running) that nudges which ending you get.

### Camera & presentation
Cinematic follow with look-ahead, tension **zoom**, impact **shake**, emotional
**vignette**, soft **shadows**, parallax skies with drifting clouds, glowing
night city, procedural lighting, particles (hearts, dust, sparkles, dash trails,
dissolving notifications), reactive HUD (progress, pressure meter, cooldown
pills), in-world **speech-bubble barks**, and environmental life (pigeons that
scatter, students who turn to watch and film the chase).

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
node test_units.js     # catch/Lost State, chicken, banana, dash, double-jump,
                       #   second-degree, overlove, one-way/moving/bounce collision
node test_chase.js     # regression: Elias stays bounded + on-screen while Lou sprints
```

---

## Roadmap (not yet implemented)

The design brief is huge; these systems are intentionally deferred so the
shipped game stays polished and bug-free rather than full of stubs:

- Full parkour kit beyond wall-jump/dash: ledge grab, slide-under, bounce pads,
  cable/light **swinging**, dedicated momentum puzzles.
- True **social stealth** (hide spots that break line-of-sight) and an Elias
  **search** state with self-talk.
- Standalone **Paris Dream** levels (only a low-gravity zone exists today).
- **Learning/adaptive AI** that profiles your habits and favourite routes.
- Multi-phase **emotional boss fights** ("FINAL FORM ELIAS").
- Branching, choice-driven **dialogue trees** (only a single goal choice today).
- Scripted set-pieces (train chase, beach storm, emoji avalanche, rooftop).
- GPU **post-processing** (motion blur, bloom, rain reflections).
- Costume/secret-ending unlocks from collectibles.

---

*The tone is absurd, romantic, deliberately cringe — never mean. Elias really
does love her; Lou really does just want croissant and peace.*
