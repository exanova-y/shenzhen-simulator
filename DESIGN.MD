## Shenzhen Huaqiangbei electronics market Monopoly


### rendering:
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
gaussian splatting of many street camera footages



BOM:
https://docs.hackerfab.org/home/guides/build-a-fab-to-do#link-to-general-lab-equipment-bom

https://docs.hackerfab.org/homes


https://github.com/adam-maj/tiny-gpu

## challenges
hard to get high accuracy street map data due to phone-number pegged registration system + deanonymity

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
