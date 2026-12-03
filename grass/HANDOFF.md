# Grass handoff

Grass is QuestLab's first WebXR benchmark. Open [the entry page](index.html) at `/grass/`. Use the [QuestLab README](../README.md) for desktop and USB preview, controls, and profiling details.

## Current benchmark

The default meadow is 100 × 100 m with 100,000 seeded, instanced triangle blades and GPU wind. Count, field dimensions, blade dimensions, and triangles per blade can be changed independently. **Apply configuration** applies the draft. Segmentation swaps indexed geometry while keeping the instance buffers. All five levels sample the same GPU bending curve. **Safe defaults** or reload restores the one-triangle workload and requests 0% fixed XR foveation. The foveation setting applies to the active XR layer and carries into new sessions. Desktop preview is unaffected. The full field is submitted every frame. Use **Reset position** and consistent panel visibility for comparisons. VR thumbstick locomotion moves smoothly at up to 5 m/s and turns at up to 90°/s around the physical head position. Desktop WASD moves at 5 m/s.

## Where to work

- [main.js](src/main.js) wires the scene, configuration, XR panels, and profiling together.
- [field.js](src/field.js) owns indexed blade geometry, deterministic placement, the bending shader, bounds, instance buffers, and disposal.
- [settings.js](src/settings.js) defines controls shared by desktop and VR.
- [Shared XR](../shared/xr/), [profiling](../shared/profiling/), and [UI](../shared/ui/) provide reusable runtime behavior. Read the XR coordinate-space guidance in [AGENTS.md](../AGENTS.md) before editing rig or controller transforms.

## Verification and open work

Headless desktop Chrome verified all five segment counts with 10,000 blades and two ground triangles. The scene held at two draw calls and two geometries through repeated switches. Safe defaults restored 100,002 submitted triangles. Physical Quest 3 verification remains open for immersive entry, controller panels including segmentation and the expanded statistics, locomotion, stereo rendering, and sustained performance at larger presets.

## Repeat the smoke check

1. Serve the checkout from its root and open `/grass/` in desktop Chrome. With the default configuration, expect 100,002 submitted triangles per frame (100,000 blades and two ground triangles).
2. Select 10,000 blades. Confirm the active workload changes only after **Apply configuration**, then expect 10,002 submitted triangles. Try 3, 5, 7, and 9 triangles per blade. Expect 30,002, 50,002, 70,002, and 90,002 submitted triangles with two draw calls. Compare the curved silhouettes at a low viewing angle. Disable wind and apply again to inspect the resting curve.
3. Apply **Safe defaults** and repeat a few times. Expect the starting workload to return and the reported geometry and texture counts to stay stable.
4. On Quest, use the USB launcher and test immersive entry, both controller panels, smooth movement, smooth turning, and position reset. Check position reset after physically moving off center. Apply a nonzero XR foveation setting before entry and change it again in-session. Check that Safe defaults returns the request to 0%. Record headset and browser details with any performance measurements.

The version displayed on the page is maintained in [grass/index.html](index.html). Bump that value and refresh this handoff when preparing a Grass update for GitHub.
