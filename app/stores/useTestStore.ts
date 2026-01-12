import { defineStore } from 'pinia'

interface State {
  count: number
}

export const useTestStore = defineStore('test', {
  getters: {
    getCount: (state: State) => state.count,
    getDoubleCount: (state: State) => state.count * 2
  },
  actions: {
    increment() {
      this.count++
    }
  },
  state: (): State => ({
    count: 4
  })
})
