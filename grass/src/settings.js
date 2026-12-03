import { presets, triangleCounts } from './field.js'

export const controls = [
  { key: 'count', label: 'Blades', values: presets },
  { key: 'triangles', label: 'Triangles per blade', values: triangleCounts },
  { key: 'length', label: 'Field length (m)', min: 10, max: 500, step: 10 },
  { key: 'width', label: 'Field width (m)', min: 10, max: 500, step: 10 },
  { key: 'height', label: 'Blade height (cm)', min: 5, max: 100, step: 1 },
  { key: 'bladeWidth', label: 'Blade width (cm)', min: 1, max: 20, step: 1 },
  { key: 'wind', label: 'Wind', values: [false, true] },
  { key: 'strength', label: 'Wind strength (%)', min: 0, max: 100, step: 5 },
  { key: 'foveation', label: 'XR foveation (%)', min: 0, max: 100, step: 5 },
]

export function display(value) {
  return typeof value === 'boolean' ? (value ? 'On' : 'Off') : value.toLocaleString('en-US')
}

export function shift(control, value, direction) {
  if (control.values) {
    const values = control.values
    return values[Math.max(0, Math.min(values.length - 1, values.indexOf(value) + direction))]
  }
  return Math.max(control.min, Math.min(control.max, value + direction * control.step))
}

export function bindSettings(container, draft) {
  const sync = []
  for (const control of controls) {
    const label = document.createElement('label')
    const input = document.createElement(control.values ? 'select' : 'input')
    label.textContent = control.label
    const output = document.createElement('output')
    if (control.values) {
      for (const [index, value] of control.values.entries()) {
        input.add(new Option(display(value), index))
      }
    } else {
      input.type = 'range'
      input.min = control.min
      input.max = control.max
      input.step = control.step
    }
    const { key } = control
    input.addEventListener('input', () => {
      draft[key] = control.values ? control.values[input.selectedIndex] : input.valueAsNumber
      output.textContent = display(draft[key])
    })
    label.append(input)
    if (!control.values) label.append(output)
    container.append(label)
    sync.push(() => {
      input.value = control.values ? control.values.indexOf(draft[key]) : draft[key]
      output.textContent = display(draft[key])
    })
  }
  return () => sync.forEach((update) => update())
}
