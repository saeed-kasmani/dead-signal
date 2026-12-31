# Tactical design research for Dead Signal

[Play the campaign](https://saeed-kasmani.github.io/dead-signal/) · [Player guide](PLAYING.md) · Developed by Saeed Kasmani

## Research scope

This review draws on official Rainbow Six Siege design articles, launch guides, an update to team communication and the Siege X showcase. The launch guides describe the original design. Later articles show how Ubisoft revised specific systems. They serve as design references, without assuming every example still applies to every current playlist.

The central question for Dead Signal was how to make a player think before crossing the next street. A useful decision needs an observable risk, at least two options and a consequence the squad can understand. Earlier builds gave every patrol a prominent radar marker. A player now has a reason to look through a sight, compare a camera sweep with a patrol route and decide whether shooting will give away their position.

## Findings and implementation

### 1. Make the objective drive the encounter

Ubisoft's [launch guide](https://www.ubisoft.com/en-us/game/rainbow-six/siege/news-updates/2YagcXYDLVw3niBT2z5ZG7/launch-game-guide-part-1) and [strategy guide](https://www.ubisoft.com/en-ca/game/rainbow-six/siege/news-updates/4zJQtu7C93mOAzchDl1ht8/launch-game-guide-part-4) frame attacking and defending as different jobs around a contested location. Players can gather information and decide which approach to commit to.

Dead Signal places a moving squad on a long route. A stage can ask the squad to silence a camera, reach an upstairs terminal, transmit at a supply node and regroup at a gate. Checking off the last task moves everyone into the next district sequence. A squad can bypass guards. Finishing an episode requires extraction, even when all guards are down.

### 2. Give information a lifetime

In the [strategy guide](https://www.ubisoft.com/en-ca/game/rainbow-six/siege/news-updates/4zJQtu7C93mOAzchDl1ht8/launch-game-guide-part-4), a hidden drone can provide continuing observation. Defenders can destroy it, and attackers can disable surveillance. The important design choice is how long the information stays useful.

Aiming down sights in Dead Signal records an observed position for three seconds. Pulse takes a single seven-second snapshot of nearby contacts. Marks stay where a contact was seen. They disappear when the timer expires or the target falls. A sweeping camera also records a position. Patrols investigate that report, search nearby and can lose contact if the player changes position.

### 3. Communicate without requiring a microphone

[Operation Shadow Legacy](https://www.ubisoft.com/en-gb/game/rainbow-six/siege/news-updates/seasons/shadowlegacy) describes contextual reports from the player's viewpoint and observation devices. A location plus context can convey a useful callout with very little input.

A gold radar diamond in Dead Signal means a contact was reported at that position. The turquoise route identifies the objective. Sharing a sighting uses the same aim control already available on a phone. The host replicates the report to the squad, so a player without voice chat can contribute. A player can use voice to add details such as the floor or direction of travel.

### 4. Separate an opening for sight from an opening for movement

Ubisoft distinguishes creating a firing line from opening a route for entry in the [attack and defense guide](https://www.ubisoft.com/en-ca/game/rainbow-six/siege/news-updates/4zJQtu7C93mOAzchDl1ht8/launch-game-guide-part-4). The [Siege X showcase](https://news.ubisoft.com/en-us/article/55e9bGaVCdO52trbclOhpf/rainbow-six-siege-x-showcase-everything-you-need-to-know) also describes specific interactive environment objects with predictable consequences.

Dead Signal uses open upper windows for sightlines and yellow-X plywood for alternate entrances. Each panel has 64 durability. Only a projectile's first solid impact can damage it. Breaking it removes the obstacle from collision, opens the view, updates the route and plays a sound. Shooting alerts nearby patrols. A player can avoid that noise by taking an open door. Free-form destruction of walls and floors is outside this implementation.

### 5. Give the squad complementary equipment

Ubisoft's [Tools of Attack](https://www.ubisoft.com/en-ca/game/rainbow-six/siege/news-updates/1qBe9DIHhdmclzHegvNZi2/behind-the-wall-series-tools-of-attack) and [Tools of Defense](https://www.ubisoft.com/en-us/game/rainbow-six/siege/news-updates/2RyPUypY9DdzDH2433hqTs/behind-the-wall-series-tools-of-defense) examine how equipment interacts across the two sides. That interaction is useful when a threat has more than one answer.

Dead Signal separates equipment from weapon choice. Pulse reports contacts, Jammer creates an 18-second gap in surveillance, and Supply supports an injured squad at close range. Each player chooses one in the briefing or co-op lobby. Crouching, using cover or destroying a camera remain available to every loadout. Each camera gets one pair of backups per stage. Repeated alarms can still redirect the remaining guards.

### 6. Make elevation and sound readable

Vertical routes in Ubisoft's [strategy guide](https://www.ubisoft.com/en-ca/game/rainbow-six/siege/news-updates/4zJQtu7C93mOAzchDl1ht8/launch-game-guide-part-4) create new angles on a defended space. The [Siege X audio discussion](https://news.ubisoft.com/en-us/article/55e9bGaVCdO52trbclOhpf/rainbow-six-siege-x-showcase-everything-you-need-to-know) highlights how sound propagation helps players estimate where an event happened.

Each numbered facility in Dead Signal has a staircase, an upper floor and firing positions. Floor-aware collision and objective checks keep a player directly below a terminal from claiming it. A raised route marker and **↑ 2F** identify the destination. Sirens, a detection meter and camera lights provide redundant feedback. The simulation uses distance for shot hearing. It does not model acoustic propagation through rooms.

### 7. Use the environment to orient the player

The [Siege X showcase](https://news.ubisoft.com/en-us/article/55e9bGaVCdO52trbclOhpf/rainbow-six-siege-x-showcase-everything-you-need-to-know) describes visual and layout updates alongside interactive scenery. In a long campaign, visual landmarks also help players remember where they were after a break.

Dead Signal uses nine regional street plans. The city has crosswalks, balconies and shop fronts. Village houses have tiled roofs and shutters. The forest uses layered leaf clusters and branching trunks. The snow base has watch posts, hangars and a flight line. Road vehicles have shaped bodies, glass, lighting and wheel assemblies. The art is procedural and reuses building modules. Only the four numbered facilities per stage have playable interiors.

## Pacing and verification

The episode target is roughly one hour. A route test across the 45 episodes recorded 20–22 minutes of simulated walking and objective timers per episode. It used the route guide and normal walking speed, disabled combat, simulated target removal and excluded loading. This is a reference measurement. Sprinting can shorten it. Reconnaissance, combat, kit choices, detours and retries can extend it. A timed playtest with people is still needed to establish typical completion times.

| Question | Verification |
| --- | --- |
| Can a player reach every destination? | Walk the guided path with the Blood collision solver in all 810 stage layouts and verify the floor at each destination. |
| Does a camera react differently by difficulty? | Repeat the same exposure on all three levels, compare alarm ticks, observe backups and verify that a shot can prevent the alarm. |
| Does equipment change play? | Check the pulse timer, blocked reuse, jammed surveillance, health and ammunition recovery, then shoot and traverse a blocked side entrance. |
| Can players stop mid-stage? | Save upstairs, reload the browser and compare position, floor, health, ammunition, a defeated guard, an opened entrance and a disabled camera. |
| Can a squad return? | Save on the host, force a squad defeat and restart the session. Check both inventories, the guest's cooldown and the camera state. |
| Is progress awarded too early? | Advance through 18 stages with accelerated objectives. Check completion storage before the last gate and after extraction. |

Run the checks described in the [developer guide](DEVELOPMENT.md). Future pacing tests should record solo and squad completion times separately and note where players spend time searching for the route or waiting for teammates.
