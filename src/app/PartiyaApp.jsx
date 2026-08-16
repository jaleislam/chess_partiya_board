import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { PartiyaProvider, useStore } from "./store/PartiyaStore.jsx";
import { AuthScreen } from "../features/auth/AuthScreen.jsx";
import { Dashboard } from "../features/games/Dashboard.jsx";
import { ProtectedRoute } from "../features/auth/ProtectedRoute.jsx";
import { ErrorBoundary } from "../shared/components/ErrorBoundary.jsx";
import "../partiya.scss";

function RootRedirect() {
  const { state } = useStore();
  return <Navigate to={state.currentUserId ? "/dashboard" : "/login"} replace />;
}

function Shell() {
  return (
    <div className="partiya-app">
      <Routes>
        <Route path="/" element={<RootRedirect />} />
        <Route path="/login" element={<AuthScreen mode="login" />} />
        <Route path="/signup" element={<AuthScreen mode="signup" />} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        {/* Tanınmayan bütün yollar login-ə yönləndirilir */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </div>
  );
}

export default function PartiyaApp() {
  return (
    <ErrorBoundary
      title="Tətbiq gözlənilməz xəta ilə qarşılaşdı"
      message="Narahat olma, dataların itmir. Aşağıdan yenidən cəhd et."
    >
      <PartiyaProvider>
        <BrowserRouter>
          <Shell />
        </BrowserRouter>
      </PartiyaProvider>
    </ErrorBoundary>
  );
}
