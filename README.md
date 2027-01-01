# Dead Signal

**[Play Dead Signal in your browser](https://saeed-kasmani.github.io/dead-signal/)**

**Developed by [Saeed Kasmani](https://github.com/saeed-kasmani)** · Version 2.5.0

Dead Signal is a browser FPS with offline solo play and **online rooms for up to eight players**. Play team deathmatch with friends, challenge each other in a free-for-all or defend the district against riflemen and drones.

![First-person firefight in the rain at Relay Station](gameplay.jpg)

## Campaign · Solo or 2–4 friends

Start **Campaign → Dead Air → First Contact**. Ada, an ambulance dispatcher, is the only person getting through a citywide radio blackout. Trace her call from Relay Ward through the East Loop to Mercy Hill. In **Power Cycle**, follow the missing utility crew through the substations and restart a mill generator before the hospital loses power.

Each of the **45 episodes** has its own three-act story, 18 stages and 72 objectives. Select **Route** to preview the district, conditions and assignments for each act. The campaign has 135 named districts built with nine regional environments. The 810 stages each have a distinct combination of objectives. They share gameplay mechanics and scenery assets. Complete all five episodes of a series to unlock the next one. See the [stage guide](docs/PLAYING.md#stage-guide) and [45 episode routes](docs/PLAYING.md#episode-routes).

Guards can fake a peek, switch firing positions, move sideways in the open or hold back under fire. Watch for changes in visibility, camera coverage and how far gunshots carry. An alarm at a quiet crossing plays out differently from one at a fortified gate.

**Pause → Save game** records your position, health, ammo, threats and objective progress. Open **Campaign → Continue game** on the same browser and device. Solo play also saves at checkpoints. In co-op the host keeps a separate squad save. [How to save and resume](docs/PLAYING.md#save-and-resume)

Choose **Recruit**, **Standard** or **Veteran**, then equip a field kit. Use **G** or **KIT** to mark nearby contacts, interrupt surveillance or supply your team. Each stage starts with 28–36 soldiers. Avoid cameras or shoot them before they call reinforcements. Follow the arrows upstairs and watch for the yellow X marking breakable side entrances.

Select **Start episode** to play alone. To play with friends, choose **Host co-op → Create room → Copy link**. Send the link to your squad, wait for them to join and press **Start match**. You can split up to activate pressure pads or cover the teammate carrying the case. Everyone must reach the final extraction gate together. Each player saves the completed episode locally. See the [episode guide](docs/PLAYING.md#campaign).

## Play with friends

1. Open [Dead Signal](https://saeed-kasmani.github.io/dead-signal/) and choose **Multiplayer**.
2. Choose your call sign, weapon, mode and map, then select **Create room**.
3. Click **Copy link** and send it privately to friends. Each friend opens the link and selects **Join room**.
4. Wait for their call signs to appear, then select **Start match**. Click inside the game to aim.

| Mode | Objective | Respawn |
| --- | --- | --- |
| Team Deathmatch · 2–8 players | First team to 30 kills wins | 3 seconds |
| Versus · 2–4 players | First player to 10 kills wins | 3 seconds |
| Campaign co-op · 2–4 players | Complete the route and extract together | 5 seconds if a teammate survives |
| Co-op survival · 2–4 players | Clear five waves together, with friendly fire off | 5 seconds if a teammate survives |

**Voice and scores.** Choose **Join voice** in the lobby to use your microphone. Team Deathmatch routes voice to teammates, while Versus and Co-op use room voice. Press **V** to mute or unmute your mic. Hold **Tab** or tap **Scores** to see kills, deaths and assists.

The host runs the match and must keep the game tab active. Rooms use WebRTC and require internet access. Share links only with trusted friends. See the [multiplayer guide](docs/PLAYING.md#online-rooms) for connection help, privacy details and rematches.

For five-wave survival, choose **Map & weapons** and press **Survival**. No sign-in is required.

## Driving

A **Sport GT** and a **6×6 cargo truck** are available on every campaign stage and survival map, solo or in co-op. Look for turquoise vehicle markers on the radar. Walk up to a parked vehicle and press **E** or tap **Drive**. Other parked cars and trucks along campaign routes work too.

Use **W/S** to accelerate or reverse, **A/D** to steer and **Space** to brake. On a phone, use the movement stick and hold either **BRAKE** button. Press **E** or tap **Exit** to park and get out. See the [driving guide](docs/PLAYING.md#driving) for co-op and checkpoint details.

## Playing on a phone

Play vertically or horizontally. **Settings → Screen orientation** offers **Auto rotate** (default), **Horizontal** and **Vertical**. If the browser cannot rotate automatically, turn the phone or choose the current view on the prompt. Online matches continue during the prompt.

The smaller, translucent buttons leave more of the scene visible. Shoot with either thumb. Open **Controls → Edit layout** and select **Fire 1** or **Fire 2** to move and resize each button independently. **Flip sides** mirrors the main controls. Save a separate layout for each orientation on your device.

By default, push the right stick forward to sprint and drag on the left to aim. In **Settings**, turn on **Gyroscope aim** and allow motion access to fine-tune aim by tilting your phone. Adjust **Gyro sensitivity** and **Assist strength** separately. Phone aim assist works in every mode. Press **FIRE** to shoot, or hold it for sustained fire. See the [phone guide](docs/PLAYING.md#phone-controls).

Open **Settings → Graphics** from the main or pause menu. Phones start on **Medium at 60 FPS**. For lower GPU load, try **Low at 30 FPS**. You can change the shadow quality, resolution and frame limit independently, then tap **Save graphics**. See the [graphics guide](docs/PLAYING.md#graphics) for all four presets and their defaults.

## Play offline

1. Download the [standalone game](https://github.com/saeed-kasmani/dead-signal/raw/refs/heads/main/index.html) or choose **Code → Download ZIP** and extract the archive.
2. Open `index.html` in a browser with WebGL 2 and WebAssembly support. Chrome is the tested desktop browser.
3. Select **Map & weapons**, pick your loadout and press **Survival**.

The HTML file contains the game, artwork, models, fonts, sound effects and compiled simulation. You can copy it to another computer and play without installing dependencies or starting a server.

| Move | Aim | Fire | Reload | Crouch | Switch weapon | Pause |
| --- | --- | --- | --- | --- | --- | --- |
| WASD | Right mouse | Left mouse | R | C | 1–5 or wheel | Esc |

## Inside the game

- **Nine regional environments** include a container port, steelworks, jungle laboratory, neon transit hub, mountain dishes and canyon vault. Survival and competitive matches use the original three maps.
- **Four numbered buildings per campaign stage** have stairs, two playable floors, cover and multiple entrances. Soldiers move between firing positions, duck behind equipment and follow you inside.
- **Five weapons** range from a pistol and submachine gun to a pump shotgun and a scoped marksman rifle.
- **Animated soldiers** have fitted faces and articulated movement, with foot planting, recoil, landing and reload animations. Soldier kills produce a brief blood splash, droplets and ground marks. Turn off **Blood effects** in Settings to hide them.
- **Three difficulty settings**, mouse and keyboard input, touch controls and local high scores let you tailor a run.

![Fighting from cover inside the Transit building](interior.jpg)

## Documentation

| Guide | Contents |
| --- | --- |
| [Player guide](docs/PLAYING.md) | Controls, maps, weapons, tactics and troubleshooting |
| [Developer guide](docs/DEVELOPMENT.md) | Architecture, source files, building, testing and modifying the game |
| [Research and game design](RESEARCH.md) | Design references, gameplay decisions, weapon stats and AI behavior |
| [Tactical design research](docs/TACTICS.md) | Reconnaissance, counterplay, breakable entrances, difficulty and mission pacing |
| [Third-party credits](licenses/) | Software and font licenses, environment textures and soldier model |

## Build from source

[Blood](https://github.com/anomalyco/blood) runs the game simulation through WebAssembly, including infantry decisions, mission rules, movement, weapons, multiplayer combat and adaptive resolution. JavaScript handles browser input, Three.js rendering and Web Audio. To rebuild the browser game with the supplied WebAssembly module, use Node.js 22 and run these commands from the repository root.

```sh
npm ci
npm run build
npm test
npm run test:browser
npm run test:touch
npm run test:gyro
npm run test:graphics
npm run test:vehicles
npm run test:campaign
npm run test:render
npm run test:coop
```

The browser tests require Google Chrome. The co-op test uses a live WebRTC room and requires internet access. Run `npm run test:multiplayer` separately with an internet connection to exercise a real room. Run `TDM=1 npm run test:multiplayer` to exercise eight players and synthetic microphone streams. After editing Blood source, use `npm run compile` in place of `npm run build`. See the [toolchain instructions](docs/DEVELOPMENT.md#build-and-test) for details.
