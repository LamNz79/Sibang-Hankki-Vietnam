import { apiFetch, apiSend, getCsrfToken } from "@/lib/api/client";
import { apiEndpoints } from "@/lib/api/endpoints";

export type SessionUser = {
  id: string;
  userid: string;
  role: "CUSTOMER" | "OWNER" | "STAFF" | "ADMIN";
  restaurantId: string | null;
};

export type CustomerRegistration = {
  userid: string;
  email: string;
  name: string;
  phone: string;
  password: string;
};

export type RegisteredCustomer = Omit<CustomerRegistration, "phone" | "password"> & {
  id: string;
  role: "CUSTOMER";
};

export function getSessionUser(signal?: AbortSignal) {
  return apiFetch<SessionUser>(apiEndpoints.authMe, {
    cache: "no-store",
    signal,
  });
}

// Spring's form login takes a urlencoded body, so this one cannot go through apiSend.
export async function login(userid: string, password: string) {
  const csrf = await getCsrfToken();

  await apiFetch<void>(apiEndpoints.authLogin, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      [csrf.headerName]: csrf.token,
    },
    body: new URLSearchParams({ userid, password }),
  });

  return getSessionUser();
}

export function registerCustomer(registration: CustomerRegistration) {
  return apiSend<RegisteredCustomer>("POST", apiEndpoints.authRegister, registration);
}

export function logout() {
  return apiSend<void>("POST", apiEndpoints.authLogout);
}

export function changePassword(currentPassword: string, newPassword: string) {
  return apiSend<void>("PATCH", apiEndpoints.authPassword, { currentPassword, newPassword });
}
