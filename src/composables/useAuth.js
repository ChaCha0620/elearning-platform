import { storeToRefs } from "pinia";
import { useAuthStore } from "../stores/auth.js";

export function useAuth() {
  const store = useAuthStore();
  const { isLoggedIn, userName } = storeToRefs(store);
  return { isLoggedIn, userName, login: store.login, logout: store.logout };
}
