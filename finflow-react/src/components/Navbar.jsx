import React, { useState, useEffect } from "react";
import {
  Navbar,
  Nav,
  Container,
  NavDropdown,
  OverlayTrigger,
  Tooltip,
} from "react-bootstrap";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const Navigation = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    const savedMode = localStorage.getItem("darkMode") === "true";
    setDarkMode(savedMode);
    applyDarkMode(savedMode);
  }, []);

  const applyDarkMode = (isDark) => {
    if (isDark) {
      document.body.classList.add("dark-mode");
      document.documentElement.setAttribute("data-theme", "dark");
    } else {
      document.body.classList.remove("dark-mode");
      document.documentElement.setAttribute("data-theme", "light");
    }
  };

  const toggleDarkMode = () => {
    const newMode = !darkMode;
    setDarkMode(newMode);
    localStorage.setItem("darkMode", newMode.toString());
    applyDarkMode(newMode);
  };

  const handleLogout = async () => {
    if (window.confirm("Are you sure you want to logout?")) {
      await logout();
      navigate("/login");
    }
  };

  const isActive = (path) => location.pathname === path;
  const isAdmin = user?.role === "admin";

  // ✅ Restriction Warning Tooltip
  const restrictionTooltip = (
    <Tooltip id="restriction-tooltip" className="custom-tooltip">
      <div className="text-start">
        <strong className="d-block mb-2">
          <i className="fas fa-exclamation-triangle me-2"></i>
          Account Restricted
        </strong>
        <p className="mb-2 small">
          This account has been temporarily restricted. Please contact admin for
          further details.
        </p>
        <p className="mb-0 small">
          You won't be able to make any new additions on the website.
        </p>
      </div>
    </Tooltip>
  );

  return (
    <Navbar
      expand="lg"
      className="navbar-modern shadow-sm"
      style={{
        background: darkMode ? "#1f2937" : "#ffffff",
        borderBottom: `1px solid ${darkMode ? "#374151" : "#e5e7eb"}`,
      }}
    >
      <Container>
        <Navbar.Brand
          as={Link}
          to={isAdmin ? "/admin" : "/dashboard"}
          className="fw-bold d-flex align-items-center gap-2"
          style={{
            fontSize: "1.5rem",
            color: darkMode ? "#fff" : "#111827",
          }}
        >
          <i className="fas fa-graduation-cap" style={{ color: "#6366f1" }}></i>
          <span className="gradient-text">FinFlow</span>
        </Navbar.Brand>

        <Navbar.Toggle
          aria-controls="basic-navbar-nav"
          style={{
            border: "none",
            color: darkMode ? "#fff" : "#000",
          }}
        />

        <Navbar.Collapse id="basic-navbar-nav">
          <Nav className="ms-auto align-items-lg-center gap-1">
            {!isAdmin && (
              <>
                <Nav.Link
                  as={Link}
                  to="/dashboard"
                  className={`nav-link-modern ${
                    isActive("/dashboard") ? "active" : ""
                  }`}
                  style={{ color: darkMode ? "#e5e7eb" : "#111827" }}
                >
                  <i className="fas fa-home me-2"></i>Dashboard
                </Nav.Link>

                <Nav.Link
                  as={Link}
                  to="/transactions"
                  className={`nav-link-modern ${
                    isActive("/transactions") ? "active" : ""
                  }`}
                  style={{ color: darkMode ? "#e5e7eb" : "#111827" }}
                >
                  <i className="fas fa-exchange-alt me-2"></i>Transactions
                </Nav.Link>

                <Nav.Link
                  as={Link}
                  to="/budgets"
                  className={`nav-link-modern ${
                    isActive("/budgets") ? "active" : ""
                  }`}
                  style={{ color: darkMode ? "#e5e7eb" : "#111827" }}
                >
                  <i className="fas fa-wallet me-2"></i>Budgets
                </Nav.Link>

                <Nav.Link
                  as={Link}
                  to="/analytics"
                  className={`nav-link-modern ${
                    isActive("/analytics") ? "active" : ""
                  }`}
                  style={{ color: darkMode ? "#e5e7eb" : "#111827" }}
                >
                  <i className="fas fa-chart-line me-2"></i>Analytics
                </Nav.Link>
              </>
            )}

            <Nav.Link
              as={Link}
              to="/chatbot"
              className={`nav-link-modern ${
                isActive("/chatbot") ? "active" : ""
              }`}
              style={{ color: darkMode ? "#e5e7eb" : "#111827" }}
            >
              <i className="fas fa-robot me-2"></i>AI Advisor
            </Nav.Link>

            {isAdmin && (
              <Nav.Link
                as={Link}
                to="/admin"
                className={`nav-link-modern ${
                  isActive("/admin") ? "active" : ""
                }`}
                style={{ color: darkMode ? "#e5e7eb" : "#111827" }}
              >
                <i className="fas fa-user-shield me-2"></i>Admin
              </Nav.Link>
            )}

            <Nav.Link
              onClick={toggleDarkMode}
              className="nav-link-modern"
              style={{
                color: darkMode ? "#e5e7eb" : "#111827",
                cursor: "pointer",
              }}
              title={darkMode ? "Light Mode" : "Dark Mode"}
            >
              <i className={`fas fa-${darkMode ? "sun" : "moon"} fa-lg`}></i>
            </Nav.Link>

            {/* User Dropdown with Restriction Warning */}
            <NavDropdown
              title={
                <span style={{ color: darkMode ? "#e5e7eb" : "#111827" }}>
                  <i className="fas fa-user-circle me-2"></i>
                  {user?.name || "User"}
                  {/* ✅ RESTRICTION WARNING ICON */}
                  {user?.isRestricted && (
                    <OverlayTrigger
                      placement="bottom"
                      overlay={restrictionTooltip}
                      trigger={["hover", "focus"]}
                    >
                      <i
                        className="fas fa-exclamation-triangle ms-2 text-danger"
                        style={{
                          animation: "pulse 2s infinite",
                          cursor: "help",
                        }}
                      ></i>
                    </OverlayTrigger>
                  )}
                </span>
              }
              id="user-dropdown"
              align="end"
              className="nav-dropdown-modern"
            >
              {/* ✅ Restriction Alert in Dropdown */}
              {user?.isRestricted && (
                <>
                  <div className="px-3 py-2 bg-danger bg-opacity-10 border-start border-danger border-3 mb-2">
                    <small className="text-danger fw-bold d-block mb-1">
                      <i className="fas fa-ban me-1"></i>Account Restricted
                    </small>
                    <small
                      className="text-muted d-block"
                      style={{ fontSize: "0.75rem" }}
                    >
                      Contact admin for details
                    </small>
                  </div>
                  <NavDropdown.Divider />
                </>
              )}

              <NavDropdown.Item as={Link} to="/profile">
                <i className="fas fa-user-edit me-2 text-primary"></i>My Profile
              </NavDropdown.Item>

              <NavDropdown.Divider />

              <NavDropdown.Item onClick={handleLogout}>
                <i className="fas fa-sign-out-alt me-2 text-danger"></i>Logout
              </NavDropdown.Item>
            </NavDropdown>
          </Nav>
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
};

export default Navigation;
