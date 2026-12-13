import { defineStore } from 'pinia';
import { ref } from 'vue';
import { api } from '../services/api';
import type { AuthUser } from '../services/types';

export const useAuthStore = defineStore('auth', () => {
  const user = ref<AuthUser | null>(null);
  const checked = ref(false);

  async function fetchMe() {
    try {
      user.value = await api<AuthUser>('/auth/me');
    } catch {
      user.value = null;
    } finally {
      checked.value = true;
    }
  }

  async function logout() {
    await api('/auth/logout', { method: 'POST' });
    user.value = null;
  }

  return { user, checked, fetchMe, logout };
});
