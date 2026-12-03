
import axios from "axios";

const baseURL = import.meta.env.VITE_API_BASE_URL;

const api = axios.create({
    baseURL,
    withCredentials: true,

    headers: {
        "Content-Type": "application/json",
        "Accept": "application/json"
    },
});

// Separate Axios instance for refreshing the access token
const refreshApi = axios.create({
    baseURL,
    withCredentials: true,

    headers: {
        "Content-Type": "application/json",
        "Accept": "application/json"
    },
});

// Prevent multiple simultaneous refresh requests
let isRefreshing = false;
let refreshPromise = null;

// Response interceptor
api.interceptors.response.use(
    (response) => {
        return response;
    },

    async (error) => {
        const originalRequest = error.config;

        if (!originalRequest) {
            return Promise.reject(error);
        }

        const requestUrl = originalRequest.url || "";

        // Handle only 401 responses
        if (
            error.response?.status === 401 &&
            !originalRequest._retry &&
            !requestUrl.endsWith("/login") &&
            !requestUrl.endsWith("/refresh")
        ) {
            // Prevent infinite retry
            originalRequest._retry = true;

            try {
                if (!isRefreshing) {
                    isRefreshing = true;
                    refreshPromise = refreshApi.post("/refresh");
                }

                // Wait for refresh to finish
                await refreshPromise;

                isRefreshing = false;
                refreshPromise = null;

                // Retry original request
                return api(originalRequest);

            } catch (refreshError) {
                isRefreshing = false;
                refreshPromise = null;

                // Redirect only when the refresh token is rejected
                if (refreshError.response?.status === 401) {
                    // Redirect only if the user is not already on Login
if (!window.location.pathname.endsWith("/login")) {

    console.log("Session expired. Please login again.");

    window.location.replace("/library/login");
}
                }

                return Promise.reject(refreshError);
            }
        }

        return Promise.reject(error);
    }
);

export default api;
