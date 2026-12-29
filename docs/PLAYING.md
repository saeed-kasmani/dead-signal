# Playing Dead Signal

[Back to the project](../README.md) · Developed by Saeed Kasmani

Open the downloaded `index.html`, choose **Map & weapons**, then select **Deploy**. Staying alive through all five waves wins the run. For an easier first attempt, select **Recruit** in **Settings** before deploying.

![Map and starting weapon selection](../loadout.jpg)

Your selection is saved locally when storage is available. All five weapons stay available during each run. Pause and select **Main menu** to start a fresh run on another map.

## Maps and buildings

Each map is 60 × 60 world units and has four numbered, single-story buildings. Walk through an open doorway to enter. Each building has two opposite entrances and a side exit. The radar shows the walls, openings and cover. Soldiers can enter, hide behind equipment and fire through doors. Drones watch the exits from outside.

To reach an interior quickly, start on **Sunfall Ruins** and hold **S** for about two seconds. You’ll back into building 03 facing the courtyard.

| Location | Terrain | Buildings |
| --- | --- | --- |
| Relay Station | A rainy shipping yard with a central barricade and gaps between containers | Control, Workshop, Transit, Power |
| Sunfall Ruins | A sandstone courtyard with parallel walls and a low firing position near the start | Archive, Cistern, Depot, Bazaar |
| Frost Array | A snowbound radar station with staggered cargo lanes and a long central sightline | Weather, Garage, Research, Uplink |

![Fighting from the Transit building in Relay Station](../interior.jpg)

## Surviving the waves

Survive five waves of 21 riflemen and nine drones. Red squares on the radar indicate soldiers and circles indicate drones. Soldiers crouch behind barriers and peek around containers to fire three-round bursts. Aim at an exposed helmet or a drone’s glowing center for extra damage. Hold C behind a low barricade to duck incoming fire. When a drone pulses, move sideways or behind a container. Pick up green crosses for health and gold cartridges for ammunition. Your pistol has unlimited spare magazines.

![Close-up of a rifleman at Relay Station](../soldier.jpg)

## Weapons

| Key | Weapon | Magazine | Starting reserve | When to use it |
| --- | --- | ---: | ---: | --- |
| 1 | AR-30 assault rifle | 30 | 120 | Fire short bursts across the yard. |
| 2 | P12 pistol | 12 | Unlimited | Switch to it when your primary runs dry. |
| 3 | VX-9 submachine gun | 40 | 160 | Track moving targets in short lanes. |
| 4 | H-6 pump shotgun | 6 | 24 | Cover a doorway. Aim to tighten the spread of the nine pellets. |
| 5 | M10 marksman rifle | 10 | 40 | Use the scope for distant targets and exposed helmets. |

An empty magazine triggers a reload if spare rounds remain. Switching weapons interrupts a reload. After clearing a wave, use the five-second break to reload and reposition. The fifth wave includes the command drone.

## Controls

| Action | Desktop input |
| --- | --- |
| Move / sprint / jump | WASD / Shift / Space |
| Crouch | Hold C or the DUCK touch button |
| Look | Mouse or arrow keys |
| Fire | Left mouse button or F |
| Aim down sights | Hold right mouse button |
| Reload | R |
| Rifle / pistol / SMG / pump shotgun / marksman rifle | 1 / 2 / 3 / 4 / 5 |
| Cycle weapons | Q, mouse wheel or SWAP on touch |
| Pause | Escape or P |
| Resume | Select Resume or press P |

Click the game to capture the mouse again if the browser releases it. If capture is unavailable, drag to look or use the keyboard. On a touch screen, move with the left pad and drag on the right to look. Hold **FIRE** to shoot. Tap **ADS** to toggle aiming, **LOAD** to reload and **SWAP** to switch weapons. Landscape orientation is recommended. The settings menu includes Recruit, Standard and Veteran difficulty. Difficulty applies to a new run. High scores and preferences use browser storage when available.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| The browser displays source code | Download the raw HTML file or extract the repository ZIP. Open the saved file in your browser. |
| No 3D view appears | Check that your browser supports WebGL 2 and WebAssembly. If hardware acceleration is disabled, enable it and restart the browser. |
| The mouse leaves the game | Click **Resume** or click the arena to capture the mouse again. Press Escape to release it. |
| No sound | Select **Deploy** to start audio. Check the mute icon and the volume slider in **Settings**. |
| Scores or preferences disappeared | These live in browser storage. Changing the browser, private browsing session or local file location can change what is available. |
