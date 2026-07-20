import { create } from 'zustand'

export const useAppStore = create(set => ({
  authenticated: null,
  setAuthenticated: authenticated => set({ authenticated }),
  selectedDay: new Date().toISOString().slice(0, 10),
  setSelectedDay: selectedDay => set({ selectedDay }),
  overview: null,
  overviewDay: null,
  setOverview: (overviewDay, overview) => set({ overviewDay, overview })
}))
