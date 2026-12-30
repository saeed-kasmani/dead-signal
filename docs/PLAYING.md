# Playing Dead Signal

[Back to the project](../README.md) · Developed by Saeed Kasmani

Open the downloaded `index.html`, choose **Map & weapons**, then select **Deploy**. Staying alive through all five waves wins the run. For an easier first attempt, select **Recruit** in **Settings** before deploying.

![Map and starting weapon selection](../loadout.jpg)

Your selection is saved locally when storage is available. All five weapons stay available during each run. Pause and select **Main menu** to start a fresh run on another map.

## Solo campaign

Choose **Campaign** from the main menu. Pick a series, preview the episode goals and tap **Start episode**. Every series starts unlocked. Finish its episodes in order to earn the series completion mark. To change your starting weapon, choose **Map & weapons**, select a weapon, then go back to **Campaign**. Each episode sets its own map and starting wave.

| Series and map | Episode | Goals in order |
| --- | --- | --- |
| Dead Air · Relay Station | 01 First Contact | Eliminate 2 enemies, then reach Building 03. |
| | 02 Power Cycle | Hold Building 02 for 8 seconds, then reach Building 01. |
| | 03 Trace Route | Eliminate 6 enemies, then hold Building 04 for 10 seconds. |
| Dust Trail · Sunfall Ruins | 01 Dead Drop | Reach Building 03, go to Building 02 and hold it for 6 seconds. |
| | 02 Ambush | Clear 2 waves, then reach Building 04. |
| | 03 Cipher Run | Hold Building 01 for 12 seconds, then reach Building 03. |
| Whiteout · Frost Array | 01 Cold Front | Survive for 35 seconds, then reach Building 03. |
| | 02 Chain Reaction | Hold Buildings 02, 04 and 01 in order for 8 seconds each. |
| | 03 Final Signal | Destroy the command drone, then extract at Building 03. |

Follow the turquoise diamond on the radar and in the world. The distance is measured to the center of the numbered building. Move within three meters of that point to reach it. A hold timer counts down only while **IN ZONE** is shown. Stepping out pauses it and returning resumes it.

Pause to check your current objective. After a defeat, **Retry episode** restarts that episode. Completed episodes are saved in this browser on this device when local storage is available. Select a checked episode to replay it. Leaving an unfinished episode resets its objectives.

## Online rooms

