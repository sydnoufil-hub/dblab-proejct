import { apiRequest } from "./api";

export async function loginWithUsers(email, password) {
  const resp = await apiRequest("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password })
  });

  return {
    user_id: resp.user_id ?? resp.userId,
    role: resp.role,
    name: resp.name,
    email: resp.email,
    raw: resp
  };
}

export function signupUser(payload) {
  return apiRequest("/Users", {
    method: "POST",
    body: JSON.stringify(payload)
  });
}
