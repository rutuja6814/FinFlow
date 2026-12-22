import React, { useState, useEffect } from "react";
import { Container, Row, Col, Card, ProgressBar, Badge } from "react-bootstrap";
import Navigation from "../components/Navbar";
import LoadingSpinner from "../components/LoadingSpinner";
import { transactionsAPI, budgetsAPI } from "../services/api";

const Analytics = () => {
  const [stats, setStats] = useState({ income: 0, expenses: 0 });
  const [transactions, setTransactions] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [categoryData, setCategoryData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAnalytics();
  }, []);

  const loadAnalytics = async () => {
    try {
      setLoading(true);
      const [statsRes, transactionsRes, budgetsRes] = await Promise.all([
        transactionsAPI.getStats(),
        transactionsAPI.getAll(),
        budgetsAPI.getAll(),
      ]);

      let income = 0,
        expenses = 0;
      if (statsRes.success && statsRes.data.summary) {
        statsRes.data.summary.forEach((s) => {
          if (s._id === "income") income = s.total;
          if (s._id === "expense") expenses = s.total;
        });
      }

      setStats({ income, expenses });
      setTransactions(transactionsRes.data || []);

      // Calculate budgets with spent amounts
      const budgetsWithSpent = (budgetsRes.data || []).map((budget) => {
        const relevantTransactions = (transactionsRes.data || []).filter(
          (t) =>
            t.type === "expense" &&
            t.category === budget.category &&
            new Date(t.date) >= new Date(budget.startDate) &&
            new Date(t.date) <= new Date(budget.endDate)
        );

        const spent = relevantTransactions.reduce(
          (sum, t) => sum + t.amount,
          0
        );
        const percentageUsed =
          budget.amount > 0 ? Math.round((spent / budget.amount) * 100) : 0;

        return { ...budget, spent, percentageUsed };
      });

      setBudgets(budgetsWithSpent);

      if (statsRes.data.byCategory) {
        setCategoryData(
          statsRes.data.byCategory.filter((c) => c._id.type === "expense")
        );
      }
    } catch (error) {
      console.error("Error loading analytics:", error);
    } finally {
      setLoading(false);
    }
  };

  const savingsRate =
    stats.income > 0
      ? ((stats.income - stats.expenses) / stats.income) * 100
      : 0;
  const monthlySpending = transactions
    .filter((t) => {
      const now = new Date();
      const tDate = new Date(t.date);
      return (
        tDate.getMonth() === now.getMonth() &&
        tDate.getFullYear() === now.getFullYear() &&
        t.type === "expense"
      );
    })
    .reduce((sum, t) => sum + t.amount, 0);

  const getColorForCategory = (category) => {
    const colors = {
      Food: "#10b981",
      Transport: "#3b82f6",
      Entertainment: "#f59e0b",
      Education: "#8b5cf6",
      Shopping: "#ec4899",
      Bills: "#ef4444",
      Healthcare: "#06b6d4",
      Other: "#6b7280",
    };
    return colors[category] || "#2563eb";
  };

  if (loading) {
    return (
      <>
        <Navigation />
        <Container className="mt-4">
          <LoadingSpinner message="Loading analytics..." />
        </Container>
      </>
    );
  }

  return (
    <>
      <Navigation />
      <Container fluid className="mt-4 px-4">
        {/* Header */}
        <Row className="mb-4">
          <Col>
            <h2>
              <i className="fas fa-chart-line me-2"></i>
              My Financial Analytics
            </h2>
            <p className="admin-subtitle" style={{ color: "#6b7280" }}>
              Visualize your spending patterns and insights
            </p>
          </Col>
          <Col className="text-end">
            <button className="btn btn-outline-primary" onClick={loadAnalytics}>
              <i className="fas fa-sync me-2"></i>Refresh
            </button>
          </Col>
        </Row>

        {/* ADMIN-STYLE STAT CARDS */}
        <Row className="g-4 mb-4 analytics-stats">
          <Col lg={3} md={6}>
            <Card
              className="border-0 shadow-sm h-100 stat-card"
              style={{ borderLeft: "4px solid #10b981" }}
            >
              <Card.Body>
                <div className="d-flex justify-content-between align-items-center">
                  <div>
                    <p className="text-muted mb-1">Total Income</p>
                    <h2 className="mb-0">${stats.income.toFixed(2)}</h2>
                    <small className="text-success">
                      <i className="fas fa-arrow-up me-1"></i>
                      Earned
                    </small>
                  </div>
                  <div className="bg-success bg-opacity-10 rounded-circle p-3">
                    <i className="fas fa-arrow-up fa-2x text-success"></i>
                  </div>
                </div>
              </Card.Body>
            </Card>
          </Col>

          <Col lg={3} md={6}>
            <Card
              className="border-0 shadow-sm h-100 stat-card"
              style={{ borderLeft: "4px solid #ef4444" }}
            >
              <Card.Body>
                <div className="d-flex justify-content-between align-items-center">
                  <div>
                    <p className="text-muted mb-1">Total Expenses</p>
                    <h2 className="mb-0">${stats.expenses.toFixed(2)}</h2>
                    <small className="text-danger">
                      <i className="fas fa-arrow-down me-1"></i>
                      Spent
                    </small>
                  </div>
                  <div className="bg-danger bg-opacity-10 rounded-circle p-3">
                    <i className="fas fa-arrow-down fa-2x text-danger"></i>
                  </div>
                </div>
              </Card.Body>
            </Card>
          </Col>

          <Col lg={3} md={6}>
            <Card
              className="border-0 shadow-sm h-100 stat-card"
              style={{ borderLeft: "4px solid #2563eb" }}
            >
              <Card.Body>
                <div className="d-flex justify-content-between align-items-center">
                  <div>
                    <p className="text-muted mb-1">Savings Rate</p>
                    <h2 className="mb-0">{savingsRate.toFixed(0)}%</h2>
                    <small
                      className={
                        savingsRate > 0 ? "text-success" : "text-danger"
                      }
                    >
                      <i
                        className={`fas fa-${
                          savingsRate > 0 ? "check" : "exclamation"
                        }-circle me-1`}
                      ></i>
                      {savingsRate > 0 ? "Saving" : "Deficit"}
                    </small>
                  </div>
                  <div className="bg-primary bg-opacity-10 rounded-circle p-3">
                    <i className="fas fa-chart-line fa-2x text-primary"></i>
                  </div>
                </div>
              </Card.Body>
            </Card>
          </Col>

          <Col lg={3} md={6}>
            <Card
              className="border-0 shadow-sm h-100 stat-card"
              style={{ borderLeft: "4px solid #06b6d4" }}
            >
              <Card.Body>
                <div className="d-flex justify-content-between align-items-center">
                  <div>
                    <p className="text-muted mb-1">This Month</p>
                    <h2 className="mb-0">${monthlySpending.toFixed(2)}</h2>
                    <small className="text-info">
                      <i className="fas fa-calendar me-1"></i>
                      Spent
                    </small>
                  </div>
                  <div className="bg-info bg-opacity-10 rounded-circle p-3">
                    <i className="fas fa-calendar fa-2x text-info"></i>
                  </div>
                </div>
              </Card.Body>
            </Card>
          </Col>
        </Row>

        {/* Main Analytics Sections */}
        <Row className="g-4 mb-4">
          {/* Spending by Category */}
          <Col lg={6}>
            <Card className="border-0 shadow-sm analytics-section">
              <Card.Header className="border-bottom">
                <h5 className="mb-0">
                  <i className="fas fa-chart-pie me-2"></i>
                  Spending by Category
                </h5>
              </Card.Header>
              <Card.Body>
                {categoryData.length === 0 ? (
                  <div className="text-center py-5">
                    <i className="fas fa-chart-pie fa-3x text-muted mb-3"></i>
                    <p className="text-muted">No expense data yet</p>
                  </div>
                ) : (
                  categoryData.map((cat) => {
                    const total = categoryData.reduce(
                      (sum, c) => sum + c.total,
                      0
                    );
                    const percentage = ((cat.total / total) * 100).toFixed(1);
                    const color = getColorForCategory(cat._id.category);

                    return (
                      <div key={cat._id.category} className="mb-4">
                        <div className="d-flex justify-content-between mb-2">
                          <span>
                            <i
                              className="fas fa-circle me-2"
                              style={{ color }}
                            ></i>
                            <strong>{cat._id.category}</strong>
                          </span>
                          <div className="text-end">
                            <strong>${cat.total.toFixed(2)}</strong>
                            <br />
                            <small
                              className="text-muted"
                              style={{ fontWeight: "600" }}
                            >
                              {cat.count} transaction
                              {cat.count !== 1 ? "s" : ""} ({percentage}%)
                            </small>
                          </div>
                        </div>
                        <div
                          className="progress"
                          style={{ height: "25px", backgroundColor: "#e5e7eb" }}
                        >
                          <div
                            className="progress-bar"
                            role="progressbar"
                            style={{
                              width: `${percentage}%`,
                              backgroundColor: color,
                            }}
                            aria-valuenow={parseFloat(percentage)}
                            aria-valuemin="0"
                            aria-valuemax="100"
                          >
                            {cat.count} transaction{cat.count > 1 ? "s" : ""}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </Card.Body>
            </Card>
          </Col>

          {/* Budget Progress */}
          <Col lg={6}>
            <Card className="border-0 shadow-sm analytics-section">
              <Card.Header className="border-bottom">
                <h5 className="mb-0">
                  <i className="fas fa-wallet me-2"></i>
                  Budget Progress
                </h5>
              </Card.Header>
              <Card.Body>
                {budgets.length === 0 ? (
                  <div className="text-center py-5">
                    <i className="fas fa-wallet fa-3x text-muted mb-3"></i>
                    <p className="text-muted">No budgets created yet</p>
                  </div>
                ) : (
                  budgets.map((budget) => (
                    <div key={budget._id} className="mb-4">
                      <div className="d-flex justify-content-between mb-2">
                        <strong>{budget.category}</strong>
                        <div className="text-end">
                          <Badge
                            bg={
                              budget.percentageUsed > 100
                                ? "danger"
                                : budget.percentageUsed > 75
                                ? "warning"
                                : "success"
                            }
                          >
                            {budget.percentageUsed}%
                          </Badge>
                        </div>
                      </div>
                      <div className="d-flex justify-content-between mb-1">
                        <small
                          className="text-muted"
                          style={{ fontWeight: "600" }}
                        >
                          ${budget.spent?.toFixed(2) || "0.00"} / $
                          {budget.amount.toFixed(2)}
                        </small>
                        <small
                          className="text-muted"
                          style={{ fontWeight: "600" }}
                        >
                          {budget.percentageUsed > 100
                            ? `$${(budget.spent - budget.amount).toFixed(
                                2
                              )} over`
                            : `$${(budget.amount - (budget.spent || 0)).toFixed(
                                2
                              )} left`}
                        </small>
                      </div>
                      <ProgressBar
                        now={Math.min(budget.percentageUsed, 100)}
                        variant={
                          budget.percentageUsed > 100
                            ? "danger"
                            : budget.percentageUsed > 75
                            ? "warning"
                            : "success"
                        }
                        style={{ height: "12px", borderRadius: "6px" }}
                      />
                    </div>
                  ))
                )}
              </Card.Body>
            </Card>
          </Col>
        </Row>

        {/* Recent Transactions Summary */}
        <Row>
          <Col>
            <Card className="border-0 shadow-sm analytics-section">
              <Card.Header className="border-bottom">
                <h5 className="mb-0">
                  <i className="fas fa-history me-2"></i>
                  Recent Activity
                </h5>
              </Card.Header>
              <Card.Body>
                {transactions.length === 0 ? (
                  <div className="text-center py-5">
                    <i className="fas fa-inbox fa-3x text-muted mb-3"></i>
                    <p className="text-muted">No transactions yet</p>
                  </div>
                ) : (
                  <div>
                    <Row className="mb-3">
                      <Col md={4}>
                        <div className="text-center p-3 bg-light rounded">
                          <h4 className="text-success mb-0">
                            {
                              transactions.filter((t) => t.type === "income")
                                .length
                            }
                          </h4>
                          <small className="text-muted">
                            Income Transactions
                          </small>
                        </div>
                      </Col>
                      <Col md={4}>
                        <div className="text-center p-3 bg-light rounded">
                          <h4 className="text-danger mb-0">
                            {
                              transactions.filter((t) => t.type === "expense")
                                .length
                            }
                          </h4>
                          <small className="text-muted">
                            Expense Transactions
                          </small>
                        </div>
                      </Col>
                      <Col md={4}>
                        <div className="text-center p-3 bg-light rounded">
                          <h4 className="text-primary mb-0">
                            {transactions.length}
                          </h4>
                          <small className="text-muted">
                            Total Transactions
                          </small>
                        </div>
                      </Col>
                    </Row>

                    <div className="list-group list-group-flush">
                      {transactions.slice(0, 5).map((t) => (
                        <div
                          key={t._id}
                          className="list-group-item border-0 px-0"
                        >
                          <div className="d-flex justify-content-between align-items-center">
                            <div>
                              <strong>{t.description}</strong>
                              <br />
                              <small className="text-muted">
                                {new Date(t.date).toLocaleDateString()} •{" "}
                                {t.category}
                              </small>
                            </div>
                            <div className="text-end">
                              <h5
                                className={`mb-0 ${
                                  t.type === "income"
                                    ? "text-success"
                                    : "text-danger"
                                }`}
                              >
                                {t.type === "income" ? "+" : "-"}$
                                {t.amount.toFixed(2)}
                              </h5>
                              <Badge
                                bg={t.type === "income" ? "success" : "danger"}
                              >
                                {t.type}
                              </Badge>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </Container>
    </>
  );
};

export default Analytics;
