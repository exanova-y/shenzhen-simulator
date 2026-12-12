## Shenzhen Huaqiangbei electronics market 

plans as of dec 5:
- edit materials and place shrubs correctly using a library
- rendering pipeline in tsl gui
- context separation

three.js
- ink
- v2 uses WebGPU for processing
- Lil GUI

OpenStreetMap
AmbientCG obj files

## UI
![](public/audio-map-mockup.png)



## refactor
delineations
 - game controller: changes between states
 - economics: sets price using a matrix between store and items. gets the price from game controller
 - acoustics: use some design patterns
 - rendering (based on a json), then render
 - physics. probably called by particular game states
 - display. contains hud and game state display
 - keyboard input

miscellaneous
- reticle: maybe delete
- governor: these files are temporary and should probably be in a claude directory
LOD.tsx, also Near.tsx - also ties into src/scene/stand.ts
- Irresponsibility score - together wtih conscience
- Headwear from hats to Arab Drapes should be one script
- PSA and loudspeaker should be one script 
- Paint: delete? and use the rendering pipeline?
src/street
- the notice can be merged with something
- Plants.tsx and Greenery.tsx (use this name) are duplicates?
- Colour Theme - probably use main.css
- not clear what src/scene/resume.tsx is doing. delete or merge

src/scene
- Grandpa flautist should be in one tsx. if exceeded 180 lines then just name flautistSpeechBubble.tsx for example
- similarly, we can have e.g. jensenAwareness or jensenSpeech etc
torus rather than topology

Player enters the game with 200 RMB. Burn rate is 45 RMB/day

## Prompt and game mechanics: 
Welcome to Shenzhen! 
Press WASD to walk. Use arrows to look around. Try to find Jensen

After stealing GPU:
prompt: What can you do with these GPUs?

When player has stolen a phone
prompt: I mean maybe we can tear it down

when player has phone and screwdriver
(option to tear it down)

If cash drops to 100:
- the great thing is, anyone can sign up to deliver food.
chance of accidents = 40%. 
randomly generate points from A to B


If cash drops below 0:
- game is over after 3 days of no food. each day of no food, the screen becomes more black and fuzzy

## economics
- Player can steal GPU
- resell it at different stores, showing a range between low and high market prices 
- There is a steady burn rate of living in Shenzhen, where per day is 45 RMB


To implement:
- Player can ask for a minimum wage job, 25.4 RMB per hour, but gets bored quickly

## engineering
- Steal Pedestrian phones
- Buy soldering iron, screw set and dissemble phones

Phone dissembling takes 30 seconds. the user would see a green progress bar (like cutting a tree in minecraft)
iPhone 13 baseline model:
- OLED, 277 CNY
- Logic board 
- Camera module 297 CNY
- Aluminum or titanium chasis 100 CNY
- Lithium-ion battery (lightweight) 200 CNY
- charging coil 140 CNY
- Miscellaneous sensors 34 CNY

## materials
repair
Aoyue/Yihua soldering station, hot air gun, copper wire, precision tweezers, PCB holder, desoldering gun, or an air duster

measurement
Oscilloscope, multimeter, function generator, logic analyzer, DC power supply, spectrum analyzer, vector network analyzer.

workshop
Drill press, lathe, calipers, micrometer, torque wrench, CNC mill, vise, angle grinder.


## Types of stores:
- components
- hardware
- instruments
- computer and phone hardware
- materials
- robotics
- food

