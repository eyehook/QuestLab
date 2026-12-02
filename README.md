# QuestLab

QuestLab contains independent Three.js and WebGL 2 benchmarks for Meta Quest 3. Grass measures the cost of drawing a deterministic meadow as one instanced mesh.

## Run locally

Serve the repository root with `python3 -m http.server 8000` and open `http://localhost:8000/`. There is no build step. Three.js r180 is vendored under its MIT license.

## Preview on Quest over USB

Connect an unlocked Quest with USB debugging enabled, then double-click
`Start-VR.command` in Finder. It uses Python 3 and ADB from Meta Quest Developer
Hub or Android platform-tools. Open `http://localhost:8080/grass/` in Quest
Browser and select **Enter VR**. Keep the cable connected and the launcher
window open. Press Control-C to stop it. Close CodexTest's launcher first if
it is using port 8080.

## Deploy to GitHub Pages

In the repository's Pages settings, select **Deploy from a branch**, then **main** and **/ (root)**. Open the published site over HTTPS in Quest Browser and follow the Grass link. Grass also lives at `/QuestLab/grass/` on the project site. Immersive WebXR requires a secure context. The desktop loop runs on localhost, but a Quest visiting your computer's plain HTTP LAN address cannot enter VR.

## Controls

- Desktop: use WASD to walk at 5 m/s, drag the meadow to look, and use the settings sidebar. The left and right arrow keys also turn the camera.
- Quest: select **Enter VR**. Use the left thumbstick to walk smoothly at up to 5 m/s and the right thumbstick to turn smoothly at up to 90°/s. Press A or click the right stick to toggle settings. Aim with either controller and use the trigger. Press X or click the left stick to toggle statistics independently.
- Edit settings, then choose **Apply configuration** to rebuild the field. Count, field dimensions and blade dimensions are independent. Check the active readout before recording results.
- **Reset position** returns you to the observation point. **Reset statistics** clears the measurement window. **Safe defaults** restores the initial 100,000-blade, 100 × 100 m field. Reloading also restores the initial settings.

## Implementation and measurement

Grass-specific controls, seeded placement, and shaders live in `grass/src/`. Shared modules handle XR entry, navigation, controller panels and profiling. Grass uses an opaque, double-sided triangle per blade, with one matrix and one RGB color per instance. The memory estimate reports those attribute buffers only. Wind displaces tips in the vertex shader. The full field is submitted every frame, and XR foveation is set to zero where the runtime honors it.

Frame intervals and CPU times use up to 240 recent frames. The readout refreshes about twice per second. CPU submission measures the renderer call from JavaScript. GPU execution averages completed, non-disjoint WebGL timer queries for each reporting period, when the browser exposes them. It excludes the XR compositor. Unsupported or unavailable GPU samples appear as N/A. Draw calls and triangles include the ground, all eye views, and visible XR UI. Hide the XR panels when comparing runs and use the same observation point. A display-rate cap can hold FPS constant even as render cost rises.

Large presets can temporarily stall during the rebuild or make the live session difficult to interact with. Use Safe defaults or exit XR and reload. XR refresh rate, timer queries and foveation control depend on the browser and XR runtime.
