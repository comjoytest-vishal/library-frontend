
import { createContext, useContext, useEffect, useState } from "react";
import { getCurrentUser } from "../api/authApi";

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

    // Check authentication when application loads
    useEffect(() => {
        checkAuth();
    }, []);

    const value = {
        user,
        isAuthenticated: Boolean(user),
        isLoading,
        checkAuth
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
