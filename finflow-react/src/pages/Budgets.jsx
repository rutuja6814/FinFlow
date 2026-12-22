import React, { useState, useEffect } from "react";
import {
  Container,
  Row,
  Col,
  Card,
  Button,
  Modal,
  Form,
  Badge,
  Table,
  ProgressBar,
  InputGroup,
  Alert,
} from "react-bootstrap";
import Navigation from "../components/Navbar";
import LoadingSpinner from "../components/LoadingSpinner";
import { budgetsAPI, transactionsAPI } from "../services/api";

const Budgets = () => {
  const [budgets, setBudgets] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState(null);
  const [budgetType, setBudgetType] = useState("monthly");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [categoryAmounts, setCategoryAmounts] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const categories = [
    "Food",
    "Transport",
    "Entertainment",
    "Education",
    "Shopping",
    "Bills",
    "Healthcare",
    "Other",
  ];

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [budgetsRes, transactionsRes] = await Promise.all([
        budgetsAPI.getAll(),
        transactionsAPI.getAll(),
      ]);

      const budgetData = budgetsRes?.data || [];
      const transactionData = transactionsRes?.data || [];

      if (Array.isArray(budgetData)) {
        const budgetsWithSpent = calculateSpentAmounts(
          budgetData,
          transactionData
        );
        setBudgets(budgetsWithSpent);
      }

      if (Array.isArray(transactionData)) {
        setTransactions(transactionData);
      }
    } catch (error) {
      console.error("Error loading data:", error);
    } finally {
      setLoading(false);
    }
  };

  const calculateSpentAmounts = (budgetsList, transactionsList) => {
    if (!Array.isArray(budgetsList) || !Array.isArray(transactionsList)) {
      return [];
    }

    return budgetsList.map((budget) => {
      const relevantTransactions = transactionsList.filter(
        (t) =>
          t.type === "expense" &&
          t.category === budget.category &&
          new Date(t.date) >= new Date(budget.startDate) &&
          new Date(t.date) <= new Date(budget.endDate)
      );

      const spent = relevantTransactions.reduce(
        (sum, t) => sum + (parseFloat(t.amount) || 0),
        0
      );
      const percentageUsed =
        budget.amount > 0 ? Math.round((spent / budget.amount) * 100) : 0;

      return {
        ...budget,
        spent: spent || 0,
        percentageUsed: percentageUsed || 0,
      };
    });
  };

  const getMonthlyDateRange = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = today.getMonth();
    const start = new Date(year, month, 1);
    const end = new Date(year, month + 1, 0);
    return {
      startDate: start.toISOString().split("T")[0],
      endDate: end.toISOString().split("T")[0],
    };
  };

  const get30DayCycle = (startDateStr) => {
    const start = new Date(startDateStr || new Date());
    const end = new Date(start);
    end.setDate(end.getDate() + 29);
    return {
      startDate: start.toISOString().split("T")[0],
      endDate: end.toISOString().split("T")[0],
    };
  };

  const handleCreateBudget = () => {
    setError("");
    setEditMode(false);
    setSelectedPeriod(null);
    setBudgetType("monthly");
    const dateRange = getMonthlyDateRange();
    setStartDate(dateRange.startDate);
    setEndDate(dateRange.endDate);
    const initialAmounts = {};
    categories.forEach((cat) => {
      initialAmounts[cat] = "";
    });
    setCategoryAmounts(initialAmounts);
    setShowModal(true);
  };

  const handleEditBudget = (period) => {
    setError("");
    setEditMode(true);
    setSelectedPeriod(period);
    setStartDate(period.startDate);
    setEndDate(period.endDate);
    const start = new Date(period.startDate);
    setBudgetType(start.getDate() === 1 ? "monthly" : "custom");
    const amounts = {};
    categories.forEach((cat) => {
      const existing = period.budgets.find((b) => b.category === cat);
      amounts[cat] = existing ? existing.amount.toString() : "";
    });
    setCategoryAmounts(amounts);
    setShowModal(true);
  };

  const handleBudgetTypeChange = (type) => {
    setBudgetType(type);
    const dateRange =
      type === "monthly" ? getMonthlyDateRange() : get30DayCycle(startDate);
    setStartDate(dateRange.startDate);
    setEndDate(dateRange.endDate);
  };

  const handleStartDateChange = (date) => {
    setStartDate(date);
    if (budgetType === "custom") {
      const dateRange = get30DayCycle(date);
      setEndDate(dateRange.endDate);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    setError("");
    setSubmitting(true);

    try {
      if (!startDate || !endDate) throw new Error("Dates are required");

      const startDateObj = new Date(startDate);
      const endDateObj = new Date(endDate);
      if (isNaN(startDateObj.getTime()) || isNaN(endDateObj.getTime())) {
        throw new Error("Invalid date format");
      }
      if (endDateObj <= startDateObj) {
        throw new Error("End date must be after start date");
      }

      const categoriesToSave = Object.entries(categoryAmounts)
        .filter(([cat, amount]) => parseFloat(amount) > 0)
        .map(([category, amount]) => ({
          category,
          amount: parseFloat(amount),
        }));

      if (categoriesToSave.length === 0) {
        setError("Please set at least one category budget");
        setSubmitting(false);
        return;
      }

      if (editMode && selectedPeriod) {
        for (const budget of selectedPeriod.budgets) {
          await budgetsAPI.delete(budget._id);
        }
      }

      for (const { category, amount } of categoriesToSave) {
        await budgetsAPI.create({
          category,
          amount,
          period: "monthly",
          startDate,
          endDate,
        });
      }

      alert(`✅ Budget ${editMode ? "updated" : "created"} successfully!`);
      setShowModal(false);
      await loadData();
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message;
      setError(errorMsg);
      alert("❌ Error: " + errorMsg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteBudget = async (period) => {
    if (
      !window.confirm(
        `Delete budget for ${formatDateRange(
          period.startDate,
          period.endDate
        )}?`
      )
    )
      return;
    try {
      for (const budget of period.budgets) {
        await budgetsAPI.delete(budget._id);
      }
      alert("✅ Budget deleted!");
      await loadData();
    } catch (error) {
      alert("❌ " + error.message);
    }
  };

  const budgetPeriods = budgets.reduce((acc, budget) => {
    const key = `${budget.startDate}_${budget.endDate}`;
    if (!acc[key]) {
      acc[key] = {
        startDate: budget.startDate,
        endDate: budget.endDate,
        budgets: [],
      };
    }
    acc[key].budgets.push(budget);
    return acc;
  }, {});

  const sortedPeriods = Object.values(budgetPeriods).sort(
    (a, b) => new Date(b.startDate) - new Date(a.startDate)
  );

  const formatDateRange = (start, end) => {
    const s = new Date(start);
    const e = new Date(end);
    return `${s.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    })} - ${e.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    })}`;
  };

  const getDaysInPeriod = (start, end) => {
    return (
      Math.ceil((new Date(end) - new Date(start)) / (1000 * 60 * 60 * 24)) + 1
    );
  };

  if (loading) {
    return (
      <>
        <Navigation />
        <Container className="mt-4">
          <LoadingSpinner message="Loading budgets..." />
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
              <i className="fas fa-wallet me-2"></i>My Budgets
            </h2>
            <p style={{ color: "#6b7280" }}>
              Manage your monthly spending limits
            </p>
          </Col>
          <Col className="text-end">
            <Button variant="primary" onClick={handleCreateBudget}>
              <i className="fas fa-plus me-2"></i>Create Budget
            </Button>
          </Col>
        </Row>

        {sortedPeriods.length === 0 ? (
          <Card className="border-0 shadow-sm">
            <Card.Body className="text-center py-5">
              <i className="fas fa-wallet fa-4x text-muted mb-4"></i>
              <h4>No Budgets Yet</h4>
              <p className="text-muted mb-4">
                Create your first budget to track spending
              </p>
              <Button variant="primary" size="lg" onClick={handleCreateBudget}>
                <i className="fas fa-plus me-2"></i>Create Budget
              </Button>
            </Card.Body>
          </Card>
        ) : (
          sortedPeriods.map((period, idx) => {
            const totalBudget = period.budgets.reduce(
              (sum, b) => sum + parseFloat(b.amount),
              0
            );
            const totalSpent = period.budgets.reduce(
              (sum, b) => sum + parseFloat(b.spent || 0),
              0
            );
            const overallPercentage =
              totalBudget > 0
                ? Math.round((totalSpent / totalBudget) * 100)
                : 0;
            const daysInPeriod = getDaysInPeriod(
              period.startDate,
              period.endDate
            );

            return (
              <Card
                key={idx}
                className="border-0 shadow-sm mb-4 budget-card-major"
              >
                <Card.Header
                  className="text-white"
                  style={{
                    background:
                      overallPercentage > 100
                        ? "linear-gradient(135deg, #ef4444 0%, #dc2626 100%)"
                        : overallPercentage > 75
                        ? "linear-gradient(135deg, #f59e0b 0%, #d97706 100%)"
                        : "linear-gradient(135deg, #10b981 0%, #059669 100%)",
                  }}
                >
                  <Row className="align-items-center">
                    <Col md={6}>
                      <h5 className="mb-1">
                        <i className="fas fa-calendar-alt me-2"></i>Budget
                        Period
                      </h5>
                      <div className="d-flex gap-3 align-items-center">
                        <span>
                          {formatDateRange(period.startDate, period.endDate)}
                        </span>
                        <Badge bg="light" text="dark">
                          {daysInPeriod} days
                        </Badge>
                      </div>
                    </Col>
                    <Col md={6} className="text-md-end">
                      <h4 className="mb-0">
                        ${totalSpent.toFixed(2)} / ${totalBudget.toFixed(2)}
                      </h4>
                      <ProgressBar
                        now={Math.min(overallPercentage, 100)}
                        variant="light"
                        style={{ height: "6px", marginTop: "8px" }}
                      />
                    </Col>
                  </Row>
                </Card.Header>

                <Card.Body className="p-0">
                  <Table hover responsive className="mb-0">
                    <thead>
                      <tr>
                        <th style={{ width: "25%" }}>Category</th>
                        <th style={{ width: "20%" }} className="text-end">
                          Budget
                        </th>
                        <th style={{ width: "20%" }} className="text-end">
                          Spent
                        </th>
                        <th style={{ width: "20%" }} className="text-end">
                          Remaining
                        </th>
                        <th style={{ width: "15%" }} className="text-center">
                          Progress
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {period.budgets
                        .sort((a, b) => a.category.localeCompare(b.category))
                        .map((budget) => {
                          const remaining = budget.amount - (budget.spent || 0);

                          return (
                            <tr key={budget._id}>
                              <td>
                                <i
                                  className="fas fa-circle me-2"
                                  style={{
                                    color:
                                      budget.percentageUsed > 100
                                        ? "#ef4444"
                                        : budget.percentageUsed > 75
                                        ? "#f59e0b"
                                        : "#10b981",
                                    fontSize: "8px",
                                  }}
                                ></i>
                                <strong>{budget.category}</strong>
                              </td>
                              <td className="text-end">
                                <strong>${budget.amount.toFixed(2)}</strong>
                              </td>
                              <td className="text-end">
                                <span
                                  className={
                                    budget.percentageUsed > 100
                                      ? "text-danger fw-bold"
                                      : budget.percentageUsed > 75
                                      ? "text-warning fw-bold"
                                      : "text-success"
                                  }
                                >
                                  ${(budget.spent || 0).toFixed(2)}
                                </span>
                              </td>
                              <td className="text-end">
                                <span
                                  className={
                                    remaining < 0
                                      ? "text-danger fw-bold"
                                      : "text-muted"
                                  }
                                >
                                  {remaining < 0 ? "-" : ""}$
                                  {Math.abs(remaining).toFixed(2)}
                                </span>
                              </td>
                              <td className="text-center">
                                <div className="d-flex align-items-center gap-2">
                                  <div className="flex-grow-1">
                                    <ProgressBar
                                      now={Math.min(budget.percentageUsed, 100)}
                                      variant={
                                        budget.percentageUsed > 100
                                          ? "danger"
                                          : budget.percentageUsed > 75
                                          ? "warning"
                                          : "success"
                                      }
                                      style={{ height: "8px" }}
                                    />
                                  </div>
                                  <Badge
                                    bg={
                                      budget.percentageUsed > 100
                                        ? "danger"
                                        : budget.percentageUsed > 75
                                        ? "warning"
                                        : "success"
                                    }
                                    style={{ minWidth: "50px" }}
                                  >
                                    {budget.percentageUsed}%
                                  </Badge>
                                </div>
                              </td>
                            </tr>
                          );
                        })}

                      {/* Total Row */}
                      <tr
                        className="table-active fw-bold"
                        style={{ borderTop: "2px solid #dee2e6" }}
                      >
                        <td>
                          <i className="fas fa-calculator me-2"></i>
                          TOTAL
                        </td>
                        <td className="text-end text-primary">
                          ${totalBudget.toFixed(2)}
                        </td>
                        <td className="text-end">
                          <span
                            className={
                              overallPercentage > 100
                                ? "text-danger"
                                : overallPercentage > 75
                                ? "text-warning"
                                : "text-success"
                            }
                          >
                            ${totalSpent.toFixed(2)}
                          </span>
                        </td>
                        <td className="text-end">
                          <span
                            className={
                              totalBudget - totalSpent < 0
                                ? "text-danger"
                                : "text-muted"
                            }
                          >
                            ${(totalBudget - totalSpent).toFixed(2)}
                          </span>
                        </td>
                        <td className="text-center">
                          <Badge
                            bg={
                              overallPercentage > 100
                                ? "danger"
                                : overallPercentage > 75
                                ? "warning"
                                : "success"
                            }
                            style={{ fontSize: "1rem", padding: "6px 12px" }}
                          >
                            {overallPercentage}%
                          </Badge>
                        </td>
                      </tr>
                    </tbody>
                  </Table>
                </Card.Body>

                <Card.Footer>
                  <div className="d-flex gap-2">
                    <Button
                      variant="outline-primary"
                      size="sm"
                      onClick={() => handleEditBudget(period)}
                      className="flex-grow-1"
                    >
                      <i className="fas fa-edit me-2"></i>Edit Budget
                    </Button>
                    <Button
                      variant="outline-danger"
                      size="sm"
                      onClick={() => handleDeleteBudget(period)}
                    >
                      <i className="fas fa-trash me-2"></i>Delete
                    </Button>
                  </div>
                </Card.Footer>
              </Card>
            );
          })
        )}
      </Container>

      {/* Create/Edit Modal */}
      <Modal
        show={showModal}
        onHide={() => setShowModal(false)}
        size="lg"
        centered
        backdrop="static"
      >
        <Modal.Header closeButton>
          <Modal.Title>
            <i
              className={`fas fa-${editMode ? "edit" : "plus-circle"} me-2`}
            ></i>
            {editMode ? "Edit Budget" : "Create Budget"}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {error && (
            <Alert variant="danger" dismissible onClose={() => setError("")}>
              {error}
            </Alert>
          )}

          <Form onSubmit={handleSubmit}>
            {!editMode && (
              <Card className="mb-4 bg-light border-0">
                <Card.Body>
                  <Form.Label className="fw-bold mb-3">
                    Budget Period Type
                  </Form.Label>
                  <Row>
                    <Col md={6}>
                      <div
                        className={`p-3 border rounded ${
                          budgetType === "monthly"
                            ? "border-primary bg-primary bg-opacity-10"
                            : ""
                        }`}
                        style={{ cursor: "pointer" }}
                        onClick={() => handleBudgetTypeChange("monthly")}
                      >
                        <Form.Check
                          type="radio"
                          label={
                            <div>
                              <strong>📅 Monthly</strong>
                              <br />
                              <small className="text-muted">
                                1st to last day of month
                              </small>
                            </div>
                          }
                          checked={budgetType === "monthly"}
                          onChange={() => handleBudgetTypeChange("monthly")}
                        />
                      </div>
                    </Col>
                    <Col md={6}>
                      <div
                        className={`p-3 border rounded ${
                          budgetType === "custom"
                            ? "border-primary bg-primary bg-opacity-10"
                            : ""
                        }`}
                        style={{ cursor: "pointer" }}
                        onClick={() => handleBudgetTypeChange("custom")}
                      >
                        <Form.Check
                          type="radio"
                          label={
                            <div>
                              <strong>🔄 30-Day Cycle</strong>
                              <br />
                              <small className="text-muted">
                                Custom start, 30 days
                              </small>
                            </div>
                          }
                          checked={budgetType === "custom"}
                          onChange={() => handleBudgetTypeChange("custom")}
                        />
                      </div>
                    </Col>
                  </Row>
                </Card.Body>
              </Card>
            )}

            {budgetType === "custom" && !editMode && (
              <Form.Group className="mb-4">
                <Form.Label className="fw-bold">Start Date</Form.Label>
                <Form.Control
                  type="date"
                  value={startDate}
                  onChange={(e) => handleStartDateChange(e.target.value)}
                  required
                />
              </Form.Group>
            )}

            <Card className="mb-4 border-primary">
              <Card.Body className="bg-primary bg-opacity-10">
                <Row className="text-center">
                  <Col>
                    <small className="text-muted d-block">Start</small>
                    <strong>{new Date(startDate).toLocaleDateString()}</strong>
                  </Col>
                  <Col xs={1}>
                    <i className="fas fa-arrow-right text-primary"></i>
                  </Col>
                  <Col>
                    <small className="text-muted d-block">End</small>
                    <strong>{new Date(endDate).toLocaleDateString()}</strong>
                  </Col>
                  <Col>
                    <small className="text-muted d-block">Days</small>
                    <strong>{getDaysInPeriod(startDate, endDate)}</strong>
                  </Col>
                </Row>
              </Card.Body>
            </Card>

            <h6 className="mb-3 fw-bold">Set Budget Amounts</h6>
            <Row className="g-3">
              {categories.map((category) => (
                <Col md={6} key={category}>
                  <InputGroup>
                    <InputGroup.Text style={{ minWidth: "140px" }}>
                      {category}
                    </InputGroup.Text>
                    <InputGroup.Text>$</InputGroup.Text>
                    <Form.Control
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="0.00"
                      value={categoryAmounts[category] || ""}
                      onChange={(e) =>
                        setCategoryAmounts({
                          ...categoryAmounts,
                          [category]: e.target.value,
                        })
                      }
                      disabled={submitting}
                    />
                  </InputGroup>
                </Col>
              ))}
            </Row>

            <Card className="mt-4 bg-light border-0">
              <Card.Body>
                <div className="d-flex justify-content-between">
                  <strong>Total Budget</strong>
                  <h4 className="mb-0 text-primary">
                    $
                    {Object.values(categoryAmounts)
                      .reduce((sum, v) => sum + (parseFloat(v) || 0), 0)
                      .toFixed(2)}
                  </h4>
                </div>
              </Card.Body>
            </Card>

            <div className="d-grid gap-2 mt-4">
              <Button
                variant="primary"
                type="submit"
                disabled={submitting}
                size="lg"
              >
                {submitting ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2"></span>
                    {editMode ? "Updating..." : "Creating..."}
                  </>
                ) : (
                  <>
                    <i
                      className={`fas fa-${editMode ? "save" : "plus"} me-2`}
                    ></i>
                    {editMode ? "Update Budget" : "Create Budget"}
                  </>
                )}
              </Button>
              <Button
                variant="outline-secondary"
                onClick={() => setShowModal(false)}
                disabled={submitting}
              >
                Cancel
              </Button>
            </div>
          </Form>
        </Modal.Body>
      </Modal>
    </>
  );
};

export default Budgets;
