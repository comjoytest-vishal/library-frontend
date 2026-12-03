
import api from "./axios";

// Check currently authenticated user
export const getCurrentUser = async () => {
    const response = await api.get("/me");
    return response.data;
};
