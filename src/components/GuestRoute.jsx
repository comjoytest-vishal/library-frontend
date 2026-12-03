import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function GuestRoute() {

    const { isAuthenticated, isLoading } = useAuth();

    // Wait until authentication check finishes
    if (isLoading) {
        return <div>Checking authentication...</div>;
    }

    // Redirect authenticated users to Dashboard
    if (isAuthenticated) {
        return <Navigate to="/dashboard" replace />;
    }

    // Allow unauthenticated users to access Login
    return <Outlet />;
}

export default GuestRoute;
