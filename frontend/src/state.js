import { create } from 'zustand'
import { api } from './api'

export const useSession = create((set) => ({
  user: null,
  ready: false,
  error: '',
  async restore() {
    if (!localStorage.getItem('gostim-token')) return set({ ready: true })
    try {
      const user = await api('/me')
      set({ user, ready: true, error: '' })
    } catch (e) {
      set({
        ready: true,
        error: localStorage.getItem('gostim-token') ? e.message : '',
      })
    }
  },
  signIn(data) {
    localStorage.setItem('gostim-token', data.access_token)
    set({ user: data.user, ready: true, error: '' })
  },
  updateUser(user) {
    set({ user })
  },
  logout() {
    localStorage.removeItem('gostim-token')
    set({ user: null, ready: true, error: '' })
  },
}))
window.addEventListener('session-expired', () => useSession.getState().logout())
