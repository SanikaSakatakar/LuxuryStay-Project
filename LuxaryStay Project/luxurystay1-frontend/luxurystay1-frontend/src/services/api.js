import axios from "axios";

const api = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/api",
    headers: {
        "Content-Type": "application/json",
    },
});

// Attach the JWT (if we have one) to every outgoing request.
api.interceptors.request.use((config) => {
    const token = localStorage.getItem("ls_token");
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// A 401 means the token is missing/expired — clear the stale session so the
// UI doesn't keep pretending the user is logged in.
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem("ls_token");
            localStorage.removeItem("ls_currentUser");
        }
        return Promise.reject(error);
    }
);

export default api;
