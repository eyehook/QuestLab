import * as THREE from '../../shared/vendor/three-r180/three.module.js'

export const defaults = Object.freeze({ count: 100000, length: 100, width: 100, height: 30, bladeWidth: 3, triangles: 1, wind: true, strength: 50, foveation: 0 })
export const presets = [10000, 50000, 100000, 250000, 500000, 1000000]

export const triangleCounts = [1, 3, 5, 7, 9]

function createBladeGeometry(triangles) {
  const rows = (triangles + 1) / 2
  const positions = []
  const heights = []
  const indices = []
  for (let row = 0; row < rows; row++) {
    const height = row / rows
    const halfWidth = (1 - height) / 2
    positions.push(-halfWidth, height, 0, halfWidth, height, 0)
    heights.push(height, height)
    const left = row * 2
    const right = left + 1
    indices.push(left, right, left + 2)
    if (row + 1 < rows) indices.push(right, right + 2, left + 2)
  }
  positions.push(0, 1, 0)
  heights.push(1)

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('bladeHeight', new THREE.Float32BufferAttribute(heights, 1))
  geometry.setIndex(indices)
  return geometry
}

export function createField(config) {
  const geometry = createBladeGeometry(config.triangles)
  const uniforms = { time: { value: 0 }, windStrength: { value: 0 } }
  const material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms,
    vertexShader: `
      uniform float time;
      uniform float windStrength;
      attribute float bladeHeight;
      varying vec3 bladeColor;
      void main() {
        bladeColor = instanceColor;
        vec2 root = instanceMatrix[3].xz;
        vec3 across = instanceMatrix[0].xyz;
        float variation = across.x / length(across);
        const vec2 windDirection = vec2(.898768, .438424);
        float bend = .11 + .07 * variation;
        if (windStrength > 0.0) {
          float wave = sin(dot(root, vec2(.43, .25)) - 2.7 * time);
          wave += .35 * sin(dot(root, vec2(-.24, .58)) - 1.6 * time);
          bend += windStrength * (.78 + .12 * variation) * wave;
        }

        float bladeLength = instanceMatrix[1].y;
        float acrossWind = dot(across.xz, windDirection);
        // Limit the tilt of short, wide blades so their edges clear the ground.
        bend *= bladeLength / max(bladeLength, abs(acrossWind));

        // Integrate the tangent along a circular arc. The half-angle form
        // stays stable through zero curvature and keeps the root fixed.
        float halfAngle = .5 * bend * bladeHeight;
        float sinHalf = sin(halfAngle);
        float cosHalf = cos(halfAngle);
        float halfSquared = halfAngle * halfAngle;
        float sinc = 1.0 + halfSquared * (-1.0 / 6.0 + halfSquared / 120.0);
        float arcLength = bladeLength * bladeHeight;
        vec3 point = instanceMatrix[3].xyz;
        point.xz += windDirection * (arcLength * sinc * sinHalf);
        point.y += arcLength * sinc * cosHalf;

        // Rotate the ribbon cross section with the local curve tangent.
        vec3 offset = across * position.x;
        float alongWind = acrossWind * position.x;
        offset.xz -= windDirection * (2.0 * sinHalf * sinHalf * alongWind);
        offset.y -= 2.0 * sinHalf * cosHalf * alongWind;
        point += offset;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(point, 1.0);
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
  const margin = width * 0.625 + height * 1.3
  mesh.boundingBox = new THREE.Box3(
    new THREE.Vector3(-config.width / 2 - margin, 0, -config.length / 2 - margin),
    new THREE.Vector3(config.width / 2 + margin, margin, config.length / 2 + margin),
  )
  mesh.boundingSphere = mesh.boundingBox.getBoundingSphere(new THREE.Sphere())
  mesh.frustumCulled = false
  return {
    mesh, uniforms,
    setTriangles(triangles) {
      const replacement = createBladeGeometry(triangles)
      mesh.geometry.dispose()
      mesh.geometry = replacement
    },
    get bytes() {
      const { index, attributes } = mesh.geometry
      return mesh.instanceMatrix.array.byteLength + mesh.instanceColor.array.byteLength
        + index.array.byteLength + attributes.position.array.byteLength + attributes.bladeHeight.array.byteLength
    },
    dispose() {
      mesh.removeFromParent()
      mesh.dispose()
      mesh.geometry.dispose()
      material.dispose()
    },
  }
}
