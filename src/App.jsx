
import { useEffect, useState } from "react";
import {
  Routes,
  Route,
  Navigate,
  Outlet,
} from "react-router-dom";

import Layout from "./components/Layout";
import Dashboard from "./pages/Dashboard";
import Groups from "./pages/Groups";
import Participants from "./pages/Participants";
import Notifications from "./pages/Notifications";
import Settings from "./pages/Settings";
import Login from "./pages/Login";

const API = "http://localhost:8000/api";

// Protect application pages
function ProtectedRoute() {
  const [authenticated, setAuthenticated] = useState(null);

  useEffect(() => {
    let isMounted = true;

    const checkAuthentication = async () => {
      try {
        const response = await fetch(`${API}/user`, {
          method: "GET",
          credentials: "include",
          headers: {
            Accept: "application/json",
          },
        });

        if (isMounted) {
          setAuthenticated(response.ok);
        }
      } catch (error) {
        if (isMounted) {
          setAuthenticated(false);
        }
      }
    };

    checkAuthentication();

    return () => {
      isMounted = false;
    };
  }, []);

if (authenticated === null) {
  return (
    <main className="content">
      <div className="page-loading">
        <div className="loading-spinner"></div>
      </div>
    </main>
  );
}

  if (!authenticated) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}

function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

     <Route element={<ProtectedRoute />}>
  <Route element={<Layout />}>
    <Route
      path="/"
      element={<Navigate to="/dashboard" replace />}
    />

    <Route path="/dashboard" element={<Dashboard />} />
    <Route path="/groups" element={<Groups />} />
    <Route path="/participants" element={<Participants />} />
    <Route path="/notifications" element={<Notifications />} />
    <Route path="/settings" element={<Settings />} />
  </Route>
  </Route> 
    </Routes>
  );
}

export default App;
