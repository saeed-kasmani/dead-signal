# Development guide

[Back to the project](../README.md) · Developed by Saeed Kasmani

## How a frame works

1. The browser host reads mouse, keyboard and touch input. It translates player aim into a direction vector and writes control values into a shared buffer.
2. The host advances the Blood simulation at 60 ticks per second. Each tick handles movement, collisions, weapons, AI, projectiles, supplies and wave progression.
3. Three.js draws the arena and characters, then renders the first-person weapon through a separate camera. A 2D canvas draws the radar, sights and other indicators.
4. Web Audio generates effects for shots, impacts, footsteps and weather. The game stores settings and the high score under `dead-signal.v1` in local browser storage.

### State shared with Blood

The browser allocates `STATE_SIZE` double-precision values in WebAssembly memory. The exported `step` function receives the buffer address, element count and initialization flag. On a new run the host clears the buffer, writes the selected map, weapon, difficulty and aim, then calls `step` with the flag set to 1. Normal ticks use 0.

[layout.mjs](../layout.mjs) reads numeric offsets from [layout.blood](../arena/layout.blood). The bundler injects them as `STATE_OFFSETS`. Keep these constants as numeric literals and check the size and location of adjacent regions when adding state. Recompile the WebAssembly and rebuild the HTML together after layout changes.

### Rendering and infantry decisions

[decisions.blood](../arena/decisions.blood) maintains a random stream for each soldier on the host. A run starts with a fresh seed. Checkpoints include the streams, movement biases and search sides. Initiative, exposure, firing windows and retreat choices change at decision points. [infantry.blood](../arena/infantry.blood) checks cover and paths before moving. Guests use the replicated poses and positions.

[performance.blood](../arena/performance.blood) schedules frames via step flag 4. After processing fixed simulation ticks, the browser passes the display interval in `FRAME_TIME`. Blood keeps fractional time between callbacks for limits such as 45 FPS on a 60 Hz screen. A zero `DRAW_DT` skips the world and HUD draw. The simulation and network continue independently. With adaptive resolution enabled, Blood measures sustained load relative to the lower of 60 FPS and the selected cap, ignores long stalls and waits for three good sampling windows before increasing the scale.

[graphics.js](../src/graphics.js) validates preferences under `dead-signal.v1` and calculates the drawing buffer size for the preview and the renderer. [scene.js](../src/scene.js) applies saved settings on start or resume, releases superseded shadow targets and updates accessory distance, weather density and shadow refresh intervals. Graphics preferences stay local to the browser.

Run `npm run test:render` to count Three.js draw calls, triangles and world pixels per frame across two episodes, two viewpoints and two viewport profiles. The test averages 12 simulated frames after a warm-up. Compare runs with the same camera, simulation and scene. These counters describe submitted geometry and draw workload. They do not measure device power or frame rate.

### Vehicles

[vehicles.blood](../arena/vehicles.blood) places two vehicles in ground cover slots 196 and 197 and registers other vehicles by their prop types. A seat records a cover index. At 60 Hz the controller integrates signed velocity and a normalized heading, updates the vehicle footprint and driver position, and checks ground solids, people and boundaries. The vehicle footprint is an axis-aligned bounding box, so diagonal clearances are conservative. Input selection 6 requests entry or exit. Only the host grants seats. Guests can predict steering and speed after confirmation.

[motor.js](../src/motor.js) shares the same vehicle format between saves and room snapshots. Eight seat indices precede records for vehicles that have been used. Each record contains a cover index, position, heading vector, speed, steering and signed travel. On restore, rebuild collision dimensions and reassign the seats of returning squad members. [vehicles.js](../src/vehicles.js) builds shared Three.js models, renders distant vehicles with one mesh each and shortens the chase camera arm near tall obstacles.

### Multiplayer

