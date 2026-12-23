import { input } from './runtime.js'
import { units } from './catalog.js'
self.onmessage = async ({ data: { id, state, action } }) => {
  try {
    if (action.type === 'grade') {
      const rows = await units[id].test(state)
      self.postMessage({ rows })
    } else {
      await input(state, action)
      if (JSON.stringify(state).length > 390000)
        throw Error('실습 용량을 초과했습니다. 마지막 명령을 취소했습니다.')
      self.postMessage({ state })
    }
  } catch (e) {
    self.postMessage({ error: e.message.slice(0, 500) })
  }
}
