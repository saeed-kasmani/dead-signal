# FPS research and design decisions for Dead Signal

See [Tactical design research](docs/TACTICS.md) for the campaign and the [player guide](docs/PLAYING.md) for all modes.

## What the player does in survival

The recurring decision is whether to stay exposed for a faster kill or leave the firing lane to dodge, reload, or collect supplies. The player has a precise weapon. Riflemen fire fast bursts and drones fire slower, visible projectiles. This asymmetry gives players a reason to keep moving even when their aim is good. Five progressively harder waves turn the same arena into a short, replayable single-player encounter.

The references below inform the design. The timings, health values, wave compositions, and scores are original tuning choices for this game.

## Choosing a format

| Format | Main design problem | Decision for this project |
| --- | --- | --- |
| Single-player arena | Keep space, equipment and threat selection interesting across repeated encounters | Three compact maps, mixed enemy roles, five weapons, limited recovery and a final command drone |
| Linear campaign | Teach mechanics through authored spaces, story, checkpoints and escalating objectives | Link 18 stages with checkpoints and unlock the next series after five episodes |
| Competitive or cooperative multiplayer | Coordinate multiple players, synchronization, latency, fairness and session hosting | The room host runs the simulation for friends over WebRTC. Solo play works offline |

Epic's [first-person template and Arena Shooter variant](https://dev.epicgames.com/documentation/unreal-engine/first-person-template-in-unreal-engine) provide a useful inventory of FPS systems, including a controllable character, weapons, pickups, enemies and UI. The [Game Developer discussion of push-forward combat](https://www.gamedeveloper.com/design/see-i-doom-i-devs-break-down-its-push-forward-combat-design-at-gdc-2018) describes how the placement and availability of resources can motivate aggressive movement. Dead Signal places supply caches around the edges and allows only limited recovery after a wave.

## Movement and space

