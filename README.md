# Dead Signal

**[Play Dead Signal in your browser](https://saeed-kasmani.github.io/dead-signal/)**

**Developed by [Saeed Kasmani](https://github.com/saeed-kasmani)** · Version 1.3.0

Dead Signal is a single-player survival shooter that runs offline in a browser. Fight through five waves of riflemen and drones, move between the yard and the buildings, and take down the command drone in the final wave.

![First-person firefight in the rain at Relay Station](gameplay.jpg)

## Play online

Open the [live game](https://saeed-kasmani.github.io/dead-signal/), choose **Map & weapons**, and press **Deploy**. No sign-in or installation is required.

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
```

The browser test requires Google Chrome. After editing Blood source, use `npm run compile` in place of `npm run build`. See the [toolchain instructions](docs/DEVELOPMENT.md#build-and-test) for details.
