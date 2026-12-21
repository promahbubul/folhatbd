import axios from "axios";
import { createAuthClient } from "better-auth/react";

export const api = axios.create({ baseURL: "/api" });

api.interceptors.response.use(
  (res) => res.data,
  (err) => {
    err.message = err.response?.data?.message ?? "Connection problem. Please try again.";
    return Promise.reject(err);
  },
);

export const authClient = createAuthClient();
