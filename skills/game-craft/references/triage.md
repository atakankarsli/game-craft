# Symptom Triage Map

Match what looks or feels wrong in the running game to the exact named technique(s), 12-frame visual sheet, and verification check. Or run:

```bash
node <skill-dir>/scripts/craft-lookup.mjs --symptom "<what looks wrong>"
```

| Symptom / Complaint | Technique(s) | Reference |
| --- | --- | --- |
| 120hz | `spatial-hash-fixed-timestep` (Spatial Hashing & Fixed-Timestep Interpolation) | [Rendering](08-rendering-tricks.md) |
| 2d looks flat | `multiplane-parallax` (Multi-Plane Depth & Parallax) | [Camera](05-camera-staging.md) |
| accessibility | `tactile-state-feedback` (Tactile State Feedback & Reduced Motion) | [Game Feel](02-game-feel-juice.md) |
| additive | `daylight-impact-backdrop` (Daylight Impact Backdrop) | [VFX](06-vfx-living-worlds.md) |
| aim assist | `iframes-target-assist` (I-Frames & Soft Target Assist) | [Game Feel](02-game-feel-juice.md) |
| aliasing | `mip-aniso` (Mipmapping & Anisotropic Filtering) | [Rendering](08-rendering-tricks.md) |
| all at once | `stagger-pitch-ladder` (Choreographed Stagger & Pitch Ladder) | [Game Feel](02-game-feel-juice.md) |
| alpha sorting | `bayer-dither` (Bayer Ordered Dithering) | [Shaders](04-shaders-surfaces.md) |
| aspect ratio | `portrait-fov-trap` (Portrait 9:16 FOV Trap) | [Camera](05-camera-staging.md) |
| awkward composition | `composition-thirds` (Thirds, Lead Room & Planimetric Symmetry) | [Camera](05-camera-staging.md) |
| backlit | `subsurface-scattering` (Subsurface Scattering (Backlit)) | [Shaders](04-shaders-surfaces.md) |
| bad rocks | `sdf-plane-cut-rocks` (SDF Sculpting & Plane-Cut Rocks) | [Procedural](07-procedural-craft.md) |
| balloon | `squash-stretch-volume` (Volume-Preserving Squash & Stretch) | [Animation](01-animation-rigging.md) |
| batching | `trim-sheets` (Trim Sheets & Shared-Material Architecture) | [Rendering](08-rendering-tricks.md) |
| behind wall | `occluder-cutout` (Camera Occluder Cutout) | [Camera](05-camera-staging.md) |
| birds | `boids` (Boids Flocking) | [Procedural](07-procedural-craft.md) |
| black ao | `hemisphere-ao` (Hemisphere Bounce & Warm-Tinted AO) | [Lighting](03-lighting-atmosphere.md) |
| black edge | `wrapped-lighting` (Wrapped Lighting & Warm Terminator) | [Lighting](03-lighting-atmosphere.md) |
| black shadows | `chromatic-shadows` (Chromatic Shadows: Warm Key, Cool Fill) | [Lighting](03-lighting-atmosphere.md) |
| blends in | `rim-fresnel` (Contre-Jour Rim Light & Fresnel) | [Lighting](03-lighting-atmosphere.md) |
| blink out | `dissolve-ember` (Noise Dissolve + HDR Ember Edge) | [VFX](06-vfx-living-worlds.md) |
| blob | `silhouette-test` (150 px Silhouette Test & Figure-Ground) | [Camera](05-camera-staging.md) |
| blobby | `sdf-smin` (Analytic SDF Shapes & Smooth-Min), `sdf-plane-cut-rocks` (SDF Sculpting & Plane-Cut Rocks) | [VFX](06-vfx-living-worlds.md), [Procedural](07-procedural-craft.md) |
| blocky noise | `noise-fields` (Perlin, Simplex & Worley Noise) | [Procedural](07-procedural-craft.md) |
| blown out | `filmic-rolloff` (Filmic Highlight Roll-Off & Split Toning) | [Shaders](04-shaders-surfaces.md) |
| blurry | `inverted-hull-outline` (Inverted-Hull Ink & Painterly Dab Pass) | [Shaders](04-shaders-surfaces.md) |
| blurry cliffs | `triplanar` (World-Space Triplanar Mapping) | [Shaders](04-shaders-surfaces.md) |
| blurry floor | `mip-aniso` (Mipmapping & Anisotropic Filtering) | [Rendering](08-rendering-tricks.md) |
| blurry text | `msdf-typography` (MSDF / SDF Typography) | [Rendering](08-rendering-tricks.md) |
| boring background | `multiplane-parallax` (Multi-Plane Depth & Parallax) | [Camera](05-camera-staging.md) |
| boring boss | `telegraphing` (Telegraphing: Windup → Active → Recovery) | [Game Feel](02-game-feel-juice.md) |
| boring camera | `focal-dolly-zoom` (Focal Length Compression & Dolly Zoom) | [Camera](05-camera-staging.md) |
| boring collect | `magnet-loot` (Magnetized Loot: Pop · Hover · Zip · Punch) | [Game Feel](02-game-feel-juice.md) |
| boring environment | `ambient-fauna` (Ambient Fauna & Responsive Detail) | [VFX](06-vfx-living-worlds.md) |
| boring framing | `composition-thirds` (Thirds, Lead Room & Planimetric Symmetry) | [Camera](05-camera-staging.md) |
| boring light | `god-rays` (Crepuscular God Rays & Dust Motes) | [Lighting](03-lighting-atmosphere.md) |
| boring noise | `domain-warping` (Domain Warping f(p + f(p))) | [Procedural](07-procedural-craft.md) |
| boring palette | `colour-script-halation` (Colour Script, Halation & Chromatic Offset) | [Shaders](04-shaders-surfaces.md) |
| boring pose | `line-of-action` (Line of Action & Contrapposto) | [Animation](01-animation-rigging.md) |
| boring reward | `stagger-pitch-ladder` (Choreographed Stagger & Pitch Ladder) | [Game Feel](02-game-feel-juice.md) |
| boring top-down | `tilt-shift-dof` (Tilt-Shift Miniature & DOF Band) | [Camera](05-camera-staging.md) |
| busy | `aerial-perspective` (Aerial Perspective & Height Fog), `notan-chroma-floor` (Notan 3-Value Grouping & Chroma Floor), `tilt-shift-dof` (Tilt-Shift Miniature & DOF Band) | [Lighting](03-lighting-atmosphere.md), [Shaders](04-shaders-surfaces.md), [Camera](05-camera-staging.md) |
| busy leaves | `radial-foliage-normals` (Radial / Transferred Foliage Normals) | [Shaders](04-shaders-surfaces.md) |
| buzzy | `trauma-shake` (Trauma² Perlin Screen Shake) | [Game Feel](02-game-feel-juice.md) |
| camera lag | `camera-deadzone-lookahead` (Camera Deadzone & Velocity Look-Ahead) | [Camera](05-camera-staging.md) |
| can't morph | `sdf-smin` (Analytic SDF Shapes & Smooth-Min) | [VFX](06-vfx-living-worlds.md) |
| can't see ahead | `camera-deadzone-lookahead` (Camera Deadzone & Velocity Look-Ahead) | [Camera](05-camera-staging.md) |
| can't see character | `occluder-cutout` (Camera Occluder Cutout) | [Camera](05-camera-staging.md) |
| can't see spell | `daylight-impact-backdrop` (Daylight Impact Backdrop) | [VFX](06-vfx-living-worlds.md) |
| can't tell apart | `silhouette-test` (150 px Silhouette Test & Figure-Ground) | [Camera](05-camera-staging.md) |
| cardboard | `aerial-perspective` (Aerial Perspective & Height Fog), `subsurface-scattering` (Subsurface Scattering (Backlit)) | [Lighting](03-lighting-atmosphere.md), [Shaders](04-shaders-surfaces.md) |
| centered | `composition-thirds` (Thirds, Lead Room & Planimetric Symmetry) | [Camera](05-camera-staging.md) |
| cg look | `wrapped-lighting` (Wrapped Lighting & Warm Terminator) | [Lighting](03-lighting-atmosphere.md) |
| character design | `silhouette-test` (150 px Silhouette Test & Figure-Ground) | [Camera](05-camera-staging.md) |
| character disappears | `rim-fresnel` (Contre-Jour Rim Light & Fresnel) | [Lighting](03-lighting-atmosphere.md) |
| cheap | `telegraphing` (Telegraphing: Windup → Active → Recovery) | [Game Feel](02-game-feel-juice.md) |
| cheap death | `coyote-jump-buffer` (Coyote Time & Jump Buffering), `dissolve-ember` (Noise Dissolve + HDR Ember Edge) | [Game Feel](02-game-feel-juice.md), [VFX](06-vfx-living-worlds.md) |
| cheap hit | `hitbox-forgiveness` (Hitbox Forgiveness & Input Cancelling) | [Game Feel](02-game-feel-juice.md) |
| cheap material | `matcap` (Single-Sample Matcap Shading) | [Shaders](04-shaders-surfaces.md) |
| cheap shake | `trauma-shake` (Trauma² Perlin Screen Shake) | [Game Feel](02-game-feel-juice.md) |
| cheap ui | `anticipation-overshoot` (Anticipation, Overshoot & Settle) | [Animation](01-animation-rigging.md) |
| choppy | `smear-frames` (Smear Frames & Motion Arcs), `stepped-on-twos` (Stepped Keys / Animating on 2s) | [Animation](01-animation-rigging.md) |
| clipped | `filmic-rolloff` (Filmic Highlight Roll-Off & Split Toning) | [Shaders](04-shaders-surfaces.md) |
| clipping | `ik-foot-locking` (Inverse Kinematics & Foot Locking) | [Animation](01-animation-rigging.md) |
| clumps | `poisson-disc` (Poisson-Disc Sampling) | [Procedural](07-procedural-craft.md) |
| clunky | `hitbox-forgiveness` (Hitbox Forgiveness & Input Cancelling) | [Game Feel](02-game-feel-juice.md) |
| clunky combat | `iframes-target-assist` (I-Frames & Soft Target Assist) | [Game Feel](02-game-feel-juice.md) |
| cluttered | `stagger-pitch-ladder` (Choreographed Stagger & Pitch Ladder), `tilt-shift-dof` (Tilt-Shift Miniature & DOF Band) | [Game Feel](02-game-feel-juice.md), [Camera](05-camera-staging.md) |
| cluttered background | `aerial-perspective` (Aerial Perspective & Height Fog) | [Lighting](03-lighting-atmosphere.md) |
| coins | `magnet-loot` (Magnetized Loot: Pop · Hover · Zip · Punch) | [Game Feel](02-game-feel-juice.md) |
| confetti | `radial-foliage-normals` (Radial / Transferred Foliage Normals) | [Shaders](04-shaders-surfaces.md) |
| confusing | `tactile-state-feedback` (Tactile State Feedback & Reduced Motion) | [Game Feel](02-game-feel-juice.md) |
| contrast | `key-fill-ratio` (Key-to-Fill Lighting Ratio) | [Lighting](03-lighting-atmosphere.md) |
| cramped | `composition-thirds` (Thirds, Lead Room & Planimetric Symmetry) | [Camera](05-camera-staging.md) |
| crawling texture | `mip-aniso` (Mipmapping & Anisotropic Filtering) | [Rendering](08-rendering-tricks.md) |
| crease | `sdf-smin` (Analytic SDF Shapes & Smooth-Min) | [VFX](06-vfx-living-worlds.md) |
| creepy | `blend-shapes-lookat` (Blend Shapes & Procedural Look-At) | [Animation](01-animation-rigging.md) |
| cropped | `portrait-fov-trap` (Portrait 9:16 FOV Trap) | [Camera](05-camera-staging.md) |
| crushed | `key-fill-ratio` (Key-to-Fill Lighting Ratio) | [Lighting](03-lighting-atmosphere.md) |
| cut off | `portrait-fov-trap` (Portrait 9:16 FOV Trap) | [Camera](05-camera-staging.md) |
| cut off particles | `soft-particles` (Depth-Faded Soft Particles) | [VFX](06-vfx-living-worlds.md) |
| dark scene | `rim-fresnel` (Contre-Jour Rim Light & Fresnel), `practicals-inverse-square` (Motivated Practicals & Inverse-Square Pools) | [Lighting](03-lighting-atmosphere.md) |
| daytime vfx | `daylight-impact-backdrop` (Daylight Impact Backdrop) | [VFX](06-vfx-living-worlds.md) |
| dead eyes | `blend-shapes-lookat` (Blend Shapes & Procedural Look-At) | [Animation](01-animation-rigging.md) |
| dead leaves | `subsurface-scattering` (Subsurface Scattering (Backlit)) | [Shaders](04-shaders-surfaces.md) |
| dead stop | `anticipation-overshoot` (Anticipation, Overshoot & Settle) | [Animation](01-animation-rigging.md) |
| dead world | `ambient-fauna` (Ambient Fauna & Responsive Detail) | [VFX](06-vfx-living-worlds.md) |
| depth unclear | `contact-shadows` (Contact Shadows & Altitude-Scaled Blobs) | [Lighting](03-lighting-atmosphere.md) |
| desaturated | `chromatic-shadows` (Chromatic Shadows: Warm Key, Cool Fill) | [Lighting](03-lighting-atmosphere.md) |
| despawn | `dissolve-ember` (Noise Dissolve + HDR Ember Edge) | [VFX](06-vfx-living-worlds.md) |
| digital | `colour-script-halation` (Colour Script, Halation & Chromatic Offset) | [Shaders](04-shaders-surfaces.md) |
| diorama | `tilt-shift-dof` (Tilt-Shift Miniature & DOF Band) | [Camera](05-camera-staging.md) |
| dirty | `chromatic-shadows` (Chromatic Shadows: Warm Key, Cool Fill) | [Lighting](03-lighting-atmosphere.md) |
| dirty ao | `hemisphere-ao` (Hemisphere Bounce & Warm-Tinted AO) | [Lighting](03-lighting-atmosphere.md) |
| disappear | `dissolve-ember` (Noise Dissolve + HDR Ember Edge) | [VFX](06-vfx-living-worlds.md) |
| distorted | `focal-dolly-zoom` (Focal Length Compression & Dolly Zoom) | [Camera](05-camera-staging.md) |
| dotted | `ribbon-trails` (Tapered Ribbon Trails & Velocity Sparks) | [VFX](06-vfx-living-worlds.md) |
| double tap | `tactile-state-feedback` (Tactile State Feedback & Reduced Motion) | [Game Feel](02-game-feel-juice.md) |
| doubled | `smear-frames` (Smear Frames & Motion Arcs) | [Animation](01-animation-rigging.md) |
| drags | `stagger-pitch-ladder` (Choreographed Stagger & Pitch Ladder) | [Game Feel](02-game-feel-juice.md) |
| draw calls | `trim-sheets` (Trim Sheets & Shared-Material Architecture) | [Rendering](08-rendering-tricks.md) |
| dull | `chromatic-shadows` (Chromatic Shadows: Warm Key, Cool Fill) | [Lighting](03-lighting-atmosphere.md) |
| dull colours | `notan-chroma-floor` (Notan 3-Value Grouping & Chroma Floor) | [Shaders](04-shaders-surfaces.md) |
| dull forest | `god-rays` (Crepuscular God Rays & Dust Motes) | [Lighting](03-lighting-atmosphere.md) |
| eaten input | `coyote-jump-buffer` (Coyote Time & Jump Buffering) | [Game Feel](02-game-feel-juice.md) |
| empty | `ambient-fauna` (Ambient Fauna & Responsive Detail) | [VFX](06-vfx-living-worlds.md) |
| empty air | `god-rays` (Crepuscular God Rays & Dust Motes) | [Lighting](03-lighting-atmosphere.md) |
| expensive shader | `matcap` (Single-Sample Matcap Shading) | [Shaders](04-shaders-surfaces.md) |
| fake flock | `boids` (Boids Flocking) | [Procedural](07-procedural-craft.md) |
| fake grass | `wind-field` (Global Wind Field & Gust Bands) | [VFX](06-vfx-living-worlds.md) |
| fake light | `practicals-inverse-square` (Motivated Practicals & Inverse-Square Pools) | [Lighting](03-lighting-atmosphere.md) |
| fake sky | `domain-warping` (Domain Warping f(p + f(p))) | [Procedural](07-procedural-craft.md) |
| fake terrain | `noise-fields` (Perlin, Simplex & Worley Noise) | [Procedural](07-procedural-craft.md) |
| fake water | `flow-map-foam` (Dual-Phase Flow Maps & Shoreline Foam) | [VFX](06-vfx-living-worlds.md) |
| feet in ground | `ik-foot-locking` (Inverse Kinematics & Foot Locking) | [Animation](01-animation-rigging.md) |
| fish | `boids` (Boids Flocking) | [Procedural](07-procedural-craft.md) |
| fisheye | `focal-dolly-zoom` (Focal Length Compression & Dolly Zoom) | [Camera](05-camera-staging.md) |
| flat | `rim-fresnel` (Contre-Jour Rim Light & Fresnel), `aerial-perspective` (Aerial Perspective & Height Fog), `god-rays` (Crepuscular God Rays & Dust Motes), `key-fill-ratio` (Key-to-Fill Lighting Ratio), `matcap` (Single-Sample Matcap Shading), `inverted-hull-outline` (Inverted-Hull Ink & Painterly Dab Pass), `tilt-shift-dof` (Tilt-Shift Miniature & DOF Band), `multiplane-parallax` (Multi-Plane Depth & Parallax) | [Lighting](03-lighting-atmosphere.md), [Shaders](04-shaders-surfaces.md), [Camera](05-camera-staging.md) |
| flat ambient | `hemisphere-ao` (Hemisphere Bounce & Warm-Tinted AO) | [Lighting](03-lighting-atmosphere.md) |
| flat background | `focal-dolly-zoom` (Focal Length Compression & Dolly Zoom) | [Camera](05-camera-staging.md) |
| flat dissolve | `dissolve-ember` (Noise Dissolve + HDR Ember Edge) | [VFX](06-vfx-living-worlds.md) |
| flat light | `practicals-inverse-square` (Motivated Practicals & Inverse-Square Pools) | [Lighting](03-lighting-atmosphere.md) |
| flat reward | `stagger-pitch-ladder` (Choreographed Stagger & Pitch Ladder), `magnet-loot` (Magnetized Loot: Pop · Hover · Zip · Punch) | [Game Feel](02-game-feel-juice.md) |
| flat skin | `subsurface-scattering` (Subsurface Scattering (Backlit)) | [Shaders](04-shaders-surfaces.md) |
| flat white | `filmic-rolloff` (Filmic Highlight Roll-Off & Split Toning) | [Shaders](04-shaders-surfaces.md) |
| flicker | `smear-frames` (Smear Frames & Motion Arcs), `mip-aniso` (Mipmapping & Anisotropic Filtering) | [Animation](01-animation-rigging.md), [Rendering](08-rendering-tricks.md) |
| floating | `ik-foot-locking` (Inverse Kinematics & Foot Locking), `hemisphere-ao` (Hemisphere Bounce & Warm-Tinted AO), `contact-shadows` (Contact Shadows & Altitude-Scaled Blobs) | [Animation](01-animation-rigging.md), [Lighting](03-lighting-atmosphere.md) |
| floaty | `stepped-on-twos` (Stepped Keys / Animating on 2s), `motion-matching-inertialization` (Motion Matching & Inertialization) | [Animation](01-animation-rigging.md) |
| floaty combat | `hitstop` (Hitstop / Freeze Frame) | [Game Feel](02-game-feel-juice.md) |
| floppy | `spring-follow-through` (Second-Order Springs & Follow-Through) | [Animation](01-animation-rigging.md) |
| fog | `soft-particles` (Depth-Faded Soft Particles) | [VFX](06-vfx-living-worlds.md) |
| foot sliding | `ik-foot-locking` (Inverse Kinematics & Foot Locking), `root-motion-additive` (Root Motion & Additive Masked Layers) | [Animation](01-animation-rigging.md) |
| forest | `poisson-disc` (Poisson-Disc Sampling) | [Procedural](07-procedural-craft.md) |
| frame rate dependent | `spatial-hash-fixed-timestep` (Spatial Hashing & Fixed-Timestep Interpolation) | [Rendering](08-rendering-tricks.md) |
| framing | `composition-thirds` (Thirds, Lead Room & Planimetric Symmetry) | [Camera](05-camera-staging.md) |
| fuzzy ui | `msdf-typography` (MSDF / SDF Typography) | [Rendering](08-rendering-tricks.md) |
| gappy trail | `ribbon-trails` (Tapered Ribbon Trails & Velocity Sparks) | [VFX](06-vfx-living-worlds.md) |
| generic | `silhouette-test` (150 px Silhouette Test & Figure-Ground) | [Camera](05-camera-staging.md) |
| generic clouds | `domain-warping` (Domain Warping f(p + f(p))) | [Procedural](07-procedural-craft.md) |
| ghibli | `radial-foliage-normals` (Radial / Transferred Foliage Normals) | [Shaders](04-shaders-surfaces.md) |
| glued on | `spring-follow-through` (Second-Order Springs & Follow-Through) | [Animation](01-animation-rigging.md) |
| goo | `sdf-smin` (Analytic SDF Shapes & Smooth-Min) | [VFX](06-vfx-living-worlds.md) |
| gpu bound | `hi-z-occlusion` (Hi-Z Depth-Pyramid Occlusion Culling), `meshlets-cluster-lod` (Meshlets & Cluster LOD) | [Rendering](08-rendering-tricks.md) |
| grading | `colour-script-halation` (Colour Script, Halation & Chromatic Offset) | [Shaders](04-shaders-surfaces.md) |
| grey | `hemisphere-ao` (Hemisphere Bounce & Warm-Tinted AO), `notan-chroma-floor` (Notan 3-Value Grouping & Chroma Floor) | [Lighting](03-lighting-atmosphere.md), [Shaders](04-shaders-surfaces.md) |
| grey shadows | `chromatic-shadows` (Chromatic Shadows: Warm Key, Cool Fill) | [Lighting](03-lighting-atmosphere.md) |
| grid | `poisson-disc` (Poisson-Disc Sampling) | [Procedural](07-procedural-craft.md) |
| grid artifacts | `noise-fields` (Perlin, Simplex & Worley Noise) | [Procedural](07-procedural-craft.md) |
| hard edges | `soft-particles` (Depth-Faded Soft Particles), `sdf-smin` (Analytic SDF Shapes & Smooth-Min) | [VFX](06-vfx-living-worlds.md) |
| hard terminator | `wrapped-lighting` (Wrapped Lighting & Warm Terminator) | [Lighting](03-lighting-atmosphere.md) |
| harsh | `key-fill-ratio` (Key-to-Fill Lighting Ratio), `filmic-rolloff` (Filmic Highlight Roll-Off & Split Toning) | [Lighting](03-lighting-atmosphere.md), [Shaders](04-shaders-surfaces.md) |
| harsh shadow | `wrapped-lighting` (Wrapped Lighting & Warm Terminator) | [Lighting](03-lighting-atmosphere.md) |
| hdr | `filmic-rolloff` (Filmic Highlight Roll-Off & Split Toning) | [Shaders](04-shaders-surfaces.md) |
| hidden | `occluder-cutout` (Camera Occluder Cutout) | [Camera](05-camera-staging.md) |
| hidden objects drawn | `hi-z-occlusion` (Hi-Z Depth-Pyramid Occlusion Culling) | [Rendering](08-rendering-tricks.md) |
| hit during dodge | `iframes-target-assist` (I-Frames & Soft Target Assist) | [Game Feel](02-game-feel-juice.md) |
| hitbox | `hitbox-forgiveness` (Hitbox Forgiveness & Input Cancelling) | [Game Feel](02-game-feel-juice.md) |
| hovering | `ik-foot-locking` (Inverse Kinematics & Foot Locking), `contact-shadows` (Contact Shadows & Altitude-Scaled Blobs) | [Animation](01-animation-rigging.md), [Lighting](03-lighting-atmosphere.md) |
| hurtbox | `hitbox-forgiveness` (Hitbox Forgiveness & Input Cancelling) | [Game Feel](02-game-feel-juice.md) |
| ice skating | `root-motion-additive` (Root Motion & Additive Masked Layers) | [Animation](01-animation-rigging.md) |
| incoherent map | `wfc` (Wave Function Collapse) | [Procedural](07-procedural-craft.md) |
| inconsistent | `trim-sheets` (Trim Sheets & Shared-Material Architecture) | [Rendering](08-rendering-tricks.md) |
| inflating | `squash-stretch-volume` (Volume-Preserving Squash & Stretch) | [Animation](01-animation-rigging.md) |
| input lag | `coyote-jump-buffer` (Coyote Time & Jump Buffering) | [Game Feel](02-game-feel-juice.md) |
| invisible vfx | `daylight-impact-backdrop` (Daylight Impact Backdrop) | [VFX](06-vfx-living-worlds.md) |
| jagged text | `msdf-typography` (MSDF / SDF Typography) | [Rendering](08-rendering-tricks.md) |
| jelly | `spring-follow-through` (Second-Order Springs & Follow-Through) | [Animation](01-animation-rigging.md) |
| jitter | `spatial-hash-fixed-timestep` (Spatial Hashing & Fixed-Timestep Interpolation) | [Rendering](08-rendering-tricks.md) |
| jittery | `trauma-shake` (Trauma² Perlin Screen Shake) | [Game Feel](02-game-feel-juice.md) |
| jittery camera | `camera-deadzone-lookahead` (Camera Deadzone & Velocity Look-Ahead) | [Camera](05-camera-staging.md) |
| lacks punch | `stepped-on-twos` (Stepped Keys / Animating on 2s) | [Animation](01-animation-rigging.md) |
| laggy | `stepped-on-twos` (Stepped Keys / Animating on 2s) | [Animation](01-animation-rigging.md) |
| laggy button | `tactile-state-feedback` (Tactile State Feedback & Reduced Motion) | [Game Feel](02-game-feel-juice.md) |
| lava | `domain-warping` (Domain Warping f(p + f(p))) | [Procedural](07-procedural-craft.md) |
| legs freeze | `root-motion-additive` (Root Motion & Additive Masked Layers) | [Animation](01-animation-rigging.md) |
| lens | `focal-dolly-zoom` (Focal Length Compression & Dolly Zoom) | [Camera](05-camera-staging.md) |
| level generation | `wfc` (Wave Function Collapse) | [Procedural](07-procedural-craft.md) |
| lifeless | `anticipation-overshoot` (Anticipation, Overshoot & Settle), `blend-shapes-lookat` (Blend Shapes & Procedural Look-At), `line-of-action` (Line of Action & Contrapposto), `chromatic-shadows` (Chromatic Shadows: Warm Key, Cool Fill), `hemisphere-ao` (Hemisphere Bounce & Warm-Tinted AO), `ambient-fauna` (Ambient Fauna & Responsive Detail) | [Animation](01-animation-rigging.md), [Lighting](03-lighting-atmosphere.md), [VFX](06-vfx-living-worlds.md) |
| lifeless crowd | `boids` (Boids Flocking) | [Procedural](07-procedural-craft.md) |
| linear | `anticipation-overshoot` (Anticipation, Overshoot & Settle), `magnet-loot` (Magnetized Loot: Pop · Hover · Zip · Punch) | [Animation](01-animation-rigging.md), [Game Feel](02-game-feel-juice.md) |
| liquid | `sdf-smin` (Analytic SDF Shapes & Smooth-Min) | [VFX](06-vfx-living-worlds.md) |
| lod fade | `bayer-dither` (Bayer Ordered Dithering) | [Shaders](04-shaders-surfaces.md) |
| lod pop | `meshlets-cluster-lod` (Meshlets & Cluster LOD) | [Rendering](08-rendering-tricks.md) |
| lost player | `occluder-cutout` (Camera Occluder Cutout) | [Camera](05-camera-staging.md) |
| lost silhouette | `rim-fresnel` (Contre-Jour Rim Light & Fresnel) | [Lighting](03-lighting-atmosphere.md) |
| low contrast | `notan-chroma-floor` (Notan 3-Value Grouping & Chroma Floor), `silhouette-test` (150 px Silhouette Test & Figure-Ground) | [Shaders](04-shaders-surfaces.md), [Camera](05-camera-staging.md) |
| low end | `matcap` (Single-Sample Matcap Shading) | [Shaders](04-shaders-surfaces.md) |
| lumpy rocks | `sdf-plane-cut-rocks` (SDF Sculpting & Plane-Cut Rocks) | [Procedural](07-procedural-craft.md) |
| mannequin | `blend-shapes-lookat` (Blend Shapes & Procedural Look-At) | [Animation](01-animation-rigging.md) |
| map like | `tilt-shift-dof` (Tilt-Shift Miniature & DOF Band) | [Camera](05-camera-staging.md) |
| marble | `domain-warping` (Domain Warping f(p + f(p))) | [Procedural](07-procedural-craft.md) |
| mass changes | `squash-stretch-volume` (Volume-Preserving Squash & Stretch) | [Animation](01-animation-rigging.md) |
| mechanical | `anticipation-overshoot` (Anticipation, Overshoot & Settle) | [Animation](01-animation-rigging.md) |
| melting shapes | `inverted-hull-outline` (Inverted-Hull Ink & Painterly Dab Pass) | [Shaders](04-shaders-surfaces.md) |
| memory | `trim-sheets` (Trim Sheets & Shared-Material Architecture) | [Rendering](08-rendering-tricks.md) |
| mesh detail | `meshlets-cluster-lod` (Meshlets & Cluster LOD) | [Rendering](08-rendering-tricks.md) |
| messy trees | `radial-foliage-normals` (Radial / Transferred Foliage Normals) | [Shaders](04-shaders-surfaces.md) |
| metronome | `wind-field` (Global Wind Field & Gust Bands) | [VFX](06-vfx-living-worlds.md) |
| miss | `iframes-target-assist` (I-Frames & Soft Target Assist) | [Game Feel](02-game-feel-juice.md) |
| missed jump | `coyote-jump-buffer` (Coyote Time & Jump Buffering) | [Game Feel](02-game-feel-juice.md) |
| moire | `mip-aniso` (Mipmapping & Anisotropic Filtering) | [Rendering](08-rendering-tricks.md) |
| monotonous | `colour-script-halation` (Colour Script, Halation & Chromatic Offset) | [Shaders](04-shaders-surfaces.md) |
| motion sick | `trauma-shake` (Trauma² Perlin Screen Shake), `camera-deadzone-lookahead` (Camera Deadzone & Velocity Look-Ahead) | [Game Feel](02-game-feel-juice.md), [Camera](05-camera-staging.md) |
| muddy | `stagger-pitch-ladder` (Choreographed Stagger & Pitch Ladder), `chromatic-shadows` (Chromatic Shadows: Warm Key, Cool Fill), `notan-chroma-floor` (Notan 3-Value Grouping & Chroma Floor) | [Game Feel](02-game-feel-juice.md), [Lighting](03-lighting-atmosphere.md), [Shaders](04-shaders-surfaces.md) |
| mushy | `stepped-on-twos` (Stepped Keys / Animating on 2s), `inverted-hull-outline` (Inverted-Hull Ink & Painterly Dab Pass) | [Animation](01-animation-rigging.md), [Shaders](04-shaders-surfaces.md) |
| mushy blend | `motion-matching-inertialization` (Motion Matching & Inertialization) | [Animation](01-animation-rigging.md) |
| mushy hits | `hitstop` (Hitstop / Freeze Frame) | [Game Feel](02-game-feel-juice.md) |
| mushy stone | `sdf-plane-cut-rocks` (SDF Sculpting & Plane-Cut Rocks) | [Procedural](07-procedural-craft.md) |
| nanite | `meshlets-cluster-lod` (Meshlets & Cluster LOD) | [Rendering](08-rendering-tricks.md) |
| narrow view | `portrait-fov-trap` (Portrait 9:16 FOV Trap) | [Camera](05-camera-staging.md) |
| nauseous | `trauma-shake` (Trauma² Perlin Screen Shake), `camera-deadzone-lookahead` (Camera Deadzone & Velocity Look-Ahead) | [Game Feel](02-game-feel-juice.md), [Camera](05-camera-staging.md) |
| night | `practicals-inverse-square` (Motivated Practicals & Inverse-Square Pools) | [Lighting](03-lighting-atmosphere.md) |
| no atmosphere | `god-rays` (Crepuscular God Rays & Dust Motes) | [Lighting](03-lighting-atmosphere.md) |
| no build | `stagger-pitch-ladder` (Choreographed Stagger & Pitch Ladder) | [Game Feel](02-game-feel-juice.md) |
| no depth | `aerial-perspective` (Aerial Perspective & Height Fog), `god-rays` (Crepuscular God Rays & Dust Motes), `multiplane-parallax` (Multi-Plane Depth & Parallax) | [Lighting](03-lighting-atmosphere.md), [Camera](05-camera-staging.md) |
| no feedback | `tactile-state-feedback` (Tactile State Feedback & Reduced Motion) | [Game Feel](02-game-feel-juice.md) |
| no foam | `flow-map-foam` (Dual-Phase Flow Maps & Shoreline Foam) | [VFX](06-vfx-living-worlds.md) |
| no follow through | `spring-follow-through` (Second-Order Springs & Follow-Through) | [Animation](01-animation-rigging.md) |
| no glow | `subsurface-scattering` (Subsurface Scattering (Backlit)) | [Shaders](04-shaders-surfaces.md) |
| no impact | `squash-stretch-volume` (Volume-Preserving Squash & Stretch), `hitstop` (Hitstop / Freeze Frame) | [Animation](01-animation-rigging.md), [Game Feel](02-game-feel-juice.md) |
| no juice | `magnet-loot` (Magnetized Loot: Pop · Hover · Zip · Punch) | [Game Feel](02-game-feel-juice.md) |
| no life | `ambient-fauna` (Ambient Fauna & Responsive Detail) | [VFX](06-vfx-living-worlds.md) |
| no mood | `key-fill-ratio` (Key-to-Fill Lighting Ratio), `colour-script-halation` (Colour Script, Halation & Chromatic Offset) | [Lighting](03-lighting-atmosphere.md), [Shaders](04-shaders-surfaces.md) |
| no outline | `inverted-hull-outline` (Inverted-Hull Ink & Painterly Dab Pass) | [Shaders](04-shaders-surfaces.md) |
| no separation | `rim-fresnel` (Contre-Jour Rim Light & Fresnel) | [Lighting](03-lighting-atmosphere.md) |
| no shadow | `contact-shadows` (Contact Shadows & Altitude-Scaled Blobs) | [Lighting](03-lighting-atmosphere.md) |
| no speed | `ribbon-trails` (Tapered Ribbon Trails & Velocity Sparks) | [VFX](06-vfx-living-worlds.md) |
| no warning | `telegraphing` (Telegraphing: Windup → Active → Recovery) | [Game Feel](02-game-feel-juice.md) |
| noisy foliage | `radial-foliage-normals` (Radial / Transferred Foliage Normals) | [Shaders](04-shaders-surfaces.md) |
| not grounded | `contact-shadows` (Contact Shadows & Altitude-Scaled Blobs) | [Lighting](03-lighting-atmosphere.md) |
| occluded | `occluder-cutout` (Camera Occluder Cutout) | [Camera](05-camera-staging.md) |
| occlusion | `hi-z-occlusion` (Hi-Z Depth-Pyramid Occlusion Culling) | [Rendering](08-rendering-tricks.md) |
| overdraw | `bayer-dither` (Bayer Ordered Dithering), `hi-z-occlusion` (Hi-Z Depth-Pyramid Occlusion Culling) | [Shaders](04-shaders-surfaces.md), [Rendering](08-rendering-tricks.md) |
| overexposed | `filmic-rolloff` (Filmic Highlight Roll-Off & Split Toning) | [Shaders](04-shaders-surfaces.md) |
| overlapping props | `poisson-disc` (Poisson-Disc Sampling) | [Procedural](07-procedural-craft.md) |
| phone | `portrait-fov-trap` (Portrait 9:16 FOV Trap) | [Camera](05-camera-staging.md) |
| physics stutter | `spatial-hash-fixed-timestep` (Spatial Hashing & Fixed-Timestep Interpolation) | [Rendering](08-rendering-tricks.md) |
| pixelated font | `msdf-typography` (MSDF / SDF Typography) | [Rendering](08-rendering-tricks.md) |
| plastic | `wrapped-lighting` (Wrapped Lighting & Warm Terminator), `matcap` (Single-Sample Matcap Shading), `subsurface-scattering` (Subsurface Scattering (Backlit)) | [Lighting](03-lighting-atmosphere.md), [Shaders](04-shaders-surfaces.md) |
| pop | `motion-matching-inertialization` (Motion Matching & Inertialization) | [Animation](01-animation-rigging.md) |
| pop out | `dissolve-ember` (Noise Dissolve + HDR Ember Edge) | [VFX](06-vfx-living-worlds.md) |
| popping | `meshlets-cluster-lod` (Meshlets & Cluster LOD) | [Rendering](08-rendering-tricks.md) |
| portrait | `portrait-fov-trap` (Portrait 9:16 FOV Trap) | [Camera](05-camera-staging.md) |
| potato | `sdf-plane-cut-rocks` (SDF Sculpting & Plane-Cut Rocks) | [Procedural](07-procedural-craft.md) |
| pulsing | `flow-map-foam` (Dual-Phase Flow Maps & Shoreline Foam) | [VFX](06-vfx-living-worlds.md) |
| random mess | `wfc` (Wave Function Collapse) | [Procedural](07-procedural-craft.md) |
| random movement | `boids` (Boids Flocking) | [Procedural](07-procedural-craft.md) |
| recoil | `root-motion-additive` (Root Motion & Additive Masked Layers) | [Animation](01-animation-rigging.md) |
| repetitive | `noise-fields` (Perlin, Simplex & Worley Noise) | [Procedural](07-procedural-craft.md) |
| repetitive levels | `wfc` (Wave Function Collapse) | [Procedural](07-procedural-craft.md) |
| repetitive pattern | `domain-warping` (Domain Warping f(p + f(p))) | [Procedural](07-procedural-craft.md) |
| repetitive scatter | `poisson-disc` (Poisson-Disc Sampling) | [Procedural](07-procedural-craft.md) |
| rigid | `spring-follow-through` (Second-Order Springs & Follow-Through), `squash-stretch-volume` (Volume-Preserving Squash & Stretch) | [Animation](01-animation-rigging.md) |
| river | `flow-map-foam` (Dual-Phase Flow Maps & Shoreline Foam) | [VFX](06-vfx-living-worlds.md) |
| robotic | `anticipation-overshoot` (Anticipation, Overshoot & Settle), `wind-field` (Global Wind Field & Gust Bands), `boids` (Boids Flocking) | [Animation](01-animation-rigging.md), [VFX](06-vfx-living-worlds.md), [Procedural](07-procedural-craft.md) |
| rubbery | `squash-stretch-volume` (Volume-Preserving Squash & Stretch) | [Animation](01-animation-rigging.md) |
| same layout | `wfc` (Wave Function Collapse) | [Procedural](07-procedural-craft.md) |
| same look | `colour-script-halation` (Colour Script, Halation & Chromatic Offset) | [Shaders](04-shaders-surfaces.md) |
| same silhouette | `silhouette-test` (150 px Silhouette Test & Figure-Ground) | [Camera](05-camera-staging.md) |
| same value | `aerial-perspective` (Aerial Perspective & Height Fog) | [Lighting](03-lighting-atmosphere.md) |
| seam | `soft-particles` (Depth-Faded Soft Particles) | [VFX](06-vfx-living-worlds.md) |
| shimmer | `mip-aniso` (Mipmapping & Anisotropic Filtering) | [Rendering](08-rendering-tricks.md) |
| side scroller | `multiplane-parallax` (Multi-Plane Depth & Parallax) | [Camera](05-camera-staging.md) |
| skating | `ik-foot-locking` (Inverse Kinematics & Foot Locking), `root-motion-additive` (Root Motion & Additive Masked Layers) | [Animation](01-animation-rigging.md) |
| skin | `wrapped-lighting` (Wrapped Lighting & Warm Terminator) | [Lighting](03-lighting-atmosphere.md) |
| sliding | `ik-foot-locking` (Inverse Kinematics & Foot Locking), `root-motion-additive` (Root Motion & Additive Masked Layers), `contact-shadows` (Contact Shadows & Altitude-Scaled Blobs) | [Animation](01-animation-rigging.md), [Lighting](03-lighting-atmosphere.md) |
| sliding texture | `flow-map-foam` (Dual-Phase Flow Maps & Shoreline Foam) | [VFX](06-vfx-living-worlds.md) |
| slime | `sdf-smin` (Analytic SDF Shapes & Smooth-Min) | [VFX](06-vfx-living-worlds.md) |
| slow city | `hi-z-occlusion` (Hi-Z Depth-Pyramid Occlusion Culling) | [Rendering](08-rendering-tricks.md) |
| slow collision | `spatial-hash-fixed-timestep` (Spatial Hashing & Fixed-Timestep Interpolation) | [Rendering](08-rendering-tricks.md) |
| slow lighting | `matcap` (Single-Sample Matcap Shading) | [Shaders](04-shaders-surfaces.md) |
| slow looking | `ribbon-trails` (Tapered Ribbon Trails & Velocity Sparks) | [VFX](06-vfx-living-worlds.md) |
| sluggish | `motion-matching-inertialization` (Motion Matching & Inertialization) | [Animation](01-animation-rigging.md) |
| smeared | `inverted-hull-outline` (Inverted-Hull Ink & Painterly Dab Pass) | [Shaders](04-shaders-surfaces.md) |
| smeared texture | `triplanar` (World-Space Triplanar Mapping) | [Shaders](04-shaders-surfaces.md) |
| smoke clipping | `soft-particles` (Depth-Faded Soft Particles) | [VFX](06-vfx-living-worlds.md) |
| snap | `motion-matching-inertialization` (Motion Matching & Inertialization) | [Animation](01-animation-rigging.md) |
| soft hits | `hitstop` (Hitstop / Freeze Frame) | [Game Feel](02-game-feel-juice.md) |
| sooty | `hemisphere-ao` (Hemisphere Bounce & Warm-Tinted AO) | [Lighting](03-lighting-atmosphere.md) |
| sorting | `bayer-dither` (Bayer Ordered Dithering) | [Shaders](04-shaders-surfaces.md) |
| speckled trees | `radial-foliage-normals` (Radial / Transferred Foliage Normals) | [Shaders](04-shaders-surfaces.md) |
| sprite clipping | `soft-particles` (Depth-Faded Soft Particles) | [VFX](06-vfx-living-worlds.md) |
| stairs | `ik-foot-locking` (Inverse Kinematics & Foot Locking) | [Animation](01-animation-rigging.md) |
| stare | `blend-shapes-lookat` (Blend Shapes & Procedural Look-At) | [Animation](01-animation-rigging.md) |
| static | `composition-thirds` (Thirds, Lead Room & Planimetric Symmetry), `wind-field` (Global Wind Field & Gust Bands), `ambient-fauna` (Ambient Fauna & Responsive Detail) | [Camera](05-camera-staging.md), [VFX](06-vfx-living-worlds.md) |
| static face | `blend-shapes-lookat` (Blend Shapes & Procedural Look-At) | [Animation](01-animation-rigging.md) |
| static idle | `line-of-action` (Line of Action & Contrapposto) | [Animation](01-animation-rigging.md) |
| static water | `flow-map-foam` (Dual-Phase Flow Maps & Shoreline Foam) | [VFX](06-vfx-living-worlds.md) |
| sterile | `colour-script-halation` (Colour Script, Halation & Chromatic Offset), `tilt-shift-dof` (Tilt-Shift Miniature & DOF Band) | [Shaders](04-shaders-surfaces.md), [Camera](05-camera-staging.md) |
| sticker | `practicals-inverse-square` (Motivated Practicals & Inverse-Square Pools) | [Lighting](03-lighting-atmosphere.md) |
| stiff | `anticipation-overshoot` (Anticipation, Overshoot & Settle), `spring-follow-through` (Second-Order Springs & Follow-Through), `line-of-action` (Line of Action & Contrapposto) | [Animation](01-animation-rigging.md) |
| stiff bounce | `squash-stretch-volume` (Volume-Preserving Squash & Stretch) | [Animation](01-animation-rigging.md) |
| streaks | `triplanar` (World-Space Triplanar Mapping) | [Shaders](04-shaders-surfaces.md) |
| stretching | `triplanar` (World-Space Triplanar Mapping) | [Shaders](04-shaders-surfaces.md) |
| strobing | `smear-frames` (Smear Frames & Motion Arcs) | [Animation](01-animation-rigging.md) |
| stutter | `smear-frames` (Smear Frames & Motion Arcs), `spatial-hash-fixed-timestep` (Spatial Hashing & Fixed-Timestep Interpolation) | [Animation](01-animation-rigging.md), [Rendering](08-rendering-tricks.md) |
| stylized rock | `sdf-plane-cut-rocks` (SDF Sculpting & Plane-Cut Rocks) | [Procedural](07-procedural-craft.md) |
| surprise damage | `telegraphing` (Telegraphing: Windup → Active → Recovery) | [Game Feel](02-game-feel-juice.md) |
| symmetric | `line-of-action` (Line of Action & Contrapposto) | [Animation](01-animation-rigging.md) |
| synchronized | `wind-field` (Global Wind Field & Gust Bands) | [VFX](06-vfx-living-worlds.md) |
| t-pose | `line-of-action` (Line of Action & Contrapposto) | [Animation](01-animation-rigging.md) |
| teleport | `smear-frames` (Smear Frames & Motion Arcs) | [Animation](01-animation-rigging.md) |
| terrain | `triplanar` (World-Space Triplanar Mapping) | [Shaders](04-shaders-surfaces.md) |
| text scaling | `msdf-typography` (MSDF / SDF Typography) | [Rendering](08-rendering-tricks.md) |
| texture | `mip-aniso` (Mipmapping & Anisotropic Filtering) | [Rendering](08-rendering-tricks.md) |
| texture memory | `trim-sheets` (Trim Sheets & Shared-Material Architecture) | [Rendering](08-rendering-tricks.md) |
| tiling | `noise-fields` (Perlin, Simplex & Worley Noise) | [Procedural](07-procedural-craft.md) |
| too dark | `key-fill-ratio` (Key-to-Fill Lighting Ratio) | [Lighting](03-lighting-atmosphere.md) |
| too fast | `smear-frames` (Smear Frames & Motion Arcs) | [Animation](01-animation-rigging.md) |
| too many draws | `hi-z-occlusion` (Hi-Z Depth-Pyramid Occlusion Culling) | [Rendering](08-rendering-tricks.md) |
| too many materials | `trim-sheets` (Trim Sheets & Shared-Material Architecture) | [Rendering](08-rendering-tricks.md) |
| too many triangles | `meshlets-cluster-lod` (Meshlets & Cluster LOD) | [Rendering](08-rendering-tricks.md) |
| too much shake | `trauma-shake` (Trauma² Perlin Screen Shake) | [Game Feel](02-game-feel-juice.md) |
| too smooth | `stepped-on-twos` (Stepped Keys / Animating on 2s) | [Animation](01-animation-rigging.md) |
| toon | `inverted-hull-outline` (Inverted-Hull Ink & Painterly Dab Pass) | [Shaders](04-shaders-surfaces.md) |
| trail | `ribbon-trails` (Tapered Ribbon Trails & Velocity Sparks) | [VFX](06-vfx-living-worlds.md) |
| transition pop | `motion-matching-inertialization` (Motion Matching & Inertialization) | [Animation](01-animation-rigging.md) |
| transparency pop | `bayer-dither` (Bayer Ordered Dithering) | [Shaders](04-shaders-surfaces.md) |
| turkish glyphs | `msdf-typography` (MSDF / SDF Typography) | [Rendering](08-rendering-tricks.md) |
| twitchy | `camera-deadzone-lookahead` (Camera Deadzone & Velocity Look-Ahead) | [Camera](05-camera-staging.md) |
| uncanny | `blend-shapes-lookat` (Blend Shapes & Procedural Look-At) | [Animation](01-animation-rigging.md) |
| unfair | `coyote-jump-buffer` (Coyote Time & Jump Buffering), `telegraphing` (Telegraphing: Windup → Active → Recovery), `iframes-target-assist` (I-Frames & Soft Target Assist), `hitbox-forgiveness` (Hitbox Forgiveness & Input Cancelling) | [Game Feel](02-game-feel-juice.md) |
| uniform sway | `wind-field` (Global Wind Field & Gust Bands) | [VFX](06-vfx-living-worlds.md) |
| unmotivated | `practicals-inverse-square` (Motivated Practicals & Inverse-Square Pools) | [Lighting](03-lighting-atmosphere.md) |
| unnatural | `poisson-disc` (Poisson-Disc Sampling) | [Procedural](07-procedural-craft.md) |
| unreadable | `telegraphing` (Telegraphing: Windup → Active → Recovery), `notan-chroma-floor` (Notan 3-Value Grouping & Chroma Floor), `silhouette-test` (150 px Silhouette Test & Figure-Ground) | [Game Feel](02-game-feel-juice.md), [Shaders](04-shaders-surfaces.md), [Camera](05-camera-staging.md) |
| unresponsive | `motion-matching-inertialization` (Motion Matching & Inertialization), `coyote-jump-buffer` (Coyote Time & Jump Buffering), `hitbox-forgiveness` (Hitbox Forgiveness & Input Cancelling), `tactile-state-feedback` (Tactile State Feedback & Reduced Motion) | [Animation](01-animation-rigging.md), [Game Feel](02-game-feel-juice.md) |
| unsatisfying | `magnet-loot` (Magnetized Loot: Pop · Hover · Zip · Punch) | [Game Feel](02-game-feel-juice.md) |
| uv seams | `triplanar` (World-Space Triplanar Mapping) | [Shaders](04-shaders-surfaces.md) |
| voronoi | `noise-fields` (Perlin, Simplex & Worley Noise) | [Procedural](07-procedural-craft.md) |
| wall blocks view | `occluder-cutout` (Camera Occluder Cutout) | [Camera](05-camera-staging.md) |
| wallpaper | `multiplane-parallax` (Multi-Plane Depth & Parallax) | [Camera](05-camera-staging.md) |
| washed out | `key-fill-ratio` (Key-to-Fill Lighting Ratio), `notan-chroma-floor` (Notan 3-Value Grouping & Chroma Floor), `daylight-impact-backdrop` (Daylight Impact Backdrop) | [Lighting](03-lighting-atmosphere.md), [Shaders](04-shaders-surfaces.md), [VFX](06-vfx-living-worlds.md) |
| waxy | `subsurface-scattering` (Subsurface Scattering (Backlit)) | [Shaders](04-shaders-surfaces.md) |
| weak effect | `daylight-impact-backdrop` (Daylight Impact Backdrop) | [VFX](06-vfx-living-worlds.md) |
| weak swing | `ribbon-trails` (Tapered Ribbon Trails & Velocity Sparks) | [VFX](06-vfx-living-worlds.md) |
| weightless | `stepped-on-twos` (Stepped Keys / Animating on 2s), `hitstop` (Hitstop / Freeze Frame) | [Animation](01-animation-rigging.md), [Game Feel](02-game-feel-juice.md) |
| whiff | `hitstop` (Hitstop / Freeze Frame), `iframes-target-assist` (I-Frames & Soft Target Assist), `hitbox-forgiveness` (Hitbox Forgiveness & Input Cancelling) | [Game Feel](02-game-feel-juice.md) |
| wide angle | `focal-dolly-zoom` (Focal Length Compression & Dolly Zoom) | [Camera](05-camera-staging.md) |
| wind | `wind-field` (Global Wind Field & Gust Bands) | [VFX](06-vfx-living-worlds.md) |
| wobbly | `spring-follow-through` (Second-Order Springs & Follow-Through) | [Animation](01-animation-rigging.md) |
| wooden | `line-of-action` (Line of Action & Contrapposto) | [Animation](01-animation-rigging.md) |
| wrong order | `bayer-dither` (Bayer Ordered Dithering) | [Shaders](04-shaders-surfaces.md) |
| yellow highlights | `filmic-rolloff` (Filmic Highlight Roll-Off & Split Toning) | [Shaders](04-shaders-surfaces.md) |
| zoomed in | `portrait-fov-trap` (Portrait 9:16 FOV Trap) | [Camera](05-camera-staging.md) |
