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
- To distribute a playable build, copy only `index.html`. The build includes all referenced assets and third-party notices. For source distribution, keep the lockfile, assets, licenses and compiled module together.

## Common build problems

If `npm run compile` cannot find a tool, verify the Blood executable and the WebAssembly linker paths. For browser-only changes, use `npm run build` with the included `assets/arena.wasm`. If the browser test cannot launch, install Google Chrome or adjust the channel in [browser-test.mjs](../browser-test.mjs) for your local test environment.
