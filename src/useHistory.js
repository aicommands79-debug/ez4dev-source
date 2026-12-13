import { useCallback, useReducer } from 'react'

const entryLimit = 40
const textBudget = 4 * 1024 * 1024

function start(value) {
  return { value, past: [], future: [], group: null }
}

function checkpoints(past, value) {
  const entries = [...past.slice(1 - entryLimit), value]
  if (typeof value.source !== 'string') return entries

  // Always keep at least one checkpoint, even for a large pasted document.
  let remaining = textBudget - value.source.length
  let first = entries.length - 1
  while (first > 0 && entries[first - 1].source.length <= remaining) {
    remaining -= entries[--first].source.length
  }
  return entries.slice(first)
}

function reducer(state, action) {
  const { value, past, future, group } = state
  if (action.type === 'reset') return start(action.next(value))
  if (action.type === 'undo') {
    if (!past.length) return state
    return { value: past.at(-1), past: past.slice(0, -1), future: [...future, value], group: null }
  }
  if (action.type === 'redo') {
    if (!future.length) return state
    return { value: future.at(-1), past: checkpoints(past, value), future: future.slice(0, -1), group: null }
  }

  const patch = typeof action.patch === 'function' ? action.patch(value) : action.patch
  if (Object.keys(patch).every(key => Object.is(patch[key], value[key]))) return state
  return {
    value: { ...value, ...patch },
    past: action.group && action.group === group ? past : checkpoints(past, value),
    future: [],
    group: action.group,
  }
}

export function useHistory(initial) {
  const [state, dispatch] = useReducer(reducer, initial, start)
  const update = useCallback((patch, group = null) => dispatch({ type: 'update', patch, group }), [])
  const reset = useCallback(next => dispatch({ type: 'reset', next }), [])
  return {
    value: state.value,
    update,
    reset,
    canUndo: state.past.length > 0,
    canRedo: state.future.length > 0,
    undo: () => dispatch({ type: 'undo' }),
    redo: () => dispatch({ type: 'redo' }),
  }
}
