import { defineStore } from 'pinia';
import { getMeApi, loginApi, registerApi } from '../api/auth';
import {
  clearAuthStorage,
  getStoredToken,
  getStoredUser,
  saveAuth,
  saveUser,
} from '../utils/authStorage';

export const useUserStore = defineStore('user', {
  state: () => ({
    token: getStoredToken(),
    user: getStoredUser(),
  }),

  getters: {
    isLoggedIn: (state) => Boolean(state.token),
    isAdmin: (state) => state.user?.role === 'admin',
  },

  actions: {
    setAuth(token, user) {
      this.token = token;
      this.user = user;
      saveAuth(token, user);
    },

    async login(credentials) {
      const data = await loginApi(credentials);
      this.setAuth(data.token, data.user);
      return data.user;
    },

    async register(credentials) {
      const data = await registerApi(credentials);
      this.setAuth(data.token, data.user);
      return data.user;
    },

    async fetchMe() {
      const user = await getMeApi();
      this.user = user;
      saveUser(user);
      return user;
    },

    logout() {
      this.token = '';
      this.user = null;
      clearAuthStorage();
    },
  },
});
