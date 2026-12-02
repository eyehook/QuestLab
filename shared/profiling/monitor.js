export function createMonitor(renderer) {
  const gl = renderer.getContext()
  const timer = gl.getExtension('EXT_disjoint_timer_query_webgl2')
  const capacity = 240
  const intervals = new Float64Array(capacity)
  const updates = new Float64Array(capacity)
  const submissions = new Float64Array(capacity)
  const sorted = new Float64Array(capacity)
  const gpuQueries = []
  let previous, index = 0, size = 0, lastReport = -Infinity
  let gpuTotal = 0, gpuSamples = 0, activeQuery = null, timerAvailable = Boolean(timer)
  const stats = { fps: null, interval: null, p95: null, p99: null, update: null, submission: null, gpu: null }
  renderer.info.autoReset = false

  function clearQueries() {
    for (const query of gpuQueries) gl.deleteQuery(query)
    gpuQueries.length = 0
    gpuTotal = 0
    gpuSamples = 0
    stats.gpu = null
  }

  return {
    stats,
    reset() {
      previous = undefined
      index = 0
      size = 0
      lastReport = -Infinity
      clearQueries()
      timerAvailable = Boolean(timer)
    },
    beginRender() {
      renderer.info.reset()
      if (!timerAvailable) return
      try {
        if (gl.getParameter(timer.GPU_DISJOINT_EXT)) {
          clearQueries()
          return
        }
        while (gpuQueries.length && gl.getQueryParameter(gpuQueries[0], gl.QUERY_RESULT_AVAILABLE)) {
          const query = gpuQueries.shift()
          gpuTotal += gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6
          gpuSamples++
          gl.deleteQuery(query)
        }
        if (gpuQueries.length < 4 && !gl.getQuery(timer.TIME_ELAPSED_EXT, gl.CURRENT_QUERY)) {
          const query = gl.createQuery()
          if (query) {
            gl.beginQuery(timer.TIME_ELAPSED_EXT, query)
            if (gl.getQuery(timer.TIME_ELAPSED_EXT, gl.CURRENT_QUERY) === query) activeQuery = query
            else {
              gl.deleteQuery(query)
              timerAvailable = false
            }
          }
        }
      } catch {
        clearQueries()
        timerAvailable = false
      }
    },
    endRender() {
      if (activeQuery) {
        gl.endQuery(timer.TIME_ELAPSED_EXT)
        gpuQueries.push(activeQuery)
        activeQuery = null
      }
    },
    record(time, update, submission) {
      if (previous !== undefined && time > previous) {
        intervals[index] = time - previous
        updates[index] = update
        submissions[index] = submission
        index = (index + 1) % capacity
        size = Math.min(size + 1, capacity)
      }
      previous = time
      if (time - lastReport < 500) return false
      lastReport = time
      let total = 0, cpuUpdate = 0, cpuSubmission = 0
      for (let i = 0; i < size; i++) {
        total += intervals[i]
        cpuUpdate += updates[i]
        cpuSubmission += submissions[i]
        sorted[i] = intervals[i]
      }
      const window = sorted.subarray(0, size)
      window.sort()
      stats.fps = size ? 1000 * size / total : null
      stats.interval = size ? total / size : null
      stats.p95 = window[Math.ceil(size * .95) - 1] ?? null
      stats.p99 = window[Math.ceil(size * .99) - 1] ?? null
      stats.update = size ? cpuUpdate / size : null
      stats.submission = size ? cpuSubmission / size : null
      stats.gpu = gpuSamples ? gpuTotal / gpuSamples : null
      gpuSamples = 0
      gpuTotal = 0
      return true
    },
  }
}
