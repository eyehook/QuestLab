import { UIModel } from '../../shared/vendor/tactile-0.1.23/index.js'
import { defaults, presets, triangleCounts } from './field.js'

const controls = [
  { id: 'count', label: 'Blades', values: presets },
  { id: 'triangles', label: 'Triangles per blade', values: triangleCounts },
  { id: 'length', label: 'Field length (m)', min: 10, max: 500, step: 10 },
  { id: 'width', label: 'Field width (m)', min: 10, max: 500, step: 10 },
  { id: 'height', label: 'Blade height (cm)', min: 5, max: 100, step: 1 },
  { id: 'bladeWidth', label: 'Blade width (cm)', min: 1, max: 20, step: 1 },
  { id: 'wind', label: 'Wind', type: 'checkbox' },
  { id: 'strength', label: 'Wind strength (%)', min: 0, max: 100, step: 5 },
  { id: 'foveation', label: 'XR foveation (%)', min: 0, max: 100, step: 5 },
]

export function display(value) {
  return value.toLocaleString('en-US')
}

export function createSettings({ apply, resetStats, resetPosition, toggleStats, close }) {
  function read() {
    return Object.fromEntries(controls.map(({ id }) => [id, model.get(id).value]))
  }

  function safe() {
    for (const { id } of controls) model.setValue(id, defaults[id])
    apply(read())
  }

  const button = (id, label, onActivate) => ({ id, label, type: 'button', onActivate })
  const row = (id, children) => ({
    id, type: 'stack', direction: 'horizontal', padding: 0,
    children: children.map((child) => ({ ...child, expand: true, width: 120, height: 32 })),
  })
  const model = new UIModel({
    id: 'xr-settings', type: 'panel', label: 'Grass settings', width: 400, alignX: 'stretch',
    children: [
      { id: 'active-workload', type: 'label', width: 368, height: 22, fontSize: 16 },
      { id: 'active-effects', type: 'label', width: 368, height: 22, fontSize: 16 },
      {
        id: 'settings', type: 'stack', padding: 0, gap: 5, alignX: 'stretch',
        children: [
          ...controls.map((control) => ({
            type: 'slider', format: display, value: defaults[control.id], ...control,
          })),
          row('configuration-actions', [
            button('apply', 'Apply', () => apply(read())),
            button('defaults', 'Safe defaults', safe),
          ]),
        ],
      },
      row('reset-actions', [
        button('reset-stats', 'Reset statistics', resetStats),
        button('reset-position', 'Reset position', resetPosition),
      ]),
      row('panel-actions', [
        button('toggle-stats', 'Show / hide statistics', toggleStats),
        button('close-settings', 'Close settings', close),
      ]),
    ],
  })
  return model
}
