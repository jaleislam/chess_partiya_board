import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useStore } from "../../app/store/PartiyaStore.jsx";

export function ProtectedRoute({ children }) {
  const { state } = useStore();
  const location = useLocation();

  if (!state.currentUserId) {
    // Login olmayan istifadəçini, hara getmək istədiyini yadda saxlayaraq,
    // /login səhifəsinə yönləndiririk.
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return children;
}
