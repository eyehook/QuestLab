import * as THREE from '../../shared/vendor/three-r180/three.module.js'

export const defaults = Object.freeze({ count: 100000, length: 100, width: 100, height: 30, bladeWidth: 3, wind: true, strength: 50 })
export const presets = [10000, 50000, 100000, 250000, 500000, 1000000]

export function createField(config) {
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([
    -0.5, 0, 0, 0.5, 0, 0, 0, 1, 0,
  ], 3))
  const uniforms = { time: { value: 0 }, amplitude: { value: config.wind ? config.height * config.strength / 10000 : 0 } }
  const material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms,
    vertexShader: `
      uniform float time;
      uniform float amplitude;
      varying vec3 bladeColor;
      void main() {
        bladeColor = instanceColor;
        vec4 point = instanceMatrix * vec4(position, 1.0);
        if (amplitude > 0.0 && position.y > 0.0) {
          vec2 root = instanceMatrix[3].xz;
          float wave = sin(dot(root, vec2(.43, .25)) - 2.7 * time);
          wave += .35 * sin(dot(root, vec2(-.24, .58)) - 1.6 * time);
          point.xz += amplitude * wave * vec2(.9, .44);
        }
        gl_Position = projectionMatrix * modelViewMatrix * point;
      }`,
    fragmentShader: `
      varying vec3 bladeColor;
      void main() {
        gl_FragColor = vec4(bladeColor, 1.0);
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new THREE.InstancedMesh(geometry, material, config.count)
  const blade = new THREE.Object3D()
  const color = new THREE.Color()
  let seed = 49321
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }

  const height = config.height / 100
  const width = config.bladeWidth / 100
  for (let i = 0; i < config.count; i++) {
    blade.position.set((random() - 0.5) * config.width, 0, (random() - 0.5) * config.length)
    blade.rotation.y = random() * 2 * Math.PI
    blade.scale.set(width * (0.75 + 0.5 * random()), height * (0.7 + 0.6 * random()), 1)
    blade.updateMatrix()
    mesh.setMatrixAt(i, blade.matrix)
    color.setHSL(0.23 + 0.1 * random(), 0.41 + 0.2 * random(), 0.2 + 0.18 * random())
    mesh.setColorAt(i, color)
  }
  const margin = width * 0.625 + height * 1.35
  mesh.boundingBox = new THREE.Box3(
    new THREE.Vector3(-config.width / 2 - margin, 0, -config.length / 2 - margin),
    new THREE.Vector3(config.width / 2 + margin, height * 1.3, config.length / 2 + margin),
  )
  mesh.boundingSphere = mesh.boundingBox.getBoundingSphere(new THREE.Sphere())
  mesh.frustumCulled = false
  return {
    mesh, uniforms,
    bytes: mesh.instanceMatrix.array.byteLength + mesh.instanceColor.array.byteLength,
    dispose() {
      mesh.removeFromParent()
      mesh.dispose()
      geometry.dispose()
      material.dispose()
    },
  }
}
