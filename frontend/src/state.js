import { create } from 'zustand'
import { api } from './api'

export const useSession = create((set, get) => ({
  user: null,
  ready: false,
  favorites: [],
  error: '',
  async restore() {
    if (!localStorage.getItem('gostim-token')) return set({ ready: true })
    try {
      const user = await api('/me')
      const favorites = await api('/me/favorites')
      set({ user, favorites, ready: true, error: '' })
    } catch (e) {
      set({
        ready: true,
        error: localStorage.getItem('gostim-token') ? e.message : '',
      })
    }
  },
  async signIn(data) {
    localStorage.setItem('gostim-token', data.access_token)
    set({ user: data.user, ready: true, favorites: [], error: '' })
    await get().refreshFavorites()
  },
  async refreshFavorites() {
    const favorites = await api('/me/favorites')
    set({ favorites })
  },
  updateUser(user) {
    set({ user })
  },
  logout() {
    localStorage.removeItem('gostim-token')
    set({ user: null, favorites: [], ready: true, error: '' })
  },
}))
window.addEventListener('session-expired', () => useSession.getState().logout())
