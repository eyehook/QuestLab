export function bindVRButton(renderer, button, status) {
  if (!navigator.xr) {
    status.textContent = 'VR requires a WebXR browser over HTTPS or localhost.'
    return
  }
  navigator.xr.isSessionSupported('immersive-vr').then((supported) => {
    button.disabled = !supported
    if (!supported) status.textContent = 'Immersive VR is unavailable in this browser.'
  }).catch((error) => {
    status.textContent = error.message
  })

  renderer.xr.addEventListener('sessionend', () => {
    button.disabled = false
    button.textContent = 'Enter VR'
  })
  button.addEventListener('click', async () => {
    const current = renderer.xr.getSession()
    button.disabled = true
    let session
    try {
      if (current) {
        await current.end()
        return
      }
      session = await navigator.xr.requestSession('immersive-vr', { requiredFeatures: ['local-floor'] })
      await renderer.xr.setSession(session)
      button.textContent = 'Exit VR'
      status.textContent = ''
    } catch (error) {
      if (session) await session.end().catch(() => {})
      status.textContent = error.message
    } finally {
      button.disabled = false
    }
  })
}
