
import { createContext, useContext, useEffect, useState } from "react";
import { getCurrentUser, logoutUser } from "../api/authApi";

// Create authentication context
const AuthContext = createContext(null);

// Provider component
export const AuthProvider = ({ children }) => {

    const [user, setUser] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    // Check authentication with backend
    const checkAuth = async () => {

        try {
            const data = await getCurrentUser();

            setUser(data.user);

        } catch (error) {

            setUser(null);

        } finally {

            setIsLoading(false);
        }
    };

    // Logout user
    const logout = async () => {

        try {

            await logoutUser();

        } finally {

            // Clear user from React state
            setUser(null);
        }
    };

    // Check authentication when application loads
    useEffect(() => {
        checkAuth();
    }, []);

    const value = {
        user,
        isAuthenticated: Boolean(user),
        isLoading,
        checkAuth,
        logout
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};

// Custom hook to access authentication context
export const useAuth = () => {
    return useContext(AuthContext);
};
