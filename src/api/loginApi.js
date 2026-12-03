import api from "./axios";

// Login API
export const loginUser = async (credentials) => {
    const response = await api.post("/login", credentials);
    return response.data;
};
