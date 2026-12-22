import React, { useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { Container } from "react-bootstrap";

const AuthSuccess = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  useEffect(() => {
    const handleAuth = async () => {
      const token = searchParams.get("token");
      const error = searchParams.get("error");

      console.log("=== AUTH SUCCESS ===");
      console.log("Token:", token ? "Present" : "Missing");
      console.log("Error:", error);

      if (error) {
        alert("Authentication failed");
        window.location.href = "/login";
        return;
      }

      if (!token) {
        console.error("No token");
        window.location.href = "/login";
        return;
      }

      try {
        console.log("Storing token...");
        localStorage.setItem("token", token);

        console.log("Fetching user...");
        const response = await fetch("http://localhost:8000/api/auth/me", {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });

        console.log("Response status:", response.status);

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        const data = await response.json();
        console.log("User data:", data);

        if (data.success && data.data) {
          console.log("Storing user...");
          localStorage.setItem("user", JSON.stringify(data.data));

          console.log("Redirecting...");
          const path = data.data.role === "admin" ? "/admin" : "/dashboard";

          // Force full page reload
          window.location.href = path;
        } else {
          throw new Error("Invalid response");
        }
      } catch (error) {
        console.error("Auth error:", error);
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        alert("❌ Authentication failed. Please try again.");
        window.location.href = "/login";
      }
    };

    handleAuth();
  }, [searchParams]);

  return (
    <div
      className="min-vh-100 d-flex align-items-center justify-content-center"
      style={{
        background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
      }}
    >
      <Container className="text-center">
        <div
          className="bg-white p-5 rounded-4 shadow-lg"
          style={{ maxWidth: "400px", margin: "0 auto" }}
        >
          <div
            className="spinner-border text-primary mb-3"
            role="status"
            style={{ width: "3rem", height: "3rem" }}
          >
            <span className="visually-hidden">Loading...</span>
          </div>
          <h4>Signing you in...</h4>
          <p className="text-muted">Please wait...</p>
        </div>
      </Container>
    </div>
  );
};

export default AuthSuccess;