**Hosting.** Open the [live game](https://saeed-kasmani.github.io/dead-signal/) and select **Multiplayer**. Choose a call sign and starting weapon. Select **Team Deathmatch**, **Versus** or **Co-op**, pick a map, then choose **Create room**. Use **Copy link** to share the invite privately. If clipboard access is blocked, select and copy the link manually. Start once everyone appears in the roster. The host's difficulty setting applies to co-op.

**Joining.** Open the entire link, including the `#room=` part. Enter a call sign, pick your weapon and press **Join room**. Wait for the host to start. Click the play area to capture the mouse. You can switch weapons during the match.

- **Team Deathmatch** supports 2–8 players. The lobby assigns players to Atlas or Viper, with up to four per team. Check your team before the host starts. The first team to 30 kills wins. Friendly fire is off. Teammates have cyan armbands and name tags. Opponents have red armbands. Respawns take three seconds. The round stops if one team empties.
- **Versus** supports 2–4 players and is a free-for-all. Get 10 kills to win. Red diamonds on the radar mark opponents. A kill earns one point regardless of weapon. You return after three seconds.
- **Co-op** supports 2–4 players and has five shared waves. Look for teammates' names, cyan armbands and cyan radar diamonds. Health and ammo belong to individual players, supplies are shared, and friendly fire is off. You respawn after five seconds if someone survives. The round ends if the whole squad falls.
- **All online modes** give two seconds of protection on spawn. Esc or P opens your menu while the match continues. Select **Resume** to get back in. Online scores are separate from solo records.
- **Rematches** use the same lobby. The host can change the map or mode between matches. New players can join while the lobby is open. If only the host remains, the game returns to the lobby. Closing the host tab ends the room.

### Voice and scoreboard

Select **Join voice** in the lobby or pause menu and allow microphone access. Voice is off by default. Team Deathmatch connects opted-in teammates only. In Versus and Co-op everyone who joins voice can hear each other. The status shows the channel, microphone state and number connected including you. Press **V** or use the mic button to mute your outgoing audio while continuing to listen. The speaker icon controls playback. Use **Leave voice** to release your microphone.

Voice can stay live while paused and between rounds. Leaving the room, changing modes or being moved to a different team disconnects voice. Join again to speak in the new channel. If voice is unavailable, try the HTTPS game link and check the browser's site permissions. You can play without a microphone.

Hold **Tab** during play or tap **Scores** on touch devices. The scoreboard shows kills, deaths and assists, sorted by kills, then assists and fewer deaths. You earn an assist when another player finishes an opponent you damaged within the previous eight seconds. An enemy life can earn you one assist. Your stats persist through respawns and reset each match. The final scoreboard is in the lobby.

Eliminating a soldier or opposing player produces a brief red splash at the impact. To disable splashes, droplets and ground marks locally, open **Settings** and uncheck **Blood effects**. This leaves damage and scoring unchanged.

### Connection help and privacy

Keep the host tab in the foreground. A hidden tab can slow or freeze the simulation. If a room is unavailable, check that the host still has the lobby open, there is a free slot for the selected mode, and everyone has refreshed to the latest version. A full or active room will decline new players. If a connection times out, try another network that allows WebRTC. Some managed networks block it.

Invite links grant access to anyone who has them. Direct connections can reveal network addresses to other players. PeerJS Cloud helps browsers find each other, and WebRTC may use a relay. Play with people you trust. For a fresh link, close the room and create another. No multiplayer connection is needed for solo play.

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
| Crouch | Hold C |
| Look | Mouse or arrow keys |
| Fire | Left mouse button or F |
| Aim down sights | Hold right mouse button |
| Reload | R |
| Rifle / pistol / SMG / pump shotgun / marksman rifle | 1 / 2 / 3 / 4 / 5 |
| Cycle weapons | Q, mouse wheel or SWAP on touch |
| Pause | Escape or P |
| Resume | Select Resume or press P |

Click the game to capture the mouse again if the browser releases it. If capture is unavailable, drag to look or use the keyboard. The settings menu includes Recruit, Standard and Veteran difficulty. Difficulty applies to a new run. High scores and preferences use browser storage when available.

## Phone controls

For two-thumb play, start in landscape. Drag the right **MOVE** pad or press and drag on the right third of the screen to start a joystick at your thumb. Push all the way forward to sprint. Drag on the left to look around. A quick swipe turns faster than small adjustments. Hold and drag either **FIRE** button to aim while shooting. The two buttons share one weapon. If you press both, firing continues until you release both. Tap **ADS** to zoom and drag it to steer. Tap **DUCK** to crouch or stand. **JUMP** also exits crouch.

Under **Controls**, adjust **ADS speed** for fine aim or disable sprint at full push. In every mode, tap **FIRE** for a single shot or hold it to keep shooting. Aiming alone never fires a shot.

### Gyroscope and aim assist

Open **Settings** from the main menu or tap **II → Settings** while playing. The browser saves these choices locally.

- **Gyroscope aim** starts off. Enable it and allow motion access if prompted. Swipe to turn, then tilt your phone for small corrections. Start with **Gyro sensitivity** at 100%. Lower it if your aim feels shaky or increase it to turn farther with less movement. The range is 10–300%. **Invert Y axis** also affects tilt.
- **Aim assist** starts on for phones in every mode, including Versus and Team Deathmatch. It slows aim over an exposed enemy and nudges small misses toward a visible target while you touch the screen or tilt. It ignores teammates and spawn-protected players. Adjust **Assist strength** from 5–100% or switch aim assist off entirely.
- If the sensor is unavailable, open the [HTTPS game link](https://saeed-kasmani.github.io/dead-signal/) in a browser with motion access. Check site permissions and toggle gyroscope aim off and on again. Touch aiming still works without a sensor.

### Save your layout

1. Select **Controls → Edit layout** or **Settings → Edit layout**. You can also open these menus after tapping **II** in a match. Online matches continue while you edit.
2. Drag a button to reposition it. **Fire 1** and **Fire 2** each have their own position and diameter. Select any button or use the menu to choose one, then move the slider to change its diameter. The dashed controls are for online scores and voice. Move the toolbar with the double arrow if it covers a target.
3. Use **Flip sides** to mirror the main controls and movement area. **Reset** restores the current orientation's defaults. **Cancel** discards pending changes.
4. Tap **Save layout**. Portrait and landscape layouts are stored separately in this browser on this device. If storage is blocked, the changes last for this session.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| The browser displays source code | Download the raw HTML file or extract the repository ZIP. Open the saved file in your browser. |
| No 3D view appears | Check that your browser supports WebGL 2 and WebAssembly. If hardware acceleration is disabled, enable it and restart the browser. |
| The mouse leaves the game | Click **Resume** or click the arena to capture the mouse again. Press Escape to release it. |
| No sound | Select **Deploy** to start audio. Check the mute icon and the volume slider in **Settings**. |
| Scores or preferences disappeared | These live in browser storage. Changing the browser, private browsing session or local file location can change what is available. |
