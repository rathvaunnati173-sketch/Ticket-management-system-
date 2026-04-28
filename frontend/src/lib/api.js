import axios from "axios";

const rawBaseUrl = import.meta.env.VITE_API_URL || "/api/v1";
const trimmedBaseUrl = rawBaseUrl.replace(/\/+$/, "");

const baseURL = trimmedBaseUrl.endsWith("/api")
  ? `${trimmedBaseUrl}/v1`
  : trimmedBaseUrl;

const api = axios.create({
  baseURL,
  withCredentials: true,
});

export const isUnauthorizedError = (error) => {
  const status = error?.response?.status;
  const message = error?.response?.data?.message || "";
  return status === 401 || /unauthorized/i.test(message);
};

export { baseURL };
export default api;
