# Dead Signal

**[Play Dead Signal in your browser](https://saeed-kasmani.github.io/dead-signal/)**

**Developed by [Saeed Kasmani](https://github.com/saeed-kasmani)** · Version 1.8.0

Dead Signal is a browser FPS with offline solo play and **online rooms for up to eight players**. Play team deathmatch with friends, challenge each other in a free-for-all or defend the district against riflemen and drones.

![First-person firefight in the rain at Relay Station](gameplay.jpg)

## Solo campaign

Select **Campaign** to play nine episodes across three series. Restore the relay in **Dead Air**, recover the cipher in **Dust Trail** and destroy the command drone in **Whiteout**. Each series has its own map. Start any series and finish its objectives to unlock the next episode. Completed episodes are saved locally and can be replayed. See the [episode guide](docs/PLAYING.md#solo-campaign).

## Play with friends

1. Open [Dead Signal](https://saeed-kasmani.github.io/dead-signal/) and choose **Multiplayer**.
2. Choose your call sign, weapon, mode and map, then select **Create room**.
3. Click **Copy link** and send it privately to friends. Each friend opens the link and selects **Join room**.
4. Wait for their call signs to appear, then select **Start match**. Click inside the game to aim.

| Mode | Objective | Respawn |
| --- | --- | --- |
| Team Deathmatch · 2–8 players | First team to 30 kills wins | 3 seconds |
| Versus · 2–4 players | First player to 10 kills wins | 3 seconds |
| Co-op · 2–4 players | Clear five waves together, with friendly fire off | 5 seconds if a teammate survives |

**Voice and scores.** Choose **Join voice** in the lobby to use your microphone. Team Deathmatch routes voice to teammates, while Versus and Co-op use room voice. Press **V** to mute or unmute your mic. Hold **Tab** or tap **Scores** to see kills, deaths and assists.

The host runs the match and must keep the game tab active. Rooms use WebRTC and require internet access. Share links only with trusted friends. See the [multiplayer guide](docs/PLAYING.md#online-rooms) for connection help, privacy details and rematches.

For five-wave survival, choose **Map & weapons** and press **Deploy**. No sign-in is required.

## Playing on a phone

Shoot with either thumb. Open **Controls → Edit layout** and select **Fire 1** or **Fire 2** to move and resize each button independently. **Flip sides** mirrors the main controls. Save a separate layout for each orientation on your device.

By default, push the right stick forward to sprint and drag on the left to aim. In **Settings**, turn on **Gyroscope aim** and allow motion access to fine-tune aim by tilting your phone. Adjust **Gyro sensitivity** and **Assist strength** separately. Phone aim assist works in every mode. Press **FIRE** to shoot, or hold it for sustained fire. See the [phone guide](docs/PLAYING.md#phone-controls).

## Play offline

1. Download the [standalone game](https://github.com/saeed-kasmani/dead-signal/raw/refs/heads/main/index.html) or choose **Code → Download ZIP** and extract the archive.
2. Open `index.html` in a browser with WebGL 2 and WebAssembly support. Chrome is the tested desktop browser.
3. Select **Map & weapons**, pick your loadout and press **Deploy**.

The HTML file contains the game, artwork, models, fonts, sound effects and compiled simulation. You can copy it to another computer and play without installing dependencies or starting a server.

| Move | Aim | Fire | Reload | Crouch | Switch weapon | Pause |
| --- | --- | --- | --- | --- | --- | --- |
| WASD | Right mouse | Left mouse | R | C | 1–5 or wheel | Esc |

## Inside the game

- **Three maps** span a rainy industrial yard, sandstone ruins at dusk and a snowbound radar base.
- **Twelve enterable buildings** offer multiple exits and indoor cover. Soldiers move between firing positions, duck behind equipment and follow you inside.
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
| [Third-party credits](licenses/) | Software and font licenses, environment textures and soldier model |

## Build from source

[Blood](https://github.com/anomalyco/blood) runs the simulation through WebAssembly. JavaScript handles browser input, Three.js rendering and Web Audio. To rebuild the browser game with the supplied WebAssembly module, use Node.js 22 and run these commands from the repository root.

```sh
npm ci
npm run build
npm test
npm run test:browser
npm run test:touch
npm run test:gyro
npm run test:campaign
```

The browser tests require Google Chrome. Run `npm run test:multiplayer` separately with an internet connection to exercise a real room. Run `TDM=1 npm run test:multiplayer` to exercise eight players and synthetic microphone streams. After editing Blood source, use `npm run compile` in place of `npm run build`. See the [toolchain instructions](docs/DEVELOPMENT.md#build-and-test) for details.
