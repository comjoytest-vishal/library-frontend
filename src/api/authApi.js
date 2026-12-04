
import api from "./axios";

// Check currently authenticated user
export const getCurrentUser = async () => {
    const response = await api.get("/me");
    return response.data;
};

// Logout user
export const logoutUser = async () => {
    const response = await api.post("/logout");
    return response.data;
};