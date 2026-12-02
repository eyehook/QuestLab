import * as THREE from '../vendor/three-r180/three.module.js'

export function createNavigation(renderer, rig, camera, spawn, { moveSpeed, xrTurnSpeed }) {
  const forward = new THREE.Vector3()
  const offset = new THREE.Vector3()
  const head = new THREE.Vector3()
  const up = new THREE.Vector3(0, 1, 0)
  const orientation = new THREE.Quaternion()
  const rigOrientation = new THREE.Quaternion()
  const keys = new Set()
  function reset() {
    rig.rotation.y = 0
    rig.position.copy(spawn)
    if (renderer.xr.isPresenting) {
      rig.localToWorld(head.copy(renderer.xr.getCamera().position))
      rig.position.x += spawn.x - head.x
      rig.position.z += spawn.z - head.z
    } else {
      camera.position.set(0, 1.65, 0)
      camera.rotation.set(-0.12, 0, 0, 'YXZ')
    }
  }

  window.addEventListener('keydown', (event) => {
    if (event.target.matches('input, select, button, textarea') || event.altKey || event.metaKey || event.ctrlKey) return
    keys.add(event.code)
  })
  window.addEventListener('keyup', (event) => keys.delete(event.code))
  window.addEventListener('blur', () => keys.clear())
  renderer.domElement.addEventListener('pointerdown', (event) => {
    if (!renderer.xr.isPresenting && event.button === 0) renderer.domElement.setPointerCapture(event.pointerId)
  })
  renderer.domElement.addEventListener('pointermove', (event) => {
    if (!renderer.xr.isPresenting && renderer.domElement.hasPointerCapture(event.pointerId)) {
      camera.rotation.y -= event.movementX * .004
      camera.rotation.x = THREE.MathUtils.clamp(camera.rotation.x - event.movementY * .004, -1.5, 1.5)
    }
  })

  return {
    reset,
    update(dt, xrFrame) {
      const session = renderer.xr.getSession()
      let strafe = Number(keys.has('KeyD')) - Number(keys.has('KeyA'))
      let advance = Number(keys.has('KeyW')) - Number(keys.has('KeyS'))
      let turn = 0
      let viewerTransform
      if (session) {
        strafe = 0
        advance = 0
        viewerTransform = xrFrame?.getViewerPose(renderer.xr.getReferenceSpace())?.transform
        if (!viewerTransform) return
        for (const source of session.inputSources) {
          const axes = source.gamepad?.axes
          if (!axes || axes.length < 2) continue
          const x = axes[axes.length >= 4 ? 2 : 0]
          const y = axes[axes.length >= 4 ? 3 : 1]
          if (source.handedness === 'left') {
            strafe = Math.abs(x) > .18 ? x : 0
            advance = Math.abs(y) > .18 ? -y : 0
          }
          if (source.handedness === 'right' && Math.abs(x) > .18) turn = x
        }
      } else {
        rig.rotation.y += (Number(keys.has('ArrowLeft')) - Number(keys.has('ArrowRight'))) * dt * 1.6
      }

      if (turn) {
        const angle = -turn * xrTurnSpeed * dt
        rig.localToWorld(head.copy(viewerTransform.position))
        offset.subVectors(head, rig.position)
        rig.rotation.y += angle
        rig.position.add(head.sub(rig.position).sub(offset.applyAxisAngle(up, angle)))
      }
      if (!strafe && !advance) return
      if (viewerTransform) {
        orientation.copy(viewerTransform.orientation)
        orientation.premultiply(rig.getWorldQuaternion(rigOrientation))
      } else {
        camera.getWorldQuaternion(orientation)
      }
      forward.set(0, 0, -1).applyQuaternion(orientation)
      forward.y = 0
      forward.normalize()
      const speed = moveSpeed * dt / Math.max(1, Math.hypot(strafe, advance))
      rig.position.x += (forward.x * advance - forward.z * strafe) * speed
      rig.position.z += (forward.z * advance + forward.x * strafe) * speed
    },
  }
}
