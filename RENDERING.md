# How Walking Street renders a frame

[Scene.tsx](src/scene/Scene.tsx) selects **one** path at page load. The left branch covers the default street and the flooded variant. The right branch shows V2 with the [default settings](src/rendering/rendering.json). Arrows show data dependencies. Several operations can share a GPU pass.

```mermaid
flowchart TB
    scene["Scene inputs<br/>Geometry, materials, camera, weather and water"]
    waves["Four height maps generated once<br/>Two displace vertices, four shade ripples"]
    waves --> scene
    scene --> ink
    scene --> v2

    subgraph I["Ink and ink-v2 · WebGL"]
        ink["Sun shadows, ambient light and sky<br/>Optional curved and repeated street"]
        ink --> paint["Paint pass<br/>Lit color and depth"]
        ink --> normals["Normal pass<br/>Normals and material tags"]
        ink -.-> sky["Curved world only<br/>Separate sky texture"]
        paint --> composite
        normals --> composite
        sky -.-> composite
        composite["One full-screen shader<br/>Water reflections and marble bounce<br/>Depth and normal outlines"]
        composite --> finish["Paper grain, foliage glow and haze<br/>sRGB output at adaptive resolution"]
    end

    subgraph V["V2 · WebGPU with WebGL 2 fallback"]
        v2["Four sun shadow cascades<br/>Painted sky and exponential fog"]
        v2 --> camera["Lit scene and G-buffer<br/>Color, depth, normals, albedo,<br/>metalness, roughness and motion"]
        camera --> direct["Sun contact shadows"]
        camera --> bounce["Diffuse bounce<br/>SSGI and denoising"]
        camera --> ao["Ambient occlusion<br/>GTAO"]
        camera --> refl["Glossy reflections<br/>SSR"]
        bounce --> indirect["Tinted bounce × albedo × visibility"]
        ao --> indirect
        direct --> sum["Combine shaded scene,<br/>indirect light and reflections"]
        indirect --> sum
        refl --> sum
        sum --> grade["Grade, AgX, sRGB and palette LUT<br/>Restore ungraded sky"]
        grade --> aa["Temporal antialiasing at 1×"]
        camera -.->|Depth and motion| aa
    end

    finish --> hud["Canvas with React HUD"]
    aa --> hud
    classDef screen fill:#e2e9ff,stroke:#3955bd,color:#172850
    class composite,direct,bounce,ao,refl,aa screen
```

Blue highlights screen-space effects. Neither path uses a ray-tracing scene. In the console reference, solid blue instead identifies rays tested against a bounding volume hierarchy (BVH), a spatial index of scene geometry.

## Where the console reference differs

| Stage | Walking Street | Console reference |
| --- | --- | --- |
| Visibility and direct light | Ink draws color and normals separately. V2 writes lit color and material buffers together. Both use shadow maps. | Camera G-buffer, clustered local lights and shadow maps, plus a simplified BVH updated for moving objects. |
| Diffuse light | Ink gathers one bounce on nearby marble. V2 gathers a scene-wide screen-space bounce and applies ambient occlusion to that bounce. | Reduced-resolution rays sample geometry in the BVH, including surfaces outside the camera view. |
| Glossy reflections | Ink traces the water against camera depth. V2 adds half-resolution screen-space reflections to glossy surfaces. Water also reflects a painted sky. | Low-resolution BVH reflections with screen-space detail and extra views for planar mirrors. |
| Water and glass | The scene materials shade water and glass. Neither water path samples the opaque scene through a refracted ray. | A later water pass refracts the lit opaque image and adds screen-space and traced reflections. |
| Atmosphere | Ink uses a sky shader, painted clouds and distance haze in curved worlds. V2 uses a sky dome and exponential fog. | Shadowed volumetric fog and raymarched clouds composite by depth. |
| Skin and hair | V2 approximates scattering with per-channel wrap lighting. Hair uses scene geometry. | A masked skin blur and a separate strand-hair pass. |
| Presentation | Ink adjusts pixel density. V2 grades and palette-maps the image before temporal antialiasing. React draws the HUD. | HDR scene image followed by upscaling, camera effects, film treatment and UI. |

**What to look for at the canal.** Keep a building’s reflection in view and tilt down until the building leaves the top of the screen. The camera buffers lose the facade, so its reflection can fade into sky. A BVH can still provide a hit if the simplified scene contains that facade. The same visibility limit applies to light bouncing from off-screen objects onto the marble.

## Inspect the implementation

Run `pnpm dev`. Open [Ink](http://localhost:5173/?optics=ink), [flooded Ink](http://localhost:5173/?optics=ink-v2) or [V2](http://localhost:5173/?optics=v2). In development, isolate V2 [bounce](http://localhost:5173/?optics=v2&stage=gi), [occlusion](http://localhost:5173/?optics=v2&stage=ao) or the [scene with reflections](http://localhost:5173/?optics=v2&stage=reflected).

- [Ink passes](src/rendering/ink/InkPass.tsx) and [composite shader](src/rendering/ink/ink.glsl.ts) use the normal buffer’s alpha to identify foliage, water, marble and ordinary solids.
- [Canal reflections](src/rendering/ink/canalReflection.glsl.ts) fade from 35 to 65 m of view depth. [Marble lighting](src/rendering/ink/planterLight.glsl.ts) fades from 10 to 25 m. [Baked contact shading](src/scene/MarbleRims.tsx) remains on the rim.
- [V2 frame graph](src/rendering/photoreal/chain.ts) combines contact-shadowed color, occluded bounce and reflections. The [pipeline](src/rendering/photoreal/Pipeline.tsx) updates their settings each frame. SSGI, GTAO and SSR each default to half width and half height.