## equipment catalogue
| Equipment | USD | CNY | Capability |
|---|---:|---:|---|
| Hot plate | $125 | ¥875 | Baking, heating |
| Vacuum spin coater V1 | $200 | ¥1,400 | Thin-film coating |
| Basic tube furnace V1 | $200 | ¥1,400 | Thermal processing |
| Piezo nanopositioner | $500 | ¥3,500 | Precision motion |
| Electroless plating setup | $500 | ¥3,500 | Metal deposition |
| DIY source measure unit (SMU) | $800 | ¥5,600 | Electrical characterization |
| Lithography stepper V2 | $3,015 | ¥21,105 | Micropatterning |
| Thermal evaporator | $15,000 | ¥105,000 | Metal deposition |
| Commercial probe station V1 | $15,800 | ¥110,600 | Chip testing |
| Plasma etcher | $17,400 | ¥121,800 | Plasma processing |
| RF sputtering system | $18,400 | ¥128,800 | Thin-film deposition |
| Optical spectrometer | Not listed | — | Optical characterization |
| Atomic layer deposition system | Separately documented | — | Nanoscale film deposition |



### rendering:

For shrubs: 
https://ambientcg.com/view?id=Marble016
Hedges
- Viburnum 
- lxora flowering beds
- Loropetalum
![](public/rendering-pipeline-ui-mockup)

I want to change the road to have 3d depth including these bricks https://ambientcg.com/view?id=Bricks113B for vertical tiles and these https://ambientcg.com/view?id=Tiles140 for the more gray tiles

  
graphics performance
30 - 60 fps means 16.7 ms per frame. this number is not stable but oscillates based on rendering condition, so that rendering could be stable.


agent 1:
- directional shadows, where light rays travel across an entire scene in parallel
- ambient occlusion: contact shadows, and the tucked in corners receive less light
- HDRI lighting (using 360 degrees to illuminate)
- tone mapping. AgXToneMapping
don't increase ambient light, but increase direct sunlight and better indirect illumination

agent 2 works on:
- water: more fresnel dependent reflectance and blue sky reflection
- window: should have environmental reflections and HDRI
- vegetation: include light transmission with subsurface scattering

The player is spawned in an open world

Initial actions:
- Steal phone
- Steal GPU and resell
All cost in US dollars

They can assemble a hackerfab and play monopoly!

### ideas:
gaussian splatting of many street camera footages. and then can do style transfer
422.5s -> 4225 frames at 1920 x 1080
1. sampling
2. feature finding
3. colmap to solve for camera
4. gaussian splat
nerfstudio, colmap, gsplat
COLMAP is a classical photogrammetry pipeline that estimates camera poses and builds 3D point clouds/meshes from photos, whereas Nerfstudio is a modular framework for training neural radiance fields (NeRFs) and 3D Gaussian Splatting models for novel-view synthesis. Rather than competing head-to-head, they usually work together: COLMAP often computes camera poses and initial points that Nerfstudio uses to train 3D scenes.


BOM:
https://docs.hackerfab.org/home/guides/build-a-fab-to-do#link-to-general-lab-equipment-bom

https://docs.hackerfab.org/homes


https://github.com/adam-maj/tiny-gpu

## challenges
hard to get high accuracy street map data due to phone-number pegged registration system + deanonymity. in addition, the walking street usually does not have a 3d map recorded by cars.

Idea:
- get the storefront name. 
for each store, have:
- store type
- geometry
and then generate these in the simulation, excluding any secondary or tetiary text in addition to store name


Issues to fix:
- Acoustics. People calling should not have the option to "stop scrolling your phone."
- The arab's headscarf radius is too big
- the spotify does not play through loudspeakers
- when people get jensen's gpu, there could be an indicator that says "great! you are eating jensen. now resell it."

## Acoustics
- good quality when near lod 0 around sound speaker
- doppler shift, and simulated reflection from nearby skyscrapers and distance
-  attenuation in addition to existing hrtf spatializatio


mopeds do not cross into shrubs. the honk loudness gets louder if they're closer by. they disappear outside of the first lod radius

include delivery drones. drones could fly between any given person, storefront, and rooftop zipline or shack. the player when flying would need to avoid delivery drones.

the boat swims between bounded regions and does not cross the region

yudkowsky's hair needs to be outside his head



Rendering:
Aim for 60 FPS, meaning 16.7 ms per frame
