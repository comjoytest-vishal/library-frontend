import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function ProtectedRoute() {

    const { isAuthenticated, isLoading } = useAuth();

    // Wait until authentication check finishes
    if (isLoading) {
        return <div>Checking authentication...</div>;
    }

    // Redirect unauthenticated users to Login
    if (!isAuthenticated) {
        return <Navigate to="/login" replace />;
    }

    // Allow authenticated users to access the requested page
    return <Outlet />;
}

export default ProtectedRoute;
