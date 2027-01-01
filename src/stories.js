// Each row covers one leg of the story. Region, condition and district, radio dispatch,
// then six authored assignments. The first character selects a landmark,
// the second identifies the story task and the remaining four specify the actions in order (see assignments.js).
export const stories = [
  `First Contact
00 Relay Ward|An ambulance operator named Ada breaks radio silence. Find out why no one can answer her.|8TTAER Record Ada's call|aRGKYR Find the duty log|fSSKET Sight the roof light|dFTDSF Shoot the jammer fuse|hAIEHA Take Ada's key|cUQEDU Open the dispatch desk
64 East Loop|Every distress call loops back to the same empty apartment. Trace the recording.|7VVQIK Mark the wireman|fISYEI Copy the door code|aBBbAS Choose a cable route|8KDNFK Tune the recorder|dWWNQA Clear the listening room|eTKRTE Copy the original tape
05 Mercy Hill|Ada is alive in the hospital. Return control of the emergency band to her.|aHSNHQ Stop the intercept team|3XXNxD Deliver spare batteries|hYARNY Unlock the clinic|8CCcTE Start the transmitter|cDQSFD Defend the call desk|fUDEUZ Put Ada on air
Ambulances are answering again. The blackout started at the power company.`,
  `Power Cycle
42 Turbine Mile|The utility crew vanished halfway through a restart. Follow the line of dead substations.|eFNKEF Shoot the burnt link|4RYFNR Read the load sheet|5JJjTR Start the cooling pumps|2STYSK Sight the test lamp|1XXQxT Deliver copper coils|dKFRAK Reconnect the phases
04 Lantern Estate|A private grid is draining the hospital reserve. Isolate the illegal branch.|aIAIGQ Read the service meter|8TITAQ Log the power draw|fVAVRE Identify the foreman|hYSTDY Unseal the junction|4PFSPp Rig the bypass|eUWDAU Divert reserve power
47 Millrace|The old mill can carry the load if both generators come up together.|5WWEFD Clear the sluice house|1AKRTA Grab the flywheel pin|eLLlNW Sound the shift siren|4DWDQN Guard the motor room|2CCccE Restart the alternator|8JJjNZ Sync the second unit
The wards light up. Someone has been billing the stolen current to a dead man.`,
  `Trace Route
63 Meridian Arcade|A dead subscriber just made a call. Trace it before the night exchange goes offline.|fTATIF Tap the public phone|aRHNTR Read the night ledger|7VTVSK Identify the subscriber|8SIGSA Sight the repeater|3IYRIA Pocket the SIM card|dBQBbD Pick a listening point
36 Cable Landing|The caller is moving along the coast on a tug with a false name.|bSETSA Spot the tug light|1YADFY Open cable locker|8KRDEK Match the dial tones|5TYSTI Record the harbor net|hHDFHN Stop the radio patrol|dXXNxS Deliver the voice print
11 Clay Terrace|The voice belongs to a missing accountant. Get her testimony out of the hills.|cAQFRA Find the witness list|3GYGAR Meet the accountant|9WWRED Clear the safe flat|hLLlDW Ring the decoy alarm|8DFSRD Guard the interview|aTQFTZ Send her statement
The accountant names a switching crew inside the city exchange.`,
  `Crossed Wires
06 Glass Quarter|A repair crew is tapping the police band. Infiltrate its offices during shift change.|aIGKQI Lift a contractor badge|fVGVIT Identify the technician|hRFGDR Copy the shift book|8TEQTA Listen to dispatch|dYQEWY Unlock the wire cage|eFANQF Shoot the tap fuse
63 Underline|The tap feeds bogus calls into the railway tunnels. Follow a service car below town.|7KFQRK Set the track switches|6MEMSR Escort the repair tram|fSGSEI Find the live beacon|aWWAHF Clear the cable office|8BWBbN Choose the return line|dPDQPp Rig the pirate feed
24 Wire Fort|The last wire goes straight to a military relay. Cut it before the false orders spread.|dGEQGF Avoid the gate alarm|hHFHNE Stop the runners|8XXAxG Deliver a clean radio|eCCccS Bring up secure power|aDSEAD Hold the patch room|4PRPpZ Rig the rogue relay
The false orders stop. A real distress flare rises above the square.`,
  `Signal Fire
18 Ash Steps|Three watch fires went dark above the capital. Rebuild the warning chain.|cSGSKI Locate the last flame|3ARIGA Find the wick box|9XXWxR Carry lamp oil|gWWSFE Clear the watch house|hUSRDU Light the west brazier|8TYTFA Ask the city to reply
51 Firebreak|A red reply means the rescue party walked into a trap. Draw the attackers into the trees.|9VVRTY Mark the ambusher|5IKRYI Take the rescue map|dLLlAW Trigger a false alarm|8HQRHA Hunt the flankers|6MAMRH Escort the wounded|hDQDHN Hold the ranger lodge
07 Beacon Square|The square is full of armed lookouts. Give the rescue team a clear approach.|aBQIBb Pick a way inside|fFNDKF Shoot the floodlight|dWWAHS Clear the signal loft|8KFTEK Set the flare colors|cYSWEY Open the fire doors|hLLlNZ Sound the all clear
The rescue party comes home with a courier bag from the southern markets.`,

  `Dead Drop
10 Potter Row|A potter hid a stolen cipher in a kiln. Reach his shop before the firing starts.|3AQASF Collect the kiln token|cIIRSA Read the chalk mark|4FSQKF Shoot the fuel cutoff|aRODAR Check the drying rack|hWWDRS Clear the pottery|gUSKWU Open the cold kiln
88 Salt Basin|The kiln holds only a receipt. Follow the salt merchants who collected the parcel.|gVTVKY Spot the salt buyer|2SSYGR Sight the mirror flag|3TSRGT Copy the sale terms|9HWFAH Intercept the outriders|hBNBbK Choose a caravan trail|1YFSWY Unseal the salt chest
17 Fig Court|Someone traded the cipher for medicine. Find the buyer and secure the original.|3GTAGK Meet the pharmacist|5XXDxF Deliver the antidote|cKOEDK Match the receipt code|aDWDHE Protect the witness|hRIYHR Recover the cipher|8TFGTZ Report the exchange
The cipher is genuine. Its owner has offered a reward for the courier.`,
  `Ambush
86 Jackal Bend|A courier convoy missed its check-in at a sharp bend. Scout the ridge for survivors.|gSSFKY Sight the wreck beacon|hHDQRH Flush the ridge patrol|9REQDR Find the passenger roll|2VKVRT Identify the rear guard|1YTKAY Open the supply van|8UNRSU Call the missing driver
18 Cistern Lane|The driver reports a second ambush near the wells. Make the attackers reveal themselves.|5IRQIG Listen beside the well|3LLlQR Trip a cart alarm|cWWEQH Clear the bell house|aFTAEF Shoot the signal lamp|hDHDRE Cover the water crew|8BQSBb Choose an escape path
41 Quarry Exit|The courier slipped away in a gravel truck. Recover the radio he left behind.|1VQVRA Mark the truck guard|4PDHPp Rig the rock crusher|eJJjEK Release the weigh gate|dXXQxG Recover the field radio|5TGFST Read the last message|hHHSQZ Stop the pursuit
The last message gives a time and a page number in a schoolbook.`,
  `Cipher Run
13 School Steps|A teacher can read the courier code. Find the right edition before the school is searched.|cRGAWR Find the class register|3GYGKE Meet the bookseller|aYSTQY Unlock the book room|hASENA Take the blue primer|8ISRTI Copy the page number|dDHSDQ Guard the teacher
05 Print District|The primer points to a newspaper with a hidden second edition. Reassemble the type.|aBBbDT Choose a press entrance|1XXRxQ Deliver the lead type|4FSWRF Shoot the press lock|eCCcSD Start the print rollers|fKDSFK Set the page order|8UWSRU Print the hidden sheet
66 News Arcade|The edition contains names of informants. Warn them through the night news service.|fVTVFQ Locate the censor|7HENSH Catch the paper squad|aTSTYE Dictate the warning|dPHQPp Rig the seized press|8SIYKS Find the studio light|eKTWKZ Send the coded bulletin
The names are safe. Every seller in the bazaar has vanished overnight.`,
  `Empty Bazaar
18 Saffron Walk|The stalls are stocked but every trader is gone. Search for signs of a roundup.|3IYIFK Search the spice stall|cSGFYS Spot the warning lamp|aRSIGR Check the rent book|hVVEKT Mark the tax collector|gYFKSY Open the counting safe|8TKSTG Copy the arrest list
80 Reed Flats|The prisoners were taken into the salt flats. Break the cordon without exposing them.|gBBbQW Pick a dry crossing|9HDHQN Remove the outriders|2FEDKF Shoot the searchlight|dGQGES Reach the holding pen|hWWRAE Clear the cell block|3KFDRK Release the shackles
34 Mule Wharf|A prison boat is waiting. Turn the loading operation into an escape.|1AIGEA Take the boarding seal|bLLlWD Blow the dock whistle|5JJjRE Raise the boat lift|6MKMWH Escort the freed traders|8DQHRD Guard the wharf office|hYQSYZ Free the mooring clamps
The traders identify the wagon carrying the original cipher plates.`,
  `Caravan
86 Ox Pass|A caravan is moving the plates north under false colors. Find the right vehicle.|gVVFIK Mark the lead driver|2SSRGY Check the roof marker|hRONWR Read the axle count|3GGIAS Question the muleteer|1IIRFQ Tag the armored van|8TITKA Report the wagon order
57 Dry River|A washed-out ford forces the caravan into the woods. Keep it there until the plates surface.|5JJjSQ Flood the side road|9LLlRN Sound the forest horn|8HSNHW Stop the mounted scouts|dFATWF Shoot the winch relay|hWWEAQ Clear the bridge post|4PWEPp Rig the escape ramp
22 Toll Barracks|The caravan commander has taken the plates inside a fortified tollhouse.|dBBbTS Pick an entry point|hYOSDY Open the inspection bay|1XXKxY Deliver the master plates|aDASDN Hold the toll office|8KWDAK Recode the plates|eFNQFZ Shoot the convoy starter
The caravan is stranded. The plates carry a stamp from an Arctic station.`,

  `Cold Front
21 Frostline|The station has stopped sending temperatures. Check whether the winter crew is still inside.|8SYSTQ Read the frost beacon|dROWKR Find the weather chart|hYQRFY Open the storm gate|5FRTWF Shoot the ice plug|eCCcNK Restart the heaters|aDRDAE Guard the warming room
76 Drift Hollow|The night team descended into a valley where every radio reads the same temperature.|9VGVSQ Mark the mountain guide|6MHMRK Escort the snow tram|8TAFET Record the false reading|cIKIAF Check the refuge log|5XXRxY Deliver dry batteries|hUNSQU Light the trail lamps
24 Mercury Post|A transmitter is impersonating the weather service. Put the real sensors back online.|dWWDQS Clear the instrument hut|8BKFBb Choose a clean channel|2KDSRK Calibrate the sensors|ePWFPp Rig the false antenna|5JJjNA Restart the heat loop|hTIYTZ Send the true reading
A live feed reveals an array drawing more power every minute.`,
  `Chain Reaction
42 Boiler Reach|A distant array is draining the reactor. Cut its industrial feeds before the backup engages.|4FAERF Shoot the feeder relay|eRDFHR Find the circuit plan|5JJjNQ Prime the reserve tank|1XXExG Carry breaker tools|2KFSAK Trip the first bank|dPESPp Rig the feeder bridge
24 Dynamo Camp|The backup is already running on a hidden train. Halt the generator car.|7SSKEF Spot the car light|8VVRIE Identify the engineer|hLLlDF Ring the track alarm|dHSHQD Catch the escort|eYQEDY Lock the points|4UQKTU Stop the diesel
78 Ice Cascade|Residual charge could restart the array. Bleed it through the old cascade.|5WWFRQ Clear the dam office|9ANWQA Find a grounding rod|8DNRSD Protect the operator|2FOADF Shoot the line clamp|eCCcFE Start the discharge|dKNSKZ Shut the array down
The silent array releases a single command burst into the clouds.`,
  `Final Signal
71 Cirrus Ridge|A command aircraft is still issuing orders over the ridge. Track its ground team.|8TESTI Intercept flight orders|9SSYFR Spot the wind marker|dVGVEQ Mark the controller|hHQSHF Hunt the launch team|2RQSIR Take the flight plan|5BFBbG Select a radar path
23 Hangar Nine|The aircraft responds to a portable console. Seize it before the pilots can erase it.|dIYQIK Enter unnoticed|hWWSAR Clear the pilots' room|7YOWTY Open the flight cage|1XXQxD Deliver the console|eFSTDF Shoot the erase switch|8DNFWD Hold the control room
42 Scrapyard|The console can ground the aircraft at a scrap range. Send the recall and destroy its records.|1LLlNF Sound the landing horn|2KNEAK Enter the recall code|8SESFA Check the landing light|dGGRKA Evade the recovery team|4PEAPp Rig the grounded craft|eUSTUZ Purge the flight log
An unlisted ice lab answers the recall instead.`,
  `Ice Station
26 Borehole Six|An old research crew answers a military recall. Find where they have been sheltering.|dREHNR Read the drilling log|8GFIGE Meet the surveyor|5YFQAY Open the ice hatch|eJJjDA Pump the meltwater|hWWHRS Clear the crew quarters|1AYGKA Find a sample bag
71 Glass Lake|The ice cores contain fragments of a black box. Find enough to reconstruct the recording.|5SETRS Sight the fracture lamp|9IIAFT Collect the first shard|6MWMAF Escort the survey tram|2XXTxW Deliver the frozen core|8TKTSR Recover cabin audio|cDHDEN Guard the survivors
25 Weather Annex|The crew says the beacon attracts hostile patrols. Change its frequency before lighting it.|8BBbHT Select a backup mast|dHRHES Stop the tracking team|hFADKF Shoot the old tuner|eCCccK Start the preheater|aKEAWK Set the rescue band|2UEQUZ Warm the new beacon
The beacon lights a trail of unauthorized uplinks across the polar sky.`,
  `Northern Lights
71 Violet Pass|A string of mountain relays is sending aircraft into a storm. Locate the first false heading.|8SSAIK Spot the violet light|9RKADR Read the route board|cTGKTQ Check pilot reports|2VAVEF Identify the spotter|5HDSHN Remove the ridge team|dFORNF Shoot the false marker
28 Polar Runway|The runway lights are wired backwards. Give incoming pilots a safe line to follow.|hYFQSY Release the light bank|7AQGDA Take runway flares|1XXQDx Deliver the blue lamps|eJJjNR Restart runway power|8KEDWK Set approach lights|aDAFDR Hold the tower
03 Embassy Row|The last heading came from an embassy roof. Broadcast the correct coordinates to the fleet.|aIQAKI Lift the roof pass|fBBbYD Choose the rooftop link|dWWQDS Clear the radio suite|8PRWPp Rig the spoofing mast|eCCccN Wake the civil uplink|hTGATZ Send the fleet home
The fleet lands safely. One pilot brings news of a missing container ship.`,

  `Customs Check
30 Pier Eleven|A ship came in twelve tons light. Follow its paperwork from the scales to the bonded stores.|1UUAEq Weigh the empty crate|bYSYAR Unlock the customs bay|5RKHQR Read the tide sheet|8TAKET Copy the dock call|hVVAFT Identify the tallyman|dIIRTS Photograph the seal
03 Ledger Street|Two manifests bear the same signature. Find the forgery in the shipping offices.|aRSFIR Read the original|fGGAFE Meet the dock clerk|1XXFxE Deliver carbon copies|hBBbKW Choose an audit trail|8KQFDK Match seal numbers|cDADNS Guard the accountant
31 Compass Quay|A second vessel took the missing weight at anchor. Secure proof before it sails.|bSTASF Spot the mast light|dHFREH Stop the shredding crew|5FQSWF Shoot the winch cutoff|1WWAHE Clear the scale house|8UOQWU Print the true weight|hTETAZ File the manifest
The receipt lists a ship that sank ten years ago.`,
  `Blind Channel
31 Lantern Shoal|A sunken ship is answering harbor control. Follow its lights through a blind channel.|bSSIKE Spot the ghost light|5TQTIG Record its fog signal|8BDBbY Pick a sight line|1RQDAR Find the buoy chart|dVYVQF Mark the signalman|hLLlDS Sound the channel horn
54 Mangrove Cut|The false lights lead to a smuggling camp. Find the real shipment under the trees.|9IIKET Search the mooring hut|5GKTGQ Avoid the river watch|8HASHQ Break the shore patrol|3YFNKY Unlock the fish store|1AIWQA Take tracking tags|dUDSEU Mark the stolen cargo
31 Fog Basin|The smugglers are shifting their markers. Force them back into the charted lane.|5JJjEW Open the flood lock|bFNSQF Shoot the false light|2KWFRK Set buoy flashes|8DHDSQ Cover harbor control|hPSRPp Rig the decoy mooring|1XXFxZ Deliver the transponder
A moving dot appears on the chart beneath a shore crane.`,
  `Ship to Shore
32 Derrick Bank|A crane unloads a tagged crate every four minutes. Board the control cabin and stop the cycle.|1REIDR Board the crane cab|bVYVRG Identify the rigger|5FKATF Shoot the hook relay|eYSDEY Release the brake lock|8TERAT Listen to the foreman|hURATU Freeze the hoist
47 Iron Slip|The crate is full of ship radios. Connect one to the dry dock transmitter.|4WWHSD Clear the weld shop|1XXKxE Bring a deck radio|eCCcFR Spin up the generator|5JJjAR Drain the service pit|dKNFEK Tune the deck set|8SAGES Locate the answering ship
36 Pilot Steps|A trapped pilot is steering the ship. Guide him past the shore batteries.|bLLlEN Blow the warning horn|dHEHSW Stop the gun crews|hBBbNA Choose a pilot station|5PARPp Rig the harbor chain|8DFRDA Hold the signal cabin|2KEWKZ Flash the safe passage
The pilot escapes and reports hundreds waiting for the last ferry.`,
  `Last Ferry
63 Ticket Row|The last sailing has been cancelled by a forged notice. Reopen the passenger route.|7ROISR Check the sailings|fFWARF Shoot the board relay|aGIEYG Meet the dispatcher|hYEWRY Unlock the ticket hall|8TYTRK Announce the sailing|6MFMRK Escort the first families
15 Jetty Town|An evacuation list is trapped inside a besieged chapel. Get everyone counted.|cWWFQD Clear the vestry|3ITGIS Retrieve the guest list|hVRVST Spot the gate captain|9HQSEH Stop the checkpoint team|aDWDEA Defend the count room|1XXYxS Deliver the final roll
30 Gull Terminal|The ramp motor has seized as the tide turns. Launch the ferry by hand.|5AQKFA Collect the ratchet|1BTGBb Choose a load path|eJJjDF Prime the hydraulics|bLLlHA Call the deck crew|hKEAQK Release the safety pins|4UKTUZ Lower the car ramp
The ferry clears the breakwater just as a salvage vessel cuts its lights.`,
  `Deep Water
31 Anchor Grave|A salvage vessel is dragging an unmarked buoy offshore. Trace its tow line.|bTKIAT Hear the tow orders|5SASKI Locate the marker|1VVGYR Mark the diver chief|8RYSNR Take the depth plot|dWWQRE Clear the dive shack|hFDNKF Shoot the tow brake
26 Naval Store|The buoy hides a military recorder. Recover the tools to bring it ashore intact.|dBBbIF Pick a depot entry|hIQTKI Search the naval locker|1YODNY Open the dive cage|7XXFxT Deliver lifting bags|eCCcQK Start the compressor|8DNFRD Guard the dive desk
37 Seabed Works|The tow line runs under a fuel pier. Separate it before raising the recorder.|4JJjEA Shut the fuel inlet|5PHSPp Rig the moorings|bKNTQK Signal the divers|dHDNQH Stop the salvage team|1USEWU Raise the recorder|8XXAxZ Bring the recorder home
The recorder captured an emergency call from a foundry upriver.`,

  `Red Shift
42 Cinder Row|A foundry whistle has sounded for an hour. Get the night shift out of the furnace hall.|4LLlHE Sound the muster horn|eFRAQF Shoot the door relay|1AINWA Take the roll book|hWWNAQ Clear the exit office|5YWTNY Unlock the fire pumps|7UFRWU Open the freight exit
00 Union Court|The supervisor claims no one is missing. Check his roster against the union copy.|aIEFIK Lift a payroll card|cGRKGA Meet the shop steward|fRQHIR Find the missing names|8TKTRI Call their families|dVVARK Identify the supervisor|hDADFH Protect the records
44 Slag Hill|Six workers are trapped beyond the slag trench. Cool a path through the line.|5JJjND Open emergency water|1XXKxH Deliver coolant drums|4PAFPp Rig the jammed chute|2KTWDK Set the spray pattern|eCCcKS Start the coolant line|6MHMWZ Escort the six workers
The crew reports a crack in the plant's biggest cooling tank.`,
  `Heat Sink
51 Cedar Springs|The plant is pulling water from a dry creek. Find the source of the blockage.|5SASTR Find the intake lamp|9HNARH Hunt the dam patrol|dRIETR Take the pipe survey|8IIKTF Read the bypass meter|4FKNWF Shoot the intake lock|hUEWFU Open the creek intake
42 Copper Baths|Water is pouring into a cracked tank. Divert it to the old copper baths.|4BGBbW Choose a spare tank|1AERSA Grab the valve key|eJJjEN Switch the return flow|5YKQRY Open both drains|2XXYxI Bring the seal kit|dWWEFH Clear the pump office
37 Salt Works|The baths empty into a salt works where a second leak threatens the bay.|bVVGYA Identify the saboteur|1KQSFK Isolate the salt beds|8TEKGT Warn the fishing fleet|5DFDRA Hold the valve house|4CCccW Run the vacuum pump|hUEAUZ Seal the split tank
The spill stops. Steam pressure keeps climbing behind the seal.`,
  `Pressure Drop
44 Manifold Park|Three pressure gauges disagree. Follow the steam lines to find the working instrument.|5RIFHR Read the brass gauge|eSISAY Sight the test light|4TEQGT Log the steam pulses|1XXDxI Deliver a test meter|8KRNAK Check the gauge order|dFSTKF Shoot the faulty sensor
62 Bathhouse Line|Someone piped the excess steam into a subway. Rescue the maintenance team.|7IQRFI Take tunnel permits|fYQWEY Open the tiled gates|aWWRSQ Clear the bathhouse|5JJjTQ Start the extractor|8LLlQD Sound the tunnel alarm|6MEMKW Escort the night fitters
41 Chimney Court|The only remaining vent faces a packed station. Turn the exhaust toward the stacks.|4VVAYG Spot the valve guard|hHDAFH Catch the closing crew|eBGBbN Choose a stack|1DQNAD Defend the controls|5PHFPp Rig the relief cap|dJJjTZ Vent the steam
The gauge drops, then the production line starts moving on its own.`,
  `Meltdown
42 Casting Floor|An automated press is still pouring metal after shutdown. Find the remote operator.|eFAWRF Shoot the feed solenoid|4VVYAQ Locate the smelter chief|5IIAKT Read the manual override|1WWADN Clear the mold room|8TAYET Trace the control feed|dRFKWR Recover the remote unit
27 Arsenal Annex|The remote belongs to a military supplier. Cut its link to the ammunition plant.|dHWRHQ Stop the supply team|8BBbTK Pick a command link|hYSQEY Open the console vault|2KTESK Cancel the work order|ePRFPp Rig the military feed|1XXWxQ Deliver the cutout key
44 Crucible|The plant is running a final pour on reserve power. Trip the breakers in the correct order.|4LLlHW Trigger the slag alarm|5JJjWR Quench the ladle|dDHNWD Hold the cutout room|eCCcRT Charge the safety bank|8KSQAK Trip the breakers|1FSRFZ Shoot the restart relay
The machines go still. One white-hot ingot holds the factory identification stamp.`,
  `Cold Steel
42 Rolling Gate|The last ingot carries an unfamiliar stamp. Secure it before the scrap team arrives.|1XXDxW Carry the cooled ingot|4WWNDH Clear the rolling shed|eSFSEQ Find the grading light|8RKTFR Read the stamp catalog|dVAVGY Mark the scrap dealer|5UKRDU Test the cooling water
35 Shipbreak Row|The mark belongs to a ship dismantled here. Trace the missing steel to its buyer.|bBBbDF Choose a salvage berth|1IITGR Copy the scrap ticket|5HEWHN Catch the cutters|4PRAPp Rig the illegal shear|8TKQFT Call the yard owner|hYTKWY Open the scrap safe
46 Silent Mill|The buyer plans to reopen the furnaces. Make the shutdown permanent.|dGAGKS Reach the safety board|eKSADK Set the cold cycle|5JJjQN Empty the final tank|1DQHDF Guard the lockout desk|4FNSRF Shoot the pilot valve|hYFSYZ Lock the furnace doors
A map stamped into the steel marks a research camp in the forest.`,

  `Lost Patrol
51 Moss Landing|A patrol sent a photograph of an empty camp and disappeared. Pick up its trail.|9SSKYI Find the flash marker|5IIFEK Check the wet tracks|8TQYKT Hear the last report|hAKIRA Take a torn sleeve|dVVTKA Spot the rear scout|3GSRGQ Meet the river guide
16 Orchid Farm|The tracks end at an orchid farm. Someone loaded the patrol onto a truck.|3RSNKR Read the farm ledger|9WWRDS Clear the packing shed|5YKREY Open the loading pen|1FWSKF Shoot the truck lock|8BBbEI Pick a wheel trail|cLLlFD Ring the farm bell
50 Heron Bend|The truck is empty by the river. Signal the patrol across the water.|5JJjTA Lower the river gate|9HSDHQ Stop the bank patrol|8KFESK Flash the unit code|dXXHxT Deliver rescue ropes|hDESDN Cover the crossing|6MFMKZ Escort the lost patrol
The patrol returns without its sound technician or his recorder.`,
  `Fern Crossing
52 Green Ford|A sound technician left numbered tapes along a flooded trail. Find them before the river rises.|5JJjRS Drain the first ford|9AEISA Find the green tape|8SFSTG Spot the next marker|3IIRQS Look under the ferry log|dRWFIR Read the tape index|1XXFxG Carry the last reel
31 River Depot|The tapes play backwards on ordinary decks. Find the custom reader aboard a barge.|1BYHBb Choose a cargo hold|bVVQIE Mark the boat mechanic|5WWANF Clear the wheelhouse|hYWKAY Unlock the tape deck|eCCcFA Power the reader|8TFKTS Play the reels
55 Fern Island|A voice on the tape gives a location and a test phrase. Call it from the island.|9HQAHD Remove the watchers|5GFIYG Reach the fern blind|8KORNK Key the test phrase|dDQDWR Guard the field set|2FNQSF Shoot the noise source|hUFAUZ Test the return signal
A child answers with the name of a grove where birds never sing.`,
  `Silent Grove
56 Hush Wood|An artificial hum has driven every bird from the canopy. Follow the silent trail.|9IIAYT Mark the quiet trail|8SSFEG Sight the sound meter|5TFKIT Record the hum|dVVSTQ Locate the technician|3GAEGT Meet the bird keeper|hRODKR Check the nest map
74 Needle Shelf|The hum comes from amplifiers above the tree line. Silence them without losing the tapes.|8BGFBb Trace a speaker line|9HAHNW Stop the repair squad|2KEADK Reverse the polarity|eFAKDF Shoot the speaker fuse|dYAKDY Open the tape store|1XXDxS Deliver the master tape
51 Birdsong Camp|The technician hid a second recording near the nesting grounds. Find it before the camp moves.|9LLlAE Play the bird call|5WWSER Clear the river hut|hANKRA Recover the nest key|8DSWDE Protect the archivist|dIRTEI Copy the hidden tape|3GIKGZ Leave the grove unseen
Birds return. A field scientist can be heard naming everyone at the station.`,
  `Field Notes
56 Ranger School|The scientist kept separate notebooks for true and false sightings. Identify the genuine volume.|9RFYDR Read the ranger roster|hVVSIG Mark the false ranger|8TAKFT Check the voice sample|3ASQGA Take the blue journal|5BIWBb Pick a survey trail|dIIKQE Copy the field notes
03 Museum Mile|The journal references specimens kept in a city museum. Match their labels to the missing team.|aGSGEA Meet the curator|cYQFDY Open the display case|fSQSYR Spot the exhibit lamp|1XXYxF Deliver sample tags|8KNDQK Match specimen IDs|hDRDHF Guard the catalog
57 Orchid Hide|Publish the findings from a hidden antenna and erase the route to the scientists.|9WWEFN Clear the field office|5JJjRA Start the river dynamo|8UDFKU Upload the field logs|dPAQPp Rig the tracking mast|2FONRF Shoot the trail beacon|hTRTQZ Send the final correction
The published names include a pilot presumed lost over the canopy.`,
  `Last Canopy
51 Parrot Ridge|A pilot is blinking a mirror above the treetops. Find her crash site and the research cargo.|9SIGST Spot the mirror flash|8VVKGF Mark the scavenger|5HAFHE Hunt the salvage party|dWWEDQ Clear the flight hut|1YTFNY Open the cargo pod|3AWRFA Collect seed samples
78 Cloud Garden|The pilot carried rare seeds uphill into the cold. Get the collection into storage.|9BBbYG Choose a pine trail|5XXWxY Carry the seed case|2KRFSK Set seed temperature|eCCccR Start refrigeration|hDEQRD Hold the seed bank|8TQFGT Call the pilot
25 Rescue Strip|The pilot refuses to leave without her copilot. Open a landing zone for two.|dIRSIQ Check the aid tent|hLLlRW Sound the rescue tone|8FQWTF Shoot the runway jammer|7JJjKR Start the ground lights|6MSMKW Escort the copilot|1UFWUZ Clear the airlift
The crew flies out with footage of a train circling a dark city.`,

  `Turnstile
63 Mosaic Station|A train keeps circling the city with its doors locked. Get inside the fare network.|7YASDY Unlock the turnstiles|fRAWNR Check the ticket rolls|aIIKFS Lift an inspector pass|8TGIST Hear the driver's call|hFRTKF Shoot the fare lock|dUKAFU Open the west gate
04 Civic Offices|The driver's pass was revoked by a clerk who never arrived at work. Find the impostor.|aVTVAE Mark the false clerk|cGGTQE Meet the real inspector|fBQBbH Pick an office entrance|1XXDxK Bring the pass printer|8KOFNK Restore driver access|hDWNDR Guard the pass desk
60 Turnback Loop|The train can stop for just one circuit. Catch it and release the passengers.|7SEGIS Spot its tail light|eJJjAF Engage the track brake|dHNDHA Catch the gate squad|fLLlSH Ring the arrival chime|6MYMWS Escort the passengers|aYTNYZ Free the exit gates
One passenger has a ticket for a blue train missing from the timetable.`,
  `Blue Express
63 Indigo Mile|A phantom express is taking passengers to the wrong end of town. Find its platform.|fSISKE Spot the blue marker|7ROTAR Read the hidden board|aVRVKG Identify the conductor|8IAFQI Copy the express pass|dBEBbN Choose a platform|hWWFAE Clear the signal cabin
31 Ocean Viaduct|The express crosses a dock bridge which is rising for a freighter. Hold it down.|bTSERT Contact the ship|1YATRY Release bridge controls|5JJjNK Reverse the lift pumps|4FTDAF Shoot the motor lock|8DHDWQ Defend bridge control|2KAQTK Set the rail signals
64 Aquarium Park|A siding by the aquarium leads back to the city. Divert the blue train there.|7AGQYA Take the switch handle|fLLlES Sound the diversion|eCCcEQ Power the points|8HSHWR Stop the track team|aURQTU Route the blue train|6MKMSZ Escort the express
The driver finds every switch in the freight yard chained shut.`,
  `Switchyard
42 Freight Spine|The freight union reports chains across every point. Retrieve the bolt cutters and free the tracks.|1AHSFA Take the bolt cutters|7WWREF Clear the yard office|4PNDPp Rig the welded points|5FDETF Shoot the chain catch|eYATDY Open the switch box|8KQREK Reset the main points
26 Ammunition Spur|A runaway wagon is rolling toward an arsenal. Turn it onto the empty test line.|dSFEYS Spot the red lamp|8VIVFR Locate the signal guard|hHSHRW Stop the rail patrol|7JJjQS Throw the test switch|1DNDRF Cover the brakeman|eUOWKU Lock the buffer stop
68 Subway Mouth|The shock jammed the city tunnel. Get a crew through from the opposite side.|7BHBbI Pick a tunnel entrance|fIRAQI Enter the service room|8TIYTG Call the digging team|1XXExH Deliver the drill heads|4CCcRK Start the tunnel fans|hPWPpZ Rig the tunnel debris
A midnight service is waiting on the other side with nobody in the cab.`,
  `Midnight Local
66 Lantern Line|A driverless train is due at midnight. Find the missing operator along the lantern line.|fVVERF Mark the last rider|7GGYQT Meet the station master|8TQTEF Trace the cab phone|aRHYWR Check the rest room|hYFEAY Open the staff gate|dWREWA Rescue the operator
12 Old Terminus|The operator hid the starter in an old tram museum. Rebuild it from spare parts.|cSSYRE Find the museum light|3ITSAI Check the exhibit case|1XXTxF Deliver starter parts|eKSWDK Wire the starter|5JJjFK Prime the air brakes|7UFSAU Start the local
64 Clock Plaza|The crew has one circuit to make the evacuation platform safe for boarding.|7LLlHQ Ring the platform bell|fHNDHF Stop the boarding gang|aDNQDH Hold the waiting room|8FRTQF Shoot the track alarm|6MEMKR Escort the local|hWRAWZ Clear the platform office
Every platform is open, but there is only enough power for one final departure.`,
  `End of Service
05 Civic Shelter|The final departure has too few seats. Recover a reserve car from beneath city hall.|aRIWQR Find the reserve roster|hBGSBb Choose a shelter exit|7YNRAY Open the carriage bay|eCCcAN Wake the spare engine|1XXSxG Carry coupling gear|8TETGI Tell the waiting crowd
42 Coal Junction|The extra car will drain the line unless the freight circuit is isolated.|4VQVAK Identify the lineman|5FSDEF Shoot the yard feed|dHHWAN Remove the rail guard|eKDRSK Set the load limit|7JJjTE Connect reserve power|1DRDFH Hold the yard tower
67 Departure Hall|The whole district is boarding under fire. Keep the last platform open until dispatch.|7WSFWQ Clear the dispatch room|fLLlFS Call the last group|aITSFI Check the last ticket|6MFMWS Escort the evacuees|8UFNAU Close the train doors|hKTEKZ Launch the final train
The final car receives a distress call from a mountain expedition.`,

  `Base Camp
71 Snow Bell|A climbing team reports a broken rope and then silence. Find its base camp before dusk.|9SSEKI Sight the rope marker|cRQEIR Check the hostel book|5XXFxI Deliver rescue rope|hWWHRA Clear the bunkhouse|8TGTRF Hail the climbing team|dAWIGA Take the route sketch
26 Weather Fence|Their camp radio froze beside an army weather fence. Restore it without tripping the alarm.|dIYQIG Approach the weather hut|8VEVQG Spot the radio guard|hBREBb Select a fence crossing|eFORAF Shoot the alarm box|5JJjQT Warm the battery|2KANFK Tune the camp radio
75 Larch Rest|Two camps answer on the same call sign. Use the climbers' bell to find the real one.|cLLlSW Ring the climbing bell|9HDFNH Stop the fake crew|8GQAGF Meet the rope leader|6MKMHA Escort the injured|hDNHDS Hold the refuge|eUARUZ Warm the spare radio
The rope leader hears every call twice, once from each side of the valley.`,
  `Echo Test
76 Echo Wall|Every radio call returns with a different ending. Measure the delay at the western wall.|8TYTAS Record the first echo|9SYSGI Sight the cliff marker|2RGENR Take the delay chart|hYOWAY Free the dish mount|eKDSTK Aim the west dish|5UEASU Send the test tone
51 Lower Gorge|The second voice is coming from a logging camp below the snow. Find its transmitter.|9VVRQT Mark the camp caller|5IEQIS Record the second voice|8BBbSK Choose a valley route|dHFEDH Stop the logger patrol|1XXSxQ Deliver the receiver|4FSWNF Shoot the echo relay
23 East Rim|Point both receivers at the aircraft answering from above the ridge.|8WWQSF Clear the radar hut|dAIGHA Take the azimuth wheel|eCCcSQ Start the dish drives|2SIGSK Spot the flight light|hDEHDR Hold the eastern post|aKRSKZ Aim the east dish
A plane is circling overhead. Ice has sealed the antenna it needs to land.`,
  `Icebreaker
24 Glacier Shed|An ice storm sealed the mountain antenna. Find a portable heater at the glacier depot.|dYRADY Unlock the heater shed|1XXHFx Carry the deicer|5JJjSF Prime the fuel pump|8TSGTR Request a wind reading|hWWANH Clear the tool room|eCCcQR Start the thaw cycle
71 Needle Crown|Wind stripped the upper wires away. Salvage replacements from the abandoned ski lift.|9SAYES Spot the lift lamp|6MSMWA Escort the cable crew|cRSKQR Read the lift plan|4FNQWF Shoot the frozen latch|hATFSA Take the copper spool|8UNTFU Repair the antenna
72 Mirror Bowl|A sheet of ice reflects the landing lights into the clouds. Break the glare and guide the pilot.|2BTFBb Choose a reflector|5PASPp Rig the ice shelf|9HEQNH Stop the light crew|8KQSNK Tune landing control|dDHDEA Guard the radio hut|cLLlRZ Sound the homing bell
The pilot lands with a photograph of a distress flag on the highest tower.`,
  `Zenith
78 Crown Trail|A distress flag hangs above a tower no climber should have reached. Find a path to it.|9VVIER Mark the flag carrier|8SSAQE Sight the tower lamp|cGTYGR Meet the old guide|5BEFBb Choose a ridge path|hYDFNY Open the summit gate|dHDHWR Clear the approach team
26 Sky Battery|The flag belongs to a lookout trapped above a battery. Turn the weapons away from the trail.|dIEIFY Steal the range card|8TYAST Copy the firing order|hWWNQH Clear the range office|eKSAEK Turn the mounts|4PHWPp Rig the firing relay|1XXTxG Carry the rescue pack
73 Highest Point|The lookout can see a whole group stranded on a shelf. Send a distress call with her coordinates.|2RYDAR Read the lookout map|9LLlAF Play the rescue horn|8DHFAD Guard the lookout|eJJjTS Power the high mast|5FOSDF Shoot the noise filter|hTEYTZ Transmit the distress
The answer is faint but clear. A climber is calling from under the ice.`,
  `Summit Rescue
71 Silver Shelf|A trapped climber can tap the ice from below. Use the taps to guide the rescue drill.|5TGTKS Record the tapping|9SAGSF Spot the drill light|8KTSFK Match the tap pattern|hAYTNA Grab the drill bit|eCCcSN Run the ice drill|1XXFxA Bring the oxygen
22 Airlift Camp|The rescue aircraft is grounded by a blocked runway. Clear the strip and start the winches.|dHWSEH Stop the runway squad|7WWQRF Clear the flight office|4PEDPp Rig the runway barrier|5JJjDS Start the winch pumps|8YSEAY Unlock the hangar|hLLlNQ Call the rescue flight
75 Eagle Saddle|Move the climbing team from the ice shelf to a narrow landing saddle.|9BBbKS Choose a rescue track|cIGIAK Check the casualty list|6MRMYE Escort the climbers|8DHEDQ Protect the air crew|2KFSRK Set the landing code|hUNWUZ Call the final airlift
The last climber brings a stone seal carved with a desert skyline.`,

  `Gatekeepers
88 Lion Gate|The climber's seal matches a mark on a locked desert gate. Find the family that guards it.|gSSRYK Sight the lion marker|hVKVYR Identify the gatekeeper|3GQIGA Meet the seal maker|cRQEKR Read the family record|2YKQDY Open the seal box|aAESWA Take the brass stamp
16 Bell Village|One gatekeeper is missing. Follow a signal of three bells through the village.|cLLlSD Ring the first bell|3IIRFG Search the tea room|8TKTAY Listen for the reply|9HAHWF Stop the kidnappers|hWRFWE Clear the prison house|5XXAxN Bring the ransom seal
80 Ochre Arch|The rescued gatekeeper knows how to open the gate without disturbing the vault.|gBBbKI Choose an archway|2KFNWK Match the seal cuts|5JJjWE Fill the counterweight|dDADQE Guard the key room|hFRTAF Shoot the rusted pin|cUAEUZ Open the stone gate
Beyond the gate, a path of carved signs leads away from the vault.`,
  `Carved Path
88 Sundial Court|The carvings point in different directions at noon. Use a survey mirror to find the first true sign.|2SQSFR Find the mirror flash|gRSFYR Read the sun tablet|3AYWIA Take a charcoal stick|hIAISK Copy the shadow line|8KTARK Set the dial marks|5BBbSF Choose the shaded path
51 Hidden Oasis|The second sign lies under an overgrown spring. Lower the water to read the missing glyph.|9WWNEQ Clear the garden hut|5JJjKT Divert the spring|8VVGAK Mark the relic hunter|dHWEAH Stop the dig team|3XXGxE Deliver the rubbing|cTITAG Read the water glyph
86 Chalk Gallery|The rubbings form a map when projected on a chalk wall. Bring the old lamps online.|gYDAEY Unlock the gallery|2FKTQF Shoot the shutter pin|eCCcRF Charge the lamps|hDWDQF Hold the map room|8UAFEU Project the rubbings|aRFWRZ Decode the route map
The map points to a buried archive beneath a solar plant.`,
  `Buried Code
88 Sun Well|An archive is buried beneath a field of mirrors. Turn the mirrors aside to reveal the entrance.|2KEDRK Turn the first mirrors|5SYSAQ Spot the shaft light|gFRTNF Shoot the lift lock|hYKAWY Open the mine gate|dWWRQH Clear the lift room|1XXSxH Carry the archive box
42 Glass Foundry|The code was fired into glass. Restore the projector that can read it.|4RESAR Find the lens plans|eJJjET Start the cooling fan|1AHNTA Find a spare prism|8BTWBb Select a light source|2CCcDT Run the projector|5TAFKT Record the buried code
84 Dust Library|The code names a library erased from every map. Search its index for the real vault.|gGYGST Meet the librarian|3IRQIY Copy the last index|hVVAYE Identify the book thief|dHHNFQ Catch the archive team|8DRDSH Protect the catalog|2SYQSZ Locate the vault beacon
The vault is a transmitter, and its own door is the aerial.`,
  `End of Line
88 Terminal Canyon|The vault door is broadcasting orders. Cut the links to its three remote operators.|8VVQYF Mark the first operator|gHEDHF Hunt the relay team|dFETWF Shoot the canyon link|2KARQK Recode the hill link|hPADPp Rig the last link|3RWYSR Read the door plans
27 Bastion Zero|A military console is holding the door open. Retrieve its physical shutdown key.|dBBbQN Choose a bunker entry|8TRKTY Hear the door command|hWWRSN Clear the key office|eYWAFY Unlock the key safe|7XXAxQ Deliver the stop key|1DREWD Hold the command desk
83 Copper Vault|The door will not move until the transmitter accepts a final cipher. Close it from inside.|gIYEIF Enter the inner court|2CCcAR Power the cipher wheel|5JJjRD Charge the door ram|8KEFDK Set the final cipher|4FRESF Shoot the hold relay|hUESUZ Seal the vault
The door shuts. A weaker version of the same message begins at sunrise.`,
  `Daybreak
88 Dawn Rim|At sunrise the sealed vault speaks again. Check the seal and follow the outgoing reflection.|gRDAER Confirm the vault seal|2SSRQY Spot the dawn reflection|hIIKRG Check the witness mark|8TAERT Record the aftersignal|5BHRBb Choose a return path|dVVKFQ Find the field operator
63 First Avenue|The reflection reaches a public screen in the capital. Trace its feed back to the emergency desk.|fKTEAK Decode the screen loop|7GGSQE Meet the night driver|aYOQTY Unlock the media room|8HAHRN Stop the broadcast team|ePHNPp Rig the loop machine|1XXKxI Bring Ada the last tape
05 Mercy Square|Ada can end the false message for good. Help her replace it with a live roll call from every district.|aWWNAR Clear the city studio|hLLlSR Call the districts|8DQEDN Keep Ada on air|eFKNEF Shoot the repeat switch|cTRGTE Record the roll call|fUQDUZ End the broadcast
Nine districts answer in their own voices. Ada takes the first ordinary call of the morning.`,
].map((text) => {
  const [name, ...lines] = text.split('\n')
  const ending = lines.pop()
  const acts = lines.map((line) => {
    const [place, dispatch, ...tasks] = line.split('|')
    return { biome: Number(place[0]), condition: Number(place[1]), district: place.slice(3), dispatch, tasks }
  })
  return { name, acts, ending }
})
