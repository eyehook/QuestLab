import * as THREE from '../../shared/vendor/three-r180/three.module.js'
import { createMonitor } from '../../shared/profiling/monitor.js'
import { createNavigation } from '../../shared/xr/navigation.js'
import { bindVRButton } from '../../shared/xr/session.js'
import { createPanel, createPanelPointer } from '../../shared/ui/panel.js'
import { createField, defaults } from './field.js'
import { bindSettings, controls, display, shift } from './settings.js'

const byId = (id) => document.getElementById(id)
try {
  start()
} catch (error) {
  byId('status').textContent = error.message
  console.error(error)
}

function start() {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2', { alpha: false, antialias: true })
  if (!context) throw new Error('This benchmark requires WebGL 2.')
  const renderer = new THREE.WebGLRenderer({ canvas, context, antialias: true })
  renderer.xr.enabled = true
  byId('view').append(canvas)

  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#b5bcc0')
  const camera = new THREE.PerspectiveCamera(65, 1, .05, 1200)
  const rig = new THREE.Group()
  scene.add(rig)
  rig.add(camera)
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#687459' }))
  ground.rotation.x = -Math.PI / 2
  ground.position.y = -.001
  scene.add(ground)
  const monitor = createMonitor(renderer)
  const navigation = createNavigation(renderer, rig, camera, new THREE.Vector3(0, 0, 12), {
    moveSpeed: 5,
    xrTurnSpeed: Math.PI / 2,
  })
  const draft = { ...defaults }
  let active, field, lastFrame, queued, measureAfter, settingsHeld = false, statsHeld = false
  const sync = bindSettings(byId('settings'), draft)
  const sizeText = (config) => `${config.width} × ${config.length} m`
  const activeText = () => `${display(active.count)} blades · ${active.triangles} tri/blade · ${sizeText(active)} · H ${active.height} / W ${active.bladeWidth} cm · Wind ${active.wind ? active.strength + '%' : 'off'}`
  function apply(config) {
    if (!field || ['count', 'length', 'width', 'height', 'bladeWidth'].some((key) => active[key] !== config[key])) {
      const next = createField(config)
      field?.dispose()
      field = next
      ground.scale.set(config.width, config.length, 1)
      scene.add(field.mesh)
    } else if (active.triangles !== config.triangles) {
      field.setTriangles(config.triangles)
    }
    field.uniforms.windStrength.value = config.wind ? config.strength / 100 : 0
    if (active?.foveation !== config.foveation) renderer.xr.setFoveation(config.foveation / 100)
    active = { ...config }
    measureAfter = Infinity
    timing = {}
    byId('active').textContent = `Active: ${activeText()} · XR foveation ${active.foveation}%`
  }

  function resetPosition() {
    navigation.reset()
    if (settings.mesh.visible) placePanels()
  }

  function queue(config) {
    queued = { ...config }
  }

  function safe() {
    Object.assign(draft, defaults)
    sync()
    queue(draft)
  }

  const actions = [
    ['Apply configuration', () => queue(draft)],
    ['Safe defaults', safe],
    ['Reset statistics', () => monitor.reset()],
    ['Reset position', resetPosition],
    ['Show / hide statistics', toggleStats],
    ['Close settings', () => { settings.mesh.visible = false }],
  ]
  const format = (value, unit = 'ms') => value == null ? 'N/A' : `${value.toFixed(2)} ${unit}`
  let timing = monitor.stats
  const report = [
    ['Application FPS', () => format(timing.fps, 'FPS')],
    ['XR refresh rate', () => format(renderer.xr.getSession()?.frameRate, 'Hz')],
    ['Mean frame interval', () => format(timing.interval)],
    ['95th percentile', () => format(timing.p95)],
    ['99th percentile', () => format(timing.p99)],
    ['CPU update', () => format(timing.update)],
    ['CPU render submission', () => format(timing.submission)],
    ['GPU execution', () => format(timing.gpu)],
    ['Draw calls', () => display(renderer.info.render.calls)],
    ['Submitted triangles', () => display(renderer.info.render.triangles)],
    ['Geometries', () => display(renderer.info.memory.geometries)],
    ['Textures', () => display(renderer.info.memory.textures)],
    ['Active blades', () => display(active.count)],
    ['Triangles per blade', () => display(active.triangles)],
    ['Unique vertices per blade', () => display(field.mesh.geometry.attributes.position.count)],
    ['Logical grass triangles', () => display(active.count * active.triangles)],
    ['Logical grass vertices', () => display(active.count * field.mesh.geometry.attributes.position.count)],
    ['Grass geometry + instance buffers', () => `${(field.bytes / 1048576).toFixed(2)} MiB`],
  ]
  const values = report.map(([label]) => {
    const row = document.createElement('div')
    const name = document.createElement('dt')
    const value = document.createElement('dd')
    name.textContent = label
    row.append(name, value)
    byId('stats').append(row)
    return value
  })

  const stats = createPanel(700, 70 + report.length * 35, 1.05, (ctx) => {
    ctx.fillText('Performance', 22, 29)
    for (const [index, [label, read]] of report.entries()) {
      const y = 70 + index * 35
      ctx.textAlign = 'left'
      ctx.fillText(label, 22, y)
      ctx.textAlign = 'right'
      ctx.fillText(read(), 678, y)
    }
    ctx.textAlign = 'left'
  })
  const rowHeight = 42
  const rowStart = 124
  const settingsHeight = rowStart + (controls.length + actions.length) * rowHeight + 22
  const settings = createPanel(800, settingsHeight, 1.2, (ctx) => {
    ctx.fillText('Grass settings', 22, 27)
    ctx.font = '20px system-ui'
    ctx.fillText('Active: ' + activeText(), 22, 61, 756)
    ctx.fillText(`Active XR foveation: ${active.foveation}%`, 22, 91)
    ctx.font = '24px system-ui'
    for (const [index, control] of controls.entries()) {
      const y = rowStart + index * rowHeight + rowHeight / 2
      ctx.fillText(control.label, 22, y)
      ctx.fillText('−', 486, y)
      ctx.fillText(display(draft[control.key]), 550, y)
      ctx.fillText('+', 739, y)
    }
    for (const [index, [label]] of actions.entries()) {
      ctx.fillText(label, 22, rowStart + (controls.length + index + .5) * rowHeight)
    }
  })
  scene.add(settings.mesh, stats.mesh)
  const anchor = new THREE.Vector3()
  const direction = new THREE.Vector3()
  function placePanels() {
    const xrCamera = renderer.xr.getCamera()
    anchor.copy(xrCamera.position)
    rig.localToWorld(anchor)
    direction.set(0, 0, -1).applyQuaternion(xrCamera.quaternion).applyQuaternion(rig.quaternion)
    direction.y = 0
    if (direction.lengthSq() < .001) direction.set(0, 0, -1)
    direction.normalize()
    const yaw = Math.atan2(-direction.x, -direction.z)
    settings.mesh.position.copy(anchor).addScaledVector(direction, 1.65)
    settings.mesh.rotation.y = yaw
    stats.mesh.position.copy(settings.mesh.position)
    if (settings.mesh.visible) {
      stats.mesh.position.x += -direction.z * 1.16
      stats.mesh.position.z += direction.x * 1.16
    }
    stats.mesh.rotation.y = yaw
  }

  function toggleStats() {
    stats.mesh.visible = !stats.mesh.visible
    if (stats.mesh.visible) {
      placePanels()
      stats.draw()
    }
  }

  function toggleSettings() {
    settings.mesh.visible = !settings.mesh.visible
    if (settings.mesh.visible) {
      placePanels()
      settings.draw()
    }
  }

  function activate(u, v) {
    const row = Math.floor((v * settingsHeight - rowStart) / rowHeight)
    if (row < 0) return
    const control = controls[row]
    if (control) {
      const x = u * 800
      if (x >= 451 && x <= 526) draft[control.key] = shift(control, draft[control.key], -1)
      if (x >= 704) draft[control.key] = shift(control, draft[control.key], 1)
      sync()
    } else {
      actions[row - controls.length]?.[1]()
    }
    settings.draw()
  }
  const pointers = [0, 1].map((index) => {
    const controller = renderer.xr.getController(index)
    rig.add(controller)
    return createPanelPointer(controller, settings.mesh, activate)
  })

  function resize() {
    if (renderer.xr.isPresenting) return
    camera.aspect = window.innerWidth / window.innerHeight
    camera.updateProjectionMatrix()
    renderer.setSize(window.innerWidth, window.innerHeight, false)
  }

  window.addEventListener('resize', resize)
  document.addEventListener('visibilitychange', () => monitor.reset())
  renderer.xr.addEventListener('sessionstart', () => {
    navigation.reset()
    lastFrame = undefined
    monitor.reset()
  })
  renderer.xr.addEventListener('sessionend', () => {
    settings.mesh.visible = false
    stats.mesh.visible = false
    settingsHeld = statsHeld = false
    resetPosition()
    lastFrame = undefined
    monitor.reset()
    resize()
  })
  byId('apply').onclick = () => queue(draft)
  byId('defaults').onclick = safe
  byId('position').onclick = resetPosition
  byId('reset-stats').onclick = () => monitor.reset()
  bindVRButton(renderer, byId('vr'), byId('status'))

  sync()
  apply(draft)
  resetPosition()
  resize()
  renderer.setAnimationLoop((time, xrFrame) => {
    if (queued) {
      const config = queued
      queued = undefined
      try {
        apply(config)
        byId('status').textContent = ''
      } catch (error) {
        byId('status').textContent = 'Could not apply configuration: ' + error.message
        console.error(error)
      }
      if (settings.mesh.visible) settings.draw()
    }
    const updateStart = performance.now()
    const dt = lastFrame === undefined ? 0 : Math.min(.05, Math.max(0, (time - lastFrame) / 1000))
    lastFrame = time
    navigation.update(dt, xrFrame)
    field.uniforms.time.value = time / 1000
    if (xrFrame) {
      let showSettings = false
      let showStats = false
      for (const source of xrFrame.session.inputSources) {
        if (!source.gamepad) continue
        const buttons = source.gamepad.buttons
        if (source.handedness === 'right') showSettings = Boolean(buttons[4]?.pressed || buttons[3]?.pressed)
        if (source.handedness === 'left') showStats = Boolean(buttons[4]?.pressed || buttons[3]?.pressed)
      }
      if (showSettings && !settingsHeld) toggleSettings()
      if (showStats && !statsHeld) toggleStats()
      settingsHeld = showSettings
      statsHeld = showStats
      for (const pointer of pointers) pointer()
    }
    const update = performance.now() - updateStart
    if (measureAfter !== undefined) {
      if (performance.now() < measureAfter) {
        renderer.info.reset()
        renderer.render(scene, camera)
        if (measureAfter === Infinity) {
          for (const [index, [, read]] of report.entries()) values[index].textContent = read()
          if (stats.mesh.visible) stats.draw()
          measureAfter = performance.now() + 500
        }
        return
      }
      monitor.reset()
      measureAfter = undefined
      timing = monitor.stats
    }
    monitor.beginRender()
    const renderStart = performance.now()
    renderer.render(scene, camera)
    const submission = performance.now() - renderStart
    monitor.endRender()
    if (monitor.record(time, update, submission)) {
      if (byId('performance').open) {
        for (const [index, [, read]] of report.entries()) values[index].textContent = read()
      }
      if (stats.mesh.visible) stats.draw()
    }
  })
}