[src/rooms.js](../src/rooms.js) opens a [PeerJS](https://peerjs.com/docs/) connection when the user creates or joins a room. The invite fragment contains a random 128-bit identifier. GitHub Pages serves the same static HTML for every room. The browser uses PeerJS Cloud for signaling and the library's default ICE configuration for WebRTC connectivity. A host accepts up to seven guest data channels for Team Deathmatch or three for Versus and Co-op. There is no persistent room service, account system or host migration.

[arena/multiplayer.blood](../arena/multiplayer.blood) switches between eight player records so each uses the existing movement, hitscan and inventory code. The host runs a single world clock, handles shared pickups and resolves damage. Versus uses player hit volumes and the same solid geometry as solo. Co-op chooses a living target for each enemy and checks projectiles against all living players. A match ends at 30 team kills, the tenth versus kill, successful extraction, the final survival wave or a squad wipe.

In Team Deathmatch the host assigns alternating team slots and distinct spawn lanes on opposite sides of the map. Friendly players are excluded from hit tests. The host keeps team totals independently of connected players and tracks each attacker's last hit per target. A kill awards assists for hits in the previous eight seconds and clears that target's history. [scoreboard.js](../src/scoreboard.js) ranks the replicated player counters. The renderer uses separate scratch space for eight avatar poses.

[voice.js](../src/voice.js) requests an audio track on an explicit click. The host sends each player the opted-in peer IDs for their channel. The lower slot calls each higher slot through PeerJS media connections. Incoming calls are checked against channel membership. Mute disables the audio track. Leaving voice stops it and tears down the media calls. The game does not record audio.

[faces.js](../src/faces.js) builds a three-dimensional face from curved cross sections, shapes the features and maps one of four original face textures. [infantry.js](../src/infantry.js) drives foot placement and upper-body poses. [impacts.js](../src/impacts.js) uses two bounded instanced mesh pools for droplets and surface marks. A third pool of eight depth-tested sprites shares one procedural spray texture. A lethal hit starts a burst immediately. Tracking soldier deaths also catches multiple shotgun victims or a kill skipped between network snapshots. These cosmetic effects run locally.

[src/network.js](../src/network.js) packs dynamic regions into Float32 snapshots every third host tick and at match end. Guests send controls and a sequence number. The host normalizes aim, bounds movement, validates weapon choices and stops stale inputs after 500 ms. Guests use step flag 2 to predict only movement and replay up to 12 unacknowledged ticks after a correction. Hits, scores and inventory remain host decisions. The host can modify their own game, so rooms are designed for trusted friends.

### Campaign

[missions.js](../src/missions.js) groups 45 episodes into nine series. [stories.js](../src/stories.js) contains one story per episode, in campaign order. Each act names its region, condition and district followed by a dispatch and six stage records. For example, in `8TTAER`, site 8 is the listening post, T is the main story action and TAER specifies a quiet tap, a pickup, a camera and an upstairs search. [assignments.js](../src/assignments.js) defines the full alphabet, floor, timer and sector rules. Each stage has four objectives. The last order of stage 18 is always extraction. [orders.blood](../arena/orders.blood) resolves markers and evaluates the orders. [operations.js](../src/operations.js) supplies HUD instructions and restores v2.2 routes for existing checkpoints. Keep the original 33 completion IDs stable and append new `saveId` values. [campaign.js](../src/campaign.js) maps them to menu positions and enforces the series prerequisites for solo and hosting. Each participant stores earned credit under `dead-signal.campaign.v1`.

Before initialization, [world.js](../src/world.js) builds street plans, props, guard posts and camera coordinates from the map and route number. Route values starting at 1000 encode the episode and stage. [district-art.js](../src/district-art.js) selects the skyline, lighting accents and district signs. [landmarks.js](../src/landmarks.js) renders reserved structures, overhead spans, tracks and lighting. [equipment.js](../src/equipment.js) renders the current task objects. [route.js](../src/route.js) follows moving targets and switches floors when needed. The host and guests rebuild these static records. [maps.blood](../arena/maps.blood) builds the playable facilities. Ground collision records 0–3 hold destructible panels and 56–195 hold district scenery. The ground grid is 145 × 481 cells. [levels.blood](../arena/levels.blood) evaluates stairs, landings and upper cover. [route.js](../src/route.js) supplies the radar and [ground trail](../src/trail.js), including the correct stair approach. Rebuild the route after a panel breaks.

[campaign.blood](../arena/campaign.blood) handles sight, investigation, camera sweeps, reinforcements and objectives. [tools.blood](../arena/tools.blood) implements radar marks, kit cooldowns and shared breaches. Guests send a kit request alongside controls. The host runs timers, checks hits and transmits changed cover, cameras, marks and squad state in snapshots. [orders.blood](../arena/orders.blood) checks the current task on the host, including proximity, floor, aim, clear sight, switch hits, deadlines, carrier identity and pressure plates. The host replicates the objective value, deadline, pads, chosen entrance, carrier and blast state. Boarding, rendezvous and extraction need all active players together. A new stage begins via a reliable start message. Room IDs use the versioned prefix `dead-signal-25-`.

[checkpoints.js](../src/checkpoints.js) stores selected dynamic ranges of WebAssembly memory, including the four breakable entrances. Restore after map initialization. Solo keys use `dead-signal.operation.v21.<id>`. Hosts store stage numbers under `dead-signal.squad.v21.<id>` and mid-stage data under that key plus `.save`. Rejoin by matching names against current slots. Never restore old peer connections or sequence numbers. The save envelope includes a version and retains the existing keys. A v2.1 save has one fewer dynamic range. The reader supplies the missing defaults and marks that stage as legacy. The value 22 selects a saved v2.2 stage. On the next stage transition the new itinerary takes over. The room start message conveys this flag to guests. Reassign carrier ownership and equipment timers when matching the new roster.

[landscape-mode.js](../src/landscape-mode.js) stores orientation under `dead-signal.orientation.v1`. Automatic rotation follows the viewport. A fixed preference requests the chosen orientation and offers a fallback.

### Touch input

[src/touch.js](../src/touch.js) resolves the same control positions for editing, drawing and touch input. The `dead-signal.touch.v1` storage key holds separate portrait and landscape overrides, with normalized centers and radii in CSS pixels. Game preferences such as sprint and ADS sensitivity remain under `dead-signal.v1`.

In every mode, step flag 3 invokes [arena/touch.blood](../arena/touch.blood). A zero-damage ray checks normal shot geometry without changing ammo, hits or the world clock. Visible targets in a five-degree cone can guide touch aim. The same opponent checks filter both live fire and assist. The two phone buttons have distinct layout keys, `FIRE` and `FIRE2`, and share the same firing action. Releasing a pointer checks for another held trigger. Only explicit fire inputs set the trigger. Aim assist and gyroscope input control the view direction.

[gyro.js](../src/gyro.js) listens for device motion after opt-in. On browsers that require [motion permission](https://developer.mozilla.org/en-US/docs/Web/API/DeviceMotionEvent/requestPermission_static), it requests access on a user gesture. The handler converts [rotation rates](https://www.w3.org/TR/orientation-event/) into screen-relative angles, filters small movements and skips stale samples. Only the resulting aim direction travels over the network.

## Source map

- [FPS research and design](../RESEARCH.md) covers source material, gameplay choices, tradeoffs and validation.
- [arena/sim.blood](../arena/sim.blood) runs movement, collisions, hit detection, damage, drones, projectiles, pickups, waves, scoring and end states.
- [arena/maps.blood](../arena/maps.blood) defines the additional cover layouts for navigation, rendering and hit detection.
- [arena/armory.blood](../arena/armory.blood) handles switching, ammunition, reloads, rate of fire and pellet spread.
- [arena/infantry.blood](../arena/infantry.blood) handles post selection, pathfinding, stance changes, line of sight, bursts and repositioning.
- [arena/layout.blood](../arena/layout.blood) defines the memory offsets. The build reads them into the browser and test code.
- [src/district.js](../src/district.js) renders the enterable buildings, indoor lighting and weather masking. [src/infantry.js](../src/infantry.js) binds the [CC0 soldier model](../licenses/Operator.txt) to the animated skeleton.
- [src](../src) holds the browser host, Three.js scene, HUD, menus and synthesized sound effects.
- [assets](../assets) includes the original generated title artwork and compiled WebAssembly. The sky and surface textures are credited in [Poly Haven credits](../licenses/PolyHaven.txt). Desktop rendering includes reflected scenery on wet ground. Touch devices skip the extra reflection pass. The output also embeds the [license notices](../licenses).

## Build and test

The tested environment used Node 22, Blood 0.0.25, Apple Clang 21 and LLD 21. The Blood compiler is pre-alpha. Use the same version for reproducible source builds. The desktop Chrome test needs Google Chrome installed.

```sh
npm ci
npm run build
npm test
npm run test:browser
```

The standard build reuses the included Wasm binary. After changing Blood source, run the following instead.

```sh
npm run compile
npm test
npm run test:browser
```

The compile script checks, lints, builds the Blood module and bundles the HTML. It detects the project-local compiler and linker in the original workspace. In a fresh checkout install [Blood](https://github.com/anomalyco/blood) and a matching WebAssembly-capable Clang and wasm-ld. Put them on PATH or set BLOOD_BIN, BLOOD_CC and BLOOD_WASM_LD. The underlying compile command runs from the arena directory.

```sh
blood build --emit cdylib --target wasm32 arena.step -o ../assets/arena.wasm
```

## Making changes

| Change | Files and checks |
| --- | --- |
| Adjust weapon balance | Edit damage, intervals, magazine sizes and reload times in `arena/armory.blood`. Match the HUD values in `src/catalog.js` and update inventory assertions in `test.mjs`. |
| Move a building or change cover | Edit the collision records in `arena/maps.blood`. Inspect the result in `src/district.js` and check the aligned doorways, overhead slabs and radar. |
| Change the main menu | Edit `src/menu.html` and `src/style.css`. Run `npm run build` and check both desktop and mobile layouts. |
| Replace art or models | Update the import in `src/` and the credits in `licenses/`. Refresh the corresponding preview images in `assets/`. The soldier rig depends on the source mesh’s proportions and rest pose. |

## Verification and distribution

- `npm test` runs the compiled simulation directly. It checks all three maps, 15 starting loadouts, 12 interiors, combat, pickups, navigation and win and loss conditions.
- `npm run test:browser` opens the standalone file in Chrome using Playwright. It checks for network requests and browser errors, then exercises settings, deployment, aiming, shooting, pausing, map changes and emulated touch controls.
- `npm run test:campaign` checks 810 layouts across 45 episodes, verifies 810 distinct objective sequences, 135 districts and 45 endings, walks routes with the WebAssembly collision solver, exercises timed retries, case recovery and switch hits, checks patrol movement, local engagement and co-op respawn positions, then uses a mobile Chrome fixture to test pause, failure, retry, unlocking, persistence and returning to survival. Set `GAME_URL` to exercise the published menu.
- `npm run test:vehicles` checks vehicle placement, physics, collision, safe exits, touch steering, braking and checkpoint restoration. Set `GAME_URL` for live browser checks. The co-op suite also checks guest driving, exclusive seats and vehicle restoration.
- `npm run test:graphics` checks mobile presets, overrides, persistence, rotation, pixel dimensions and shadow passes in Chrome. Set `GAME_URL` to check a deployed build.
- `npm run test:gyro` uses synthetic phone motion to check permissions, saved settings, sensitivity, rotation, pausing and disabling input. `MOBILE=1 npm run test:multiplayer` checks assisted aiming in a real room. Add `TDM=1` for the eight-player version.
- `npm run test:touch` checks editing, persistence across reloads, cancellation, orientation changes, multitouch sprinting and shooting in mobile Chrome emulation. Set `GAME_URL` to test a published build.
- `npm run test:coop` tests shared objectives, guest kit use, host saves, restoration, extraction, progression, rematches and squad defeat across two Chrome contexts using real signaling. Add `MOBILE=1` to exercise the touch interface.
- `npm run test:multiplayer` serves the built HTML on loopback and uses separate Chrome contexts and real PeerJS signaling. It tests joining, shooting, scoring, leaving, switching to co-op, teammate movement and host shutdown. Set `FULL_ROOM=1` to check four players and rejection of a fifth. Set `TDM=1` to check eight independent players, overflow, scoring and microphone controls. Chrome supplies synthetic audio for this test. Set `GAME_URL=https://saeed-kasmani.github.io/dead-signal/` to check the published site.
- To distribute a playable build, copy only `index.html`. The build includes all referenced assets and third-party notices. For source distribution, keep the lockfile, assets, licenses and compiled module together.

## Common build problems

If `npm run compile` cannot find a tool, verify the Blood executable and the WebAssembly linker paths. For browser-only changes, use `npm run build` with the included `assets/arena.wasm`. If the browser test cannot launch, install Google Chrome or adjust the channel in [browser-test.mjs](../browser-test.mjs) for your local test environment.
