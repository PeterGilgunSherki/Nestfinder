// frontend/App.jsx
import React, { Suspense, lazy } from 'react';
import { Routes, Route } from 'react-router-dom';
import Homepage from './components/homepage';
import ProtectedRoute from './components/protectedRoute';

const Search = lazy(() => import('./components/search'));
const Login = lazy(() => import('./components/login'));
const Register = lazy(() => import('./components/register'));
const Dashboard = lazy(() => import('./components/dashboard'));

function App() {
    return (
        <Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center' }}>Loading...</div>}>
            <Routes>
                <Route path="/" element={<Homepage />} />
                <Route path="/search" element={<Search />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route
                    path="/dashboard"
                    element={
                        <ProtectedRoute allowedRoles={['seeker', 'host', 'admin']}>
                            <Dashboard />
                        </ProtectedRoute>
                    }
                />
            </Routes>
        </Suspense>
    );
}

export default App;