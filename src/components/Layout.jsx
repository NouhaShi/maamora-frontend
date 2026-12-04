
import { useEffect, useRef, useState } from "react";
import { Outlet, NavLink, useNavigate } from "react-router-dom";
import {
  Users,
  UserRound,
  Bell,
  Settings,
  Home,
  ChevronDown,
  LogOut,
} from "lucide-react";
import maamoraLogo from "../assets/maamora_logo.png";

const API = "http://localhost:8000";

function Layout() {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const [unreadCount, setUnreadCount] = useState(0);

  const dropdownRef = useRef(null);
  const navigate = useNavigate();
  // Fetch unread notifications count
useEffect(() => {
  let isMounted = true;

  const fetchUnreadCount = async () => {
    try {
      const response = await fetch(
        `${API}/api/notifications/unread-count`,
        {
          method: "GET",
          credentials: "include",
          headers: {
            Accept: "application/json",
          },
        }
      );

      if (!response.ok) {
        throw new Error("Unable to fetch unread notifications.");
      }

      const data = await response.json();

      if (isMounted) {
        setUnreadCount(data.unread_count || 0);
      }
    } catch (error) {
      console.error("Unread notifications error:", error);
    }
  };

  fetchUnreadCount();

  const interval = setInterval(fetchUnreadCount, 5000);

  return () => {
    isMounted = false;
    clearInterval(interval);
  };
}, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target)
      ) {
        setDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Logout using Laravel Sanctum
  const handleLogout = async () => {
    setLoggingOut(true);
    setLogoutError("");

    try {
      // Refresh CSRF cookie
      const csrfResponse = await fetch(
        `${API}/sanctum/csrf-cookie`,
        {
          method: "GET",
          credentials: "include",
          headers: {
            Accept: "application/json",
          },
        }
      );

      if (!csrfResponse.ok) {
        throw new Error("Unable to initialize secure logout.");
      }

      // Read XSRF token
      const xsrfCookie = document.cookie
        .split("; ")
        .find((cookie) => cookie.startsWith("XSRF-TOKEN="));

      if (!xsrfCookie) {
        throw new Error("CSRF token not found.");
      }

      const xsrfToken = decodeURIComponent(
        xsrfCookie.substring("XSRF-TOKEN=".length)
      );

      // Send logout request
      const response = await fetch(`${API}/api/logout`, {
        method: "POST",
        credentials: "include",
        headers: {
          Accept: "application/json",
          "X-XSRF-TOKEN": xsrfToken,
        },
      });

      if (!response.ok) {
        throw new Error("Logout failed. Please try again.");
      }

      // Clear cached dashboard data
      sessionStorage.removeItem("dashboard_cache");

      setDropdownOpen(false);

      // Return to Login page
      navigate("/login", { replace: true });
    } catch (error) {
      setLogoutError(error.message);
    } finally {
      setLoggingOut(false);
    }
  };

  const handleSettings = () => {
    setDropdownOpen(false);
    navigate("/settings");
  };

  return (
    <div className="app">
      {/* SIDEBAR */}
      <aside className="sidebar">
        <div className="logo">
          <div className="logo">
            <img
              src={maamoraLogo}
              alt="Maamora Logo"
              className="logo-image"
            />
            <div className="logo-subtitle">
              <h3>GROUP MONITOR</h3>
            </div>
          </div>
        </div>

        <nav className="navigation">
          <NavLink
            to="/dashboard"
            className={({ isActive }) =>
              `nav-item ${isActive ? "active" : ""}`
            }
          >
            <Home className="nav-icon" />
            <span>Dashboard</span>
          </NavLink>

          <NavLink
            to="/groups"
            className={({ isActive }) =>
              `nav-item ${isActive ? "active" : ""}`
            }
          >
            <Users className="nav-icon" />
            <span>Groups</span>
          </NavLink>

          <NavLink
            to="/participants"
            className={({ isActive }) =>
              `nav-item ${isActive ? "active" : ""}`
            }
          >
            <UserRound className="nav-icon" />
            <span>Participants</span>
          </NavLink>

          <NavLink
            to="/notifications"
            className={({ isActive }) =>
              `nav-item ${isActive ? "active" : ""}`
            }
          >
            <Bell className="nav-icon" />
            <span>Notifications</span>
          </NavLink>
        </nav>

        <div className="sidebar-bottom">
          <NavLink
            to="/settings"
            className={({ isActive }) =>
              `nav-item ${isActive ? "active" : ""}`
            }
          >
            <Settings className="nav-icon" />
            <span>Settings</span>
          </NavLink>
        </div>
      </aside>

      {/* MAIN AREA */}
      <div className="main-area">
        <header className="top-header">
          <div className="search">
            <span>⌕</span>
            <input
              type="text"
              placeholder="Search groups, participants..."
            />
          </div>

          <div className="user-area">
           <button
             type="button"
              className="notification-bell"
             onClick={() => navigate("/notifications")}
             aria-label={`${unreadCount} unread notifications`}
            >
            <Bell size={24} strokeWidth={1.8} />

              {unreadCount > 0 && (
               <span className="notification-badge">
           {unreadCount > 99 ? "99+" : unreadCount}
            </span>
            )}
           </button>

            <div className="avatar">A</div>

            {/* ADMIN DROPDOWN */}
            <div className="admin-dropdown" ref={dropdownRef}>
              <button
                type="button"
                className="admin-dropdown-trigger"
                onClick={() => {
                  setDropdownOpen((previous) => !previous);
                  setLogoutError("");
                }}
                aria-expanded={dropdownOpen}
              >
                <strong>Admin</strong>
                <ChevronDown
                  size={15}
                  className={dropdownOpen ? "chevron-open" : ""}
                />
              </button>

              {dropdownOpen && (
                <div className="admin-dropdown-menu">
                  <div className="dropdown-admin-info">
                    <UserRound size={20} />
                    <span>Admin</span>
                  </div>

                  <div className="dropdown-divider"></div>

                  <button
                    type="button"
                    className="dropdown-menu-item"
                    onClick={handleSettings}
                  >
                    <UserRound size={19} />
                    <span>Profile & Settings</span>
                  </button>

                  <button
                    type="button"
                    className="dropdown-menu-item logout-item"
                    onClick={handleLogout}
                    disabled={loggingOut}
                  >
                    <LogOut size={19} />
                    <span>
                      {loggingOut ? "Logging out..." : "Log Out"}
                    </span>
                  </button>

                  {logoutError && (
                    <p className="dropdown-error">{logoutError}</p>
                  )}
                </div>
              )}
            </div>
          </div>
        </header>

        <Outlet />
      </div>
    </div>
  );
}

export default Layout;
