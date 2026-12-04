import * as THREE from '../vendor/three-r180/three.module.js'

export function createPanel(width, height, physicalWidth, paint) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.generateMipmaps = false
  texture.minFilter = THREE.LinearFilter
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(physicalWidth, physicalWidth * height / width),
    new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }),
  )
  mesh.visible = false
  return {
    mesh,
    draw() {
      ctx.fillStyle = '#18241d'
      ctx.fillRect(0, 0, width, height)
      ctx.fillStyle = '#edf4eb'
      ctx.font = '24px system-ui'
      ctx.textBaseline = 'middle'
      paint(ctx)
      texture.needsUpdate = true
    },
  }
}

export function createXRPanelPointer(controller, panel, id) {
  const beam = new THREE.Mesh(
    new THREE.BoxGeometry(.003, .003, 1),
    new THREE.MeshBasicMaterial({ color: '#bef69e' }),
  )
  const origin = new THREE.Vector3()
  const direction = new THREE.Vector3()
  let pressed = false
  let registered = false
  beam.visible = false
  controller.add(beam)
  controller.addEventListener('selectstart', () => { pressed = true })
  controller.addEventListener('selectend', () => { pressed = false })
  controller.addEventListener('disconnected', () => {
    pressed = false
    clear()
  })

  function clear() {
    if (registered) panel.removePointer(id)
    registered = beam.visible = false
  }

  return function update() {
    if (!panel.object.visible || !controller.visible) {
      clear()
      return
    }
    // Wait for an idle trigger before registering a newly shown pointer.
    if (!registered && pressed) return
    controller.updateWorldMatrix(true, false)
    origin.setFromMatrixPosition(controller.matrixWorld)
    direction.set(0, 0, -1).transformDirection(controller.matrixWorld)
    const hit = panel.updatePointer(id, origin, direction, pressed).intersection
    registered = true
    beam.visible = true
    const distance = hit?.distance ?? 2
    beam.scale.z = distance
    beam.position.z = -distance / 2
  }
}
