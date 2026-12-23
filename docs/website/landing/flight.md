# Kochi at dawn

The camera looks down over an imagined Kerala coastline. The environment is built in Blender 5.1 from meshes, instanced plants, lights and procedural shaders. No photographs, image textures or HDRIs are inputs to the render.

- Cycles traces the light from a Sun lamp and sky. A volume scatters light in the coastal air. The bright disc and moving rays use a directional sky shader. The ray pattern is an artistic approximation.
- The sandy shoreline and winding channels are height-based geometry. The lagoon reflects the sky and trees. The sea has moving crest geometry and foam, with finer ripples from time-varying bump normals.
- The camera stays fixed. Each animation driver completes a whole number of cycles in 96 frames at 24 fps. Frame 97 repeats frame 1 and is excluded. The encoder starts the loop near peak daylight to minimize any change in exposure at the join.
- The browser plays a muted inline video behind the existing cloud, wing and cabin layers. The story engine pauses the video when the landscape is hidden. The first graded frame is the poster for reduced motion, lite mode or blocked autoplay.

## Rebuild

Use Blender 5.1 with NVIDIA OptiX, FFmpeg with libx264 and WebP support, and Node. From the root of the landing worktree, use an empty output directory outside the website.

```powershell
New-Item -ItemType Directory -Path "$env:TEMP/kochi-render" -Force
& "C:/Program Files/Blender Foundation/Blender 5.1/blender.exe" -b --factory-startup --python-exit-code 1 -P scripts/kochi.py -- "$env:TEMP/kochi-render" movie
node scripts/encode-kochi.mjs "$env:TEMP/kochi-render"
```

Omit `movie` to produce a lower-resolution test still. The movie job saves `Kochi-Coast.blend` and the PNG sequence. The encoder applies temporal denoising across the loop boundary and a colour grade, then writes `public/landing/flight/dawn.mp4` and `dawn.webp`.
