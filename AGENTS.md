# QuestLab repository guidance

## Start here

QuestLab contains independent, buildless Three.js and WebXR benchmarks for Meta Quest 3. Check Git status and read the [README](README.md) and relevant modules before editing. The [root index](index.html) lists the available benchmarks. [Grass](grass/index.html) is served at `/grass/`, with its runtime in [grass/src/](grass/src/).

QuestLab is the complete development checkout. Start at its repository root and use its own source and history. All browser dependencies are bundled locally. The USB launcher requires Python 3 and ADB. See the README for both preview paths.

Check [shared XR](shared/xr/), [profiling](shared/profiling/), and [UI](shared/ui/) before implementing reusable behavior. Keep workload generation, experiment settings, and tuning in the benchmark. Use one control definition for desktop and VR. Keep QuestLab self-contained with relative imports and assets that work under the GitHub Pages repository prefix. Preserve `.nojekyll` and vendor licenses. Use the pinned Three.js r180 bundle in [shared/vendor/three-r180/](shared/vendor/three-r180/).

## Subproject handoffs

Each subproject must keep its own `HANDOFF.md` in its root. Read it before resuming work in a new conversation. Its sole purpose is to bring that conversation up to speed on the current behavior, key files, relevant constraints, validation, and open work. Update sections in place and remove stale details. Use Git history for the changelog.

Whenever a subproject is updated and pushed to GitHub, refresh its handoff before pushing and include it in the same push. For shared changes, refresh the handoffs for each subproject affected by the change.

- [Grass handoff](grass/HANDOFF.md)

## Subproject versions

Maintain an independent `major.minor.patch` version for each subproject. Increment the patch number with each subproject update. Display the current version as visible text on the subproject's web page and update it alongside the change.

## Movement preferences

Prefer smooth thumbstick turning at up to 90°/s and smooth movement at up to 5 m/s in VR. Use 5 m/s for desktop walking.

## XR coordinate spaces

Check coordinate spaces when editing locomotion, reset or teleport, controller rays, world-space UI, camera effects, or positional audio.

- Raw WebXR viewer and controller poses are relative to the active XR reference space. Compose them with the current player rig world transform exactly once before using them with world-space objects. For an unscaled rig, use `rig.localToWorld(localPosition)` on a copy for position, and multiply the rig world quaternion by the local orientation. Preserve physical head offset, rig yaw, and any configured height offset.
- Avoid `renderer.xr.getCamera().getWorldPosition()` and `getWorldQuaternion()` for the player's world pose. Three.js's internal XR camera is unparented and its world matrix is renderer-managed. Ordinary Object3D world getters can rebuild that matrix without the rig transform, and the render-time update can lag application work. Prefer the current XR frame's viewer pose composed with the rig when exact same-frame tracking matters. Use the normal camera's world pose for desktop.
- A controller parented to the rig already inherits its transform through `matrixWorld`. Update the controller and target world matrices before a raycast, and compare both in world space. Apply the same rule to audio listeners and sources.
- Resolve movement, turns, and teleports before updating dependent poses for the frame. Preserve the physical head position as the pivot when turning in XR, and account for the physical head offset when restoring an observation position.
- A WebXR orientation is a plain object with `x`, `y`, `z`, and `w`. Copy its components into a Three.js Quaternion before multiplying.
- Validate translated and rotated rigs, a nonzero physical head offset, head rotation, any configured height offset, same-frame movement or reset, and the desktop path. Use headset checks for stereo alignment and controller interaction.

## Preview and validation

Serve the checkout over HTTP on localhost for desktop testing. For Quest, use the repository-root [USB launcher](Start-VR.command) with an authorized headset and open `http://localhost:8080/grass/` in Quest Browser. The launcher serves its containing checkout on loopback and uses ADB reverse forwarding. Keep USB and the launcher window active. Close any other server on port 8080 first. Immersive WebXR needs HTTPS or a trusted localhost origin.

Run focused checks for the change and check affected consumers when editing shared code. Check documentation links and run `git diff --check`. Desktop checks establish desktop behavior. Use a physical Quest for claims about immersive interaction, stereo, comfort, or sustained headset performance.

## Benchmark integrity

Keep the requested workload explicit and reproducible. Preserve seeded placement and the active configuration readout. Require an explicit apply for expensive rebuilds, dispose replaced resources, and preserve safe defaults after reload. Avoid per-frame allocations and unnecessary CPU buffer updates in the harness. Add adaptive quality, culling, or other workload reductions only when the benchmark explicitly calls for them.

Keep CPU render submission and GPU execution distinct. Count all submitted views and passes, including visible XR UI. Report unavailable GPU timings as N/A. Use a consistent observation position and panel visibility when comparing runs.

## Publishing

The Pages source is `main` at the repository root. Keep changes local until a commit or push is requested. Review and stage only the intended files, preserve unrelated work, and report the commit and push status. The user handles live GitHub Pages verification.