- **Movement.** The player can move and aim independently. Diagonal input is normalized. Walking, sprinting and aiming down sights move at 5.9, 9.2 and 3.5 world units per second. Sprint has no stamina meter. Lower speed during zoom creates a cost for magnification.
- **Cover.** The [Level Design Book's cover analysis](https://book.leveldesignbook.com/process/combat/cover) explains how cover interacts with sight lines and combat rules. A low barrier here is useful against low trajectories, but a drone above it can still fire over it. Containers give stronger protection. A jump clears low obstacles and leaves tall containers as route boundaries. Each 60 × 60 arena has 56 ground obstacles and 16 overhead slabs. Movement and ground navigation use the ground obstacles. Jumps, shots and incoming projectiles also check the lintels and roofs. The radar draws the ground obstacles from the simulation.
- **Orientation.** A radio mast, a second smaller tower, gate lights and differently oriented containers break the symmetry. The radar rotates with the player. Edge indicators show threats outside the view. The view starts facing the opening scout so players encounter the main interaction immediately.
- **Predictability.** Fixed cover and a learnable spawn sequence support repeat attempts. A spawn too close to the player is reflected across the arena. Fixed geometry has a tradeoff in long-term variety. Relay Station favors diagonal routes across a shipping yard. Sunfall Ruins funnels the opening fight between two high walls. Frost Array breaks the flanks with offset cargo containers. Each layout feeds the same collision and cover-selection code.

## Weapon feel and hit registration

The GDC presentation [The Art of First Person Animation for Destiny](https://gdcvault.com/play/1022297/The-Art-of-First-Person) examines how frequently players see the first-person weapon and its relationship to camera motion. Dead Signal draws the weapon with a separate camera, keeps it low when firing from the hip, and centers the sights during zoom. Reloading tilts the weapon away from the aim point. Shot recoil animates the model and reticle without randomly redirecting the shot.

| Property | AR-30 rifle | P12 pistol | VX-9 SMG | H-6 pump | M10 marksman |
| --- | ---: | ---: | ---: | ---: | ---: |
| Magazine | 30 | 12 | 40 | 6 | 10 |
| Initial spare ammunition | 120 | Unlimited | 160 | 24 | 40 |
| Body damage | 24 | 38 | 18 | 9 × 17 | 84 |
| Minimum interval, rounded to 60 Hz ticks | 0.10 s | 0.233 s | 0.067 s | 0.783 s | 0.50 s |
| Reload setting | 1.55 s | 1.12 s | 1.38 s | 2.25 s | 1.89 s |

The shotgun traces nine pellets separately. Damage per pellet falls with distance beyond 11 world units. Aiming down the sights narrows the spread. Accuracy counts one shot even when several pellets hit. The other weapons each trace a single ray from the center of the camera. A ray–box intersection limits the shot to the nearest obstruction, then ray–sphere tests choose the nearest exposed hit volume. A soldier has a separate head volume and four overlapping torso and leg volumes. A single-projectile head hit deals 90 damage, enough to defeat an uninjured rifleman. Crouching lowers the soldier’s volumes with the rendered pose. Hitting the central region of a drone awards 1.75 times damage and 15 extra points. A slightly generous volume keeps small moving targets hittable. It approximates the drone body, so shots at the ends of rotor blades can miss.

The VX-9 favors rapid fire while the slower M10 offers stronger magnification and high damage per round. The AR-30 offers more sustained damage than the pistol. The pistol spends fewer shots per ordinary kill and keeps the player viable when rifle ammunition runs out. An interrupted reload transfers no rounds. Automatic reload removes the need to watch the counter constantly.

The first-person model moves with ground distance, turn rate, jumps and landings. The support hand follows the magazine during reloads and the pump during cycling. Each rifleman has independent head and weapon pivots. Leg joints bend between hip and boot targets as the soldier moves and crouches. The soldier uses [Mint’s Special Forces Soldier](https://mint.gg/free-3d-models/special-forces-soldier) with a custom 14-bone skeleton. Each vertex is weighted to up to four bones. The uniform tint follows the selected map. The player’s weapon casts shadows on its own components on desktop. A separate shadow light follows the nearest interior, and muzzle flashes briefly light the surroundings.

## Enemy behavior and pacing

The [Level Design Book's enemy design chapter](https://book.leveldesignbook.com/process/combat/enemy) discusses creating different combat roles and mixing them to change the encounter. The [Game Developer April 2010 analysis of classic shooter combat](https://media.gdcvault.com/GD_Mag_Archives/GDM_April_2010.pdf#page=36) also connects differences in movement and weapon behavior to tactical variety. Each type here changes a decision.

| First wave | Role | HP | Behavior and counterplay |
| ---: | --- | ---: | --- |
| 1 | Rifleman | 72 | Alternates between cover and a clear shooting position. Watch for the helmet and muzzle flash, then return fire or flank the position. |
| 1 | Scout | 72 | Approaches, then strafes. Track the core and step aside when the light pulses. |
| 2 | Interceptor | 48 | Closes to about half a scout's firing distance. Prioritize it before zooming in on distant targets. |
| 3 | Armored drone | 165 | Survives sustained fire and launches heavier bolts. Use solid cover when reloading. |
| 5 | Command drone | 740 | Stays high, fires frequently and presents a larger target. Clear nearby escorts before committing to a long burst. |

The ground team evaluates protected positions on all four faces of the arena’s cover. Each candidate needs an obscured hiding spot and a clear line from its firing position. Candidates near another rifleman’s position get a penalty. Low barriers allow vertical peeks and taller obstacles require a step around the end. A shortest-path search around expanded box corners routes runners past intervening cover. A soldier who loses a firing lane, gets flanked or completes two bursts can change position. This logic uses the current player location, so hiding suppresses fire without making the player undetectable.

Soldiers fire three rounds per burst with lateral spread and a short interval between shots. Each round moves at 38 world units per second and checks the intervening path for solid cover. At standard difficulty a rifle hit costs eight health. The player's crouch lowers the camera and the hit volume by 0.72 units. It also reduces speed to 2.5 units per second.

Drones approach, strafe, climb over cover and check sight lines. They aim a bolt at the player's position when firing. A charge light and an audible launch give advance warning. The player can dodge by changing direction after release. A brief damage cooldown limits overlapping hits.

Waves contain 4, 5, 6, 7 and 8 enemies. The first wave has three soldiers and one drone. Each later wave has two drones and the remaining slots are soldiers. Spawns are staggered. Clearing the area removes active bolts, awards 250 points, and provides a five-second break before the next wave with up to 20 health and 45 rifle rounds, 60 SMG rounds, nine shells and 15 marksman rounds restored. The final kill ends the run. Changing difficulty adjusts damage, projectile speed and firing intervals. Local high scores combine difficulties.

## Feedback and accessibility

[Microsoft's guidance on additional sensory channels](https://learn.microsoft.com/en-us/xbox/accessibility/xbox-accessibility-guidelines/103) recommends conveying key events through more than one channel. A shot produces a flash and a sound. Hits add sparks, markers and target health bars. Destruction gives a score notice. Incoming damage produces an audio cue, a red vignette and a directional arc. Supply shapes distinguish crosses from cartridges.

[Microsoft's motion guidance](https://learn.microsoft.com/en-us/xbox/accessibility/xbox-accessibility-guidelines/117) informed the field-of-view control and weapon motion toggle. The settings also expose vertical inversion, sensitivity and volume. The game pauses on focus or pointer-lock loss. Keyboard aim and fire are available. The motion toggle suppresses bob and kick. It leaves reload, zoom, impact flashes and other effects active. The game has no full key remapping or screen reader mode.

## Browser implementation

- [Blood's target guide](https://github.com/anomalyco/blood/blob/dev/docs/targets.md) and [WebAssembly benchmark](https://github.com/anomalyco/blood/blob/dev/bench/wasm/README.md) informed the exported slice interface. Blood owns the simulation. A WebAssembly memory buffer connects it to the JavaScript host. The host supplies controls and camera direction, renders the resulting scene, and plays effects. A local HTML file embeds all required resources.
- [Fix Your Timestep!](https://gafferongames.com/post/fix_your_timestep/) and [MDN's animation frame reference](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame) explain the distinction between simulation time and display refresh. The host accumulates time, advances Blood in 1/60-second steps and caps the catch-up period at 100 ms. Severe frame drops can slow game time.
- [MDN's Pointer Lock guide](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_Lock_API) describes relative mouse movement. Deploy and Resume request it. Dragging and keyboard aim remain available if capture fails. Mouse down and up events track each button independently so aiming and shooting work together.
- [MDN's autoplay guide](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Autoplay) informed the decision to start synthesized Web Audio effects after a user gesture. No background music or network audio is required.

## Evidence and limits

Tests also walk through each of the twelve buildings, check blocked shots against walls and roofs, and track live infantry taking cover and firing inside. The compiled-module tests exercise stationary defeat, automated victory on all three maps, all 15 starting loadouts, cover selection, return fire, crouch protection, head hits, repositioning, jumping, ammunition transfers, switching and supply cooldowns. Browser tests exercise the standalone file in Chrome, including pointer capture, an aimed kill, pause and resume, persisted preferences and emulated touch input. Automated aiming checks correctness. Human playtests would be needed to establish a completion rate or tune the three difficulty presets for a wider audience.

## Mobile input references

[Call of Duty’s mobile controls guide](https://www.callofduty.com/blog/2024/03/call-of-duty-warzone-mobile-complete-control-plus-customization-controller-options) describes touchscreen firing modes, sensitivity settings and HUD customization. Dead Signal lets players tune zoom sensitivity separately and uses a dedicated fire button in every mode. [PUBG Mobile's layout guidance](https://pubgmobile.helpshift.com/hc/en/3-pubg-mobile/faq/280-i-want-to-change-the-location-of-the-control-key/?l=en&s=report-and-ban) informed the editable controls. Dead Signal keeps a local layout for each phone orientation.
