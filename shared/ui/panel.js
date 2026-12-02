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

export function createPanelPointer(controller, panel, activate) {
  const pointer = new THREE.Mesh(new THREE.BoxGeometry(.003, .003, 1), new THREE.MeshBasicMaterial({ color: '#bef69e' }))
  const ray = new THREE.Raycaster()
  const hits = []
  const rotation = new THREE.Matrix4()
  controller.add(pointer)
  controller.addEventListener('select', () => {
    if (!panel.visible) return
    const hit = intersect()
    if (hit) activate(hit.uv.x, 1 - hit.uv.y)
  })

  function intersect() {
    controller.updateWorldMatrix(true, false)
    panel.updateWorldMatrix(true, false)
    rotation.extractRotation(controller.matrixWorld)
    ray.ray.origin.setFromMatrixPosition(controller.matrixWorld)
    ray.ray.direction.set(0, 0, -1).applyMatrix4(rotation)
    hits.length = 0
    ray.intersectObject(panel, false, hits)
    return hits[0]
  }

  return function update() {
    pointer.visible = panel.visible
    if (!panel.visible || !controller.visible) return
    const distance = intersect()?.distance ?? 2
    pointer.scale.z = distance
    pointer.position.z = -distance / 2
  }
}
