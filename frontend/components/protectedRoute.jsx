// frontend/components/protectedRoute.jsx
import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuthContext } from '../context/AuthContext';

const ProtectedRoute = ({ children, allowedRoles }) => {
    const { user, userToken } = useAuthContext();

    if (!userToken) {
        return <Navigate to="/login" replace />;
    }

    if (allowedRoles && user?.role && !allowedRoles.includes(user.role)) {
        return <Navigate to="/dashboard" replace />;
    }

    return children;
};

export default ProtectedRoute;