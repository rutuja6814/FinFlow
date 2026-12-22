import React, { useState, useEffect } from "react";
import {
  Container,
  Row,
  Col,
  Card,
  Form,
  Button,
  Alert,
  Badge,
} from "react-bootstrap";
import { useAuth } from "../context/AuthContext";
import { authAPI } from "../services/api";
import Navigation from "../components/Navbar";
import LoadingSpinner from "../components/LoadingSpinner";

const Profile = () => {
  const { user, updateUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    dateOfBirth: "",
    university: "",
    major: "",
    graduationYear: "",
    bio: "",
  });
  const [validationErrors, setValidationErrors] = useState({});

  useEffect(() => {
    if (user) {
      console.log("User data:", user);
      console.log("CreatedAt:", user.createdAt);
      console.log("CreatedAt type:", typeof user.createdAt);
      setFormData({
        name: user.name || "",
        email: user.email || "",
        phone: user.phone || "",
        dateOfBirth: user.dateOfBirth ? user.dateOfBirth.split("T")[0] : "",
        university: user.university || "",
        major: user.major || "",
        graduationYear: user.graduationYear || "",
        bio: user.bio || "",
      });
    }
  }, [user]);

  // ========== VALIDATION FUNCTIONS ==========

  const validateName = (name) => {
    // Only letters and spaces
    const nameRegex = /^[a-zA-Z\s]+$/;
    if (!name.trim()) {
      return "Name is required";
    }
    if (name.length < 2) {
      return "Name must be at least 2 characters";
    }
    if (name.length > 50) {
      return "Name cannot exceed 50 characters";
    }
    if (!nameRegex.test(name)) {
      return "Name can only contain letters and spaces";
    }
    return "";
  };

  const validatePhone = (phone) => {
    if (!phone) return ""; // Optional field

    // Remove spaces, dashes, parentheses for validation
    const cleaned = phone.replace(/[\s\-\(\)]/g, "");

    // Must be 10 digits (US format)
    const phoneRegex = /^\d{10}$/;
    if (!phoneRegex.test(cleaned)) {
      return "Phone must be 10 digits (US format)";
    }
    return "";
  };

  const validateDateOfBirth = (dob) => {
    if (!dob) return ""; // Optional field

    const date = new Date(dob);
    const today = new Date();
    const age = today.getFullYear() - date.getFullYear();

    if (age < 16) {
      return "Must be at least 16 years old";
    }
    if (age > 100) {
      return "Please enter a valid date of birth";
    }
    return "";
  };

  const validateUniversity = (university) => {
    if (!university) return ""; // Optional field

    // Only letters, spaces, and common punctuation
    const universityRegex = /^[a-zA-Z\s\.\,\-\']+$/;
    if (university.length > 100) {
      return "University name too long (max 100 characters)";
    }
    if (!universityRegex.test(university)) {
      return "University name can only contain letters, spaces, and basic punctuation";
    }
    return "";
  };

  const validateMajor = (major) => {
    if (!major) return ""; // Optional field

    // Letters, spaces, slashes (for double majors)
    const majorRegex = /^[a-zA-Z\s\/\-]+$/;
    if (major.length > 100) {
      return "Major name too long (max 100 characters)";
    }
    if (!majorRegex.test(major)) {
      return "Major can only contain letters, spaces, and hyphens";
    }
    return "";
  };

  const validateGraduationYear = (year) => {
    if (!year) return ""; // Optional field

    const currentYear = new Date().getFullYear();
    const yearNum = parseInt(year);

    if (isNaN(yearNum)) {
      return "Must be a valid year";
    }
    if (yearNum < currentYear - 10) {
      return `Year cannot be before ${currentYear - 10}`;
    }
    if (yearNum > currentYear + 10) {
      return `Year cannot be after ${currentYear + 10}`;
    }
    return "";
  };

  const validateBio = (bio) => {
    if (!bio) return ""; // Optional field

    if (bio.length > 200) {
      return "Bio cannot exceed 200 characters";
    }
    return "";
  };

  // ========== HANDLE INPUT CHANGE WITH VALIDATION ==========

  const handleChange = (e) => {
    const { name, value } = e.target;
    let processedValue = value;

    // Apply specific formatting/restrictions per field
    switch (name) {
      case "name":
        // Only allow letters and spaces
        processedValue = value.replace(/[^a-zA-Z\s]/g, "");
        break;

      case "phone":
        // Only allow numbers, spaces, dashes, parentheses
        processedValue = value.replace(/[^\d\s\-\(\)]/g, "");
        // Auto-format as (XXX) XXX-XXXX
        const cleaned = processedValue.replace(/\D/g, "");
        if (cleaned.length <= 3) {
          processedValue = cleaned;
        } else if (cleaned.length <= 6) {
          processedValue = `(${cleaned.slice(0, 3)}) ${cleaned.slice(3)}`;
        } else if (cleaned.length <= 10) {
          processedValue = `(${cleaned.slice(0, 3)}) ${cleaned.slice(
            3,
            6
          )}-${cleaned.slice(6)}`;
        } else {
          processedValue = `(${cleaned.slice(0, 3)}) ${cleaned.slice(
            3,
            6
          )}-${cleaned.slice(6, 10)}`;
        }
        break;

      case "university":
      case "major":
        // Only letters, spaces, and basic punctuation
        processedValue = value.replace(/[^a-zA-Z\s\.\,\-\'\/]/g, "");
        break;

      case "graduationYear":
        // Only numbers, max 4 digits
        processedValue = value.replace(/\D/g, "").slice(0, 4);
        break;

      case "bio":
        // Limit to 200 characters
        processedValue = value.slice(0, 200);
        break;

      default:
        processedValue = value;
    }

    setFormData((prev) => ({ ...prev, [name]: processedValue }));

    // Real-time validation
    const errors = { ...validationErrors };
    switch (name) {
      case "name":
        errors.name = validateName(processedValue);
        break;
      case "phone":
        errors.phone = validatePhone(processedValue);
        break;
      case "dateOfBirth":
        errors.dateOfBirth = validateDateOfBirth(processedValue);
        break;
      case "university":
        errors.university = validateUniversity(processedValue);
        break;
      case "major":
        errors.major = validateMajor(processedValue);
        break;
      case "graduationYear":
        errors.graduationYear = validateGraduationYear(processedValue);
        break;
      case "bio":
        errors.bio = validateBio(processedValue);
        break;
    }
    setValidationErrors(errors);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    // Validate all fields
    const errors = {
      name: validateName(formData.name),
      phone: validatePhone(formData.phone),
      dateOfBirth: validateDateOfBirth(formData.dateOfBirth),
      university: validateUniversity(formData.university),
      major: validateMajor(formData.major),
      graduationYear: validateGraduationYear(formData.graduationYear),
      bio: validateBio(formData.bio),
    };

    // Check if any errors
    const hasErrors = Object.values(errors).some((err) => err !== "");
    if (hasErrors) {
      setValidationErrors(errors);
      setError("Please fix all validation errors before submitting");
      return;
    }

    setLoading(true);

    try {
      const response = await authAPI.updateProfile(formData);

      if (response.success) {
        updateUser(response.data);
        setSuccess("✅ Profile updated successfully!");
        setTimeout(() => setSuccess(""), 3000);
      } else {
        setError(response.message || "Update failed");
      }
    } catch (err) {
      setError(
        err.response?.data?.message || err.message || "An error occurred"
      );
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <>
        <Navigation />
        <Container className="mt-4">
          <LoadingSpinner message="Loading profile..." />
        </Container>
      </>
    );
  }

  return (
    <>
      <Navigation />

      <Container fluid className="mt-4 px-4">
        <Row className="mb-4">
          <Col>
            <h2>
              <i className="fas fa-user-circle me-2"></i>
              My Profile
            </h2>
            <p style={{ color: "#6b7280" }}>Manage your personal information</p>
          </Col>
        </Row>

        <Row>
          <Col lg={8}>
            <Card className="border-0 shadow-sm">
              <Card.Header className="bg-white border-bottom">
                <h5 className="mb-0">
                  <i className="fas fa-id-card me-2"></i>
                  Basic Information
                </h5>
              </Card.Header>
              <Card.Body className="p-4">
                {success && (
                  <Alert
                    variant="success"
                    dismissible
                    onClose={() => setSuccess("")}
                  >
                    {success}
                  </Alert>
                )}

                {error && (
                  <Alert
                    variant="danger"
                    dismissible
                    onClose={() => setError("")}
                  >
                    {error}
                  </Alert>
                )}

                <Form onSubmit={handleSubmit}>
                  <Row>
                    {/* Full Name */}
                    <Col md={6}>
                      <Form.Group className="mb-3">
                        <Form.Label>
                          FULL NAME <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                          type="text"
                          name="name"
                          value={formData.name}
                          onChange={handleChange}
                          placeholder="John Doe"
                          required
                          isInvalid={!!validationErrors.name}
                          maxLength={50}
                        />
                        <Form.Control.Feedback type="invalid">
                          {validationErrors.name}
                        </Form.Control.Feedback>
                        <Form.Text className="text-muted">
                          Letters and spaces only, 2-50 characters
                        </Form.Text>
                      </Form.Group>
                    </Col>

                    {/* Email */}
                    <Col md={6}>
                      <Form.Group className="mb-3">
                        <Form.Label>
                          EMAIL <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                          type="email"
                          name="email"
                          value={formData.email}
                          disabled
                          readOnly
                          className="bg-light"
                        />
                        <Form.Text className="text-muted">
                          Email cannot be changed
                        </Form.Text>
                      </Form.Group>
                    </Col>

                    {/* Phone Number */}
                    <Col md={6}>
                      <Form.Group className="mb-3">
                        <Form.Label>PHONE NUMBER</Form.Label>
                        <Form.Control
                          type="tel"
                          name="phone"
                          value={formData.phone}
                          onChange={handleChange}
                          placeholder="(123) 456-7890"
                          isInvalid={!!validationErrors.phone}
                          maxLength={14}
                        />
                        <Form.Control.Feedback type="invalid">
                          {validationErrors.phone}
                        </Form.Control.Feedback>
                        <Form.Text className="text-muted">
                          10 digits, US format: (XXX) XXX-XXXX
                        </Form.Text>
                      </Form.Group>
                    </Col>

                    {/* Date of Birth */}
                    <Col md={6}>
                      <Form.Group className="mb-3">
                        <Form.Label>DATE OF BIRTH</Form.Label>
                        <Form.Control
                          type="date"
                          name="dateOfBirth"
                          value={formData.dateOfBirth}
                          onChange={handleChange}
                          max={
                            new Date(
                              new Date().setFullYear(
                                new Date().getFullYear() - 16
                              )
                            )
                              .toISOString()
                              .split("T")[0]
                          }
                          min={
                            new Date(
                              new Date().setFullYear(
                                new Date().getFullYear() - 100
                              )
                            )
                              .toISOString()
                              .split("T")[0]
                          }
                          isInvalid={!!validationErrors.dateOfBirth}
                        />
                        <Form.Control.Feedback type="invalid">
                          {validationErrors.dateOfBirth}
                        </Form.Control.Feedback>
                        <Form.Text className="text-muted">
                          Must be 16-100 years old
                        </Form.Text>
                      </Form.Group>
                    </Col>

                    {/* University */}
                    <Col md={6}>
                      <Form.Group className="mb-3">
                        <Form.Label>UNIVERSITY</Form.Label>
                        <Form.Control
                          type="text"
                          name="university"
                          value={formData.university}
                          onChange={handleChange}
                          placeholder="Northeastern University"
                          isInvalid={!!validationErrors.university}
                          maxLength={100}
                        />
                        <Form.Control.Feedback type="invalid">
                          {validationErrors.university}
                        </Form.Control.Feedback>
                        <Form.Text className="text-muted">
                          Letters and basic punctuation only
                        </Form.Text>
                      </Form.Group>
                    </Col>

                    {/* Major */}
                    <Col md={6}>
                      <Form.Group className="mb-3">
                        <Form.Label>MAJOR/FIELD OF STUDY</Form.Label>
                        <Form.Control
                          type="text"
                          name="major"
                          value={formData.major}
                          onChange={handleChange}
                          placeholder="Computer Science"
                          isInvalid={!!validationErrors.major}
                          maxLength={100}
                        />
                        <Form.Control.Feedback type="invalid">
                          {validationErrors.major}
                        </Form.Control.Feedback>
                        <Form.Text className="text-muted">
                          Letters, spaces, hyphens only
                        </Form.Text>
                      </Form.Group>
                    </Col>

                    {/* Graduation Year */}
                    <Col md={6}>
                      <Form.Group className="mb-3">
                        <Form.Label>GRADUATION YEAR</Form.Label>
                        <Form.Control
                          type="text"
                          name="graduationYear"
                          value={formData.graduationYear}
                          onChange={handleChange}
                          placeholder={new Date().getFullYear() + 2}
                          isInvalid={!!validationErrors.graduationYear}
                          maxLength={4}
                          inputMode="numeric"
                        />
                        <Form.Control.Feedback type="invalid">
                          {validationErrors.graduationYear}
                        </Form.Control.Feedback>
                        <Form.Text className="text-muted">
                          4-digit year (e.g., {new Date().getFullYear()})
                        </Form.Text>
                      </Form.Group>
                    </Col>

                    {/* Bio */}
                    <Col md={12}>
                      <Form.Group className="mb-3">
                        <Form.Label>
                          BIO
                          <span className="text-muted ms-2">
                            ({formData.bio.length}/200)
                          </span>
                        </Form.Label>
                        <Form.Control
                          as="textarea"
                          rows={4}
                          name="bio"
                          value={formData.bio}
                          onChange={handleChange}
                          placeholder="Tell us a bit about yourself..."
                          maxLength={200}
                          isInvalid={!!validationErrors.bio}
                        />
                        <Form.Control.Feedback type="invalid">
                          {validationErrors.bio}
                        </Form.Control.Feedback>
                        <Form.Text className="text-muted">
                          Maximum 200 characters
                        </Form.Text>
                      </Form.Group>
                    </Col>
                  </Row>

                  <div className="d-grid gap-2">
                    <Button
                      variant="primary"
                      type="submit"
                      disabled={
                        loading ||
                        Object.values(validationErrors).some(
                          (err) => err !== ""
                        )
                      }
                      size="lg"
                    >
                      {loading ? (
                        <>
                          <i className="fas fa-spinner fa-spin me-2"></i>
                          Updating Profile...
                        </>
                      ) : (
                        <>
                          <i className="fas fa-save me-2"></i>
                          Save Changes
                        </>
                      )}
                    </Button>
                  </div>
                </Form>
              </Card.Body>
            </Card>
          </Col>

          {/* Profile Summary Card */}
          <Col lg={4}>
            <Card className="border-0 shadow-sm">
              <Card.Header className="bg-primary text-white text-center py-4">
                <div
                  className="rounded-circle bg-white d-inline-flex align-items-center justify-content-center mb-3"
                  style={{ width: "80px", height: "80px" }}
                >
                  {user.profilePicture ? (
                    <img
                      src={user.profilePicture}
                      alt={user.name}
                      className="rounded-circle"
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                      }}
                    />
                  ) : (
                    <span
                      className="text-primary"
                      style={{ fontSize: "2.5rem" }}
                    >
                      {user.name?.charAt(0).toUpperCase()}
                    </span>
                  )}
                </div>
                <h5 className="mb-0">{user.name}</h5>
                <small className="opacity-75">{user.email}</small>
              </Card.Header>
              <Card.Body>
                <div className="mb-3">
                  <small className="text-muted d-block">Role</small>
                  <Badge
                    bg={user.role === "admin" ? "danger" : "primary"}
                    className="mt-1"
                  >
                    <i
                      className={`fas fa-${
                        user.role === "admin" ? "user-shield" : "user"
                      } me-1`}
                    ></i>
                    {user.role === "admin" ? "Administrator" : "Student - User"}
                  </Badge>
                </div>

                <div className="mb-3">
                  <small className="text-muted d-block">Member Since</small>
                  <strong>
                    {(() => {
                      if (!user.createdAt) return "Unknown";

                      try {
                        const date = new Date(user.createdAt);
                        // Check if valid date
                        if (isNaN(date.getTime())) return "Unknown";

                        return date.toLocaleDateString("en-US", {
                          month: "long",
                          day: "numeric",
                          year: "numeric",
                        });
                      } catch (err) {
                        console.error("Date parsing error:", err);
                        return "Unknown";
                      }
                    })()}
                  </strong>
                </div>

                {user.isRestricted && (
                  <Alert variant="danger" className="mb-0">
                    <i className="fas fa-ban me-2"></i>
                    <strong>Account Restricted</strong>
                  </Alert>
                )}
              </Card.Body>
            </Card>

            {/* Quick Stats */}
            <Card className="border-0 shadow-sm mt-3">
              <Card.Header className="bg-white">
                <h6 className="mb-0">
                  <i className="fas fa-chart-line me-2"></i>
                  Profile Completion
                </h6>
              </Card.Header>
              <Card.Body>
                {(() => {
                  const fields = [
                    "phone",
                    "dateOfBirth",
                    "university",
                    "major",
                    "graduationYear",
                    "bio",
                  ];
                  const filled = fields.filter((f) => formData[f]).length;
                  const percentage = Math.round((filled / fields.length) * 100);

                  return (
                    <>
                      <div className="mb-2">
                        <div className="d-flex justify-content-between mb-1">
                          <small>Completed</small>
                          <small className="fw-bold">{percentage}%</small>
                        </div>
                        <div className="progress" style={{ height: "10px" }}>
                          <div
                            className={`progress-bar ${
                              percentage === 100
                                ? "bg-success"
                                : percentage >= 50
                                ? "bg-warning"
                                : "bg-danger"
                            }`}
                            style={{ width: `${percentage}%` }}
                          ></div>
                        </div>
                      </div>
                      <small className="text-muted">
                        {filled} of {fields.length} optional fields completed
                      </small>
                    </>
                  );
                })()}
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </Container>
    </>
  );
};

export default Profile;
