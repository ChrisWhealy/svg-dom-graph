// What wasm-bindgen's generated glue does with the externref slot of a DOM call that throws, which the recovery runners reconcile.
//
// Up to wasm-bindgen 0.2.130 the glue has already put the result of a call that returns an object in the table of externrefs when the call
// throws, and nothing frees the slot, so each failure costs a slot for good (perf/repro/wasm-bindgen-externref-slot). From 0.2.131 it frees it.
// Cargo.lock is not committed, so the version that a run meets is not known to the runner, and the behaviour is measured in the page and not
// assumed. Every runner measures it once, by failing a call that returns an object, before it counts the slots that a run lost.

/** The DOM calls whose bindings return an object, and so are the ones that the glue can lose a slot for. */
export const RETURNS_AN_OBJECT = new Set(['createElementNS', 'createElement', 'appendChild', 'insertBefore', 'getBBox'])

let behaviour = null

/**
 * Names what a table of measurements shows, one row per method: `leak` if every call that returns an object lost exactly one slot for each
 * failure and the others none, `fixed` if none lost any, and `mixed` for anything else, which no expectation can be set against.
 */
export const behaviourOf = table => {
  const objects = table.filter(row => row.returns_an_object && row.failures > 0)
  if (objects.length === 0) return 'mixed'
  const lost = row => row.slots_lost
  if (table.every(row => lost(row) === (row.returns_an_object ? row.failures : 0))) return 'leak'
  if (table.every(row => lost(row) === 0)) return 'fixed'
  return 'mixed'
}

/** Records what the glue was measured to do, and gives it back. */
export const setBehaviour = table => (behaviour = behaviourOf(table))

export const glueBehaviour = () => behaviour

/** The slots that one failure of a call of `method` is expected to lose, under the behaviour that was measured. */
export const expectedSlotsFor = method => (behaviour === 'leak' && RETURNS_AN_OBJECT.has(method) ? 1 : 0)
