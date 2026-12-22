import React, { useState, useEffect } from "react";
import {
  Container,
  Row,
  Col,
  Card,
  Button,
  Badge,
  Table,
  Modal,
  Alert,
} from "react-bootstrap";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { transactionsAPI, budgetsAPI } from "../services/api";
import Navigation from "../components/Navbar";
import LoadingSpinner from "../components/LoadingSpinner";

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    totalIncome: 0,
    totalExpenses: 0,
    balance: 0,
    budgetCount: 0,
  });
  const [recentTransactions, setRecentTransactions] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState(null);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);

      const [statsResponse, transactionsResponse, budgetsResponse] =
        await Promise.all([
          transactionsAPI.getStats(),
          transactionsAPI.getAll(),
          budgetsAPI.getAll(),
        ]);

      let totalIncome = 0;
      let totalExpenses = 0;

      if (statsResponse.success && statsResponse.data?.summary) {
        statsResponse.data.summary.forEach((stat) => {
          if (stat._id === "income") totalIncome = stat.total;
          if (stat._id === "expense") totalExpenses = stat.total;
        });
      }

      if (transactionsResponse.success) {
        setRecentTransactions(transactionsResponse.data.slice(0, 5));
      }

      if (budgetsResponse.success) {
        const budgetsWithSpent = budgetsResponse.data.map((budget) => {
          const relevantTransactions = transactionsResponse.data.filter(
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

          return {
            ...budget,
            spent,
            percentageUsed,
          };
        });

        setBudgets(budgetsWithSpent);
      }

      setStats({
        totalIncome,
        totalExpenses,
        balance: totalIncome - totalExpenses,
        budgetCount: budgetsResponse.data?.length || 0,
      });
    } catch (error) {
      console.error("Error loading dashboard:", error);
    } finally {
      setLoading(false);
    }
  };

  const viewReceipt = (transaction) => {
    if (!transaction.receipt) {
      alert("No receipt attached");
      return;
    }

    let receiptUrl;
    if (transaction.receipt.startsWith("http")) {
      receiptUrl = transaction.receipt;
    } else if (transaction.receipt.startsWith("/")) {
      receiptUrl = `http://localhost:8000${transaction.receipt}`;
    } else {
      receiptUrl = `http://localhost:8000/${transaction.receipt}`;
    }

    setSelectedReceipt({
      url: receiptUrl,
      description: transaction.description,
      amount: transaction.amount,
      date: transaction.date,
      category: transaction.category,
      type: transaction.type,
    });

    setShowReceiptModal(true);
  };

  if (loading) {
    return (
      <>
        <Navigation />
        <Container className="mt-4">
          <LoadingSpinner message="Loading your dashboard..." />
        </Container>
      </>
    );
  }

  return (
    <>
      <Navigation />

      {user?.isRestricted && (
        <Container fluid className="px-4 mt-3">
          <Alert variant="danger" className="border-danger">
            <div className="d-flex align-items-center gap-3">
              <i className="fas fa-exclamation-triangle fa-2x"></i>
              <div>
                <h5 className="mb-1">
                  <i className="fas fa-ban me-2"></i>
                  Account Restricted
                </h5>
                <p className="mb-0">
                  Your account has been temporarily restricted. You can view
                  data but cannot add or modify anything.
                </p>
              </div>
            </div>
          </Alert>
        </Container>
      )}

      <Container fluid className="mt-4 px-4">
        <Row className="mb-4">
          <Col>
            <h2>
              <i className="fas fa-home me-2"></i>
              Welcome back, {user?.name}! 👋
            </h2>
            <p style={{ color: "#6b7280" }}>Here's your financial overview</p>
          </Col>
          <Col className="text-end">
            <Button variant="outline-primary" onClick={loadDashboardData}>
              <i className="fas fa-sync me-2"></i>Refresh
            </Button>
          </Col>
        </Row>

        {/* Stat Cards */}
        <Row className="g-4 mb-4 dashboard-stats">
          <Col lg={3} md={6}>
            <Card
              className="border-0 shadow-sm h-100 stat-card"
              style={{ borderLeft: "4px solid #10b981" }}
            >
              <Card.Body>
                <div className="d-flex justify-content-between align-items-center">
                  <div>
                    <p className="text-muted mb-1">Total Income</p>
                    <h2 className="mb-0">${stats.totalIncome.toFixed(2)}</h2>
                    <small className="text-success">
                      <i className="fas fa-arrow-up me-1"></i>Earned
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
                    <h2 className="mb-0">${stats.totalExpenses.toFixed(2)}</h2>
                    <small className="text-danger">
                      <i className="fas fa-arrow-down me-1"></i>Spent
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
                    <p className="text-muted mb-1">Net Balance</p>
                    <h2 className="mb-0">${stats.balance.toFixed(2)}</h2>
                    <small
                      className={
                        stats.balance >= 0 ? "text-success" : "text-danger"
                      }
                    >
                      <i
                        className={`fas fa-${
                          stats.balance >= 0 ? "check" : "exclamation"
                        }-circle me-1`}
                      ></i>
                      {stats.balance >= 0 ? "Positive" : "Negative"}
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
              style={{ borderLeft: "4px solid #f59e0b" }}
            >
              <Card.Body>
                <div className="d-flex justify-content-between align-items-center">
                  <div>
                    <p className="text-muted mb-1">Active Budgets</p>
                    <h2 className="mb-0">{stats.budgetCount}</h2>
                    <small className="text-warning">
                      <i className="fas fa-wallet me-1"></i>Tracking
                    </small>
                  </div>
                  <div className="bg-warning bg-opacity-10 rounded-circle p-3">
                    <i className="fas fa-wallet fa-2x text-warning"></i>
                  </div>
                </div>
              </Card.Body>
            </Card>
          </Col>
        </Row>

        {/* Recent Transactions */}
        <Row className="mb-4">
          <Col lg={8}>
            <Card className="border-0 shadow-sm dashboard-main-section">
              <Card.Header className="bg-white border-bottom">
                <div className="d-flex justify-content-between align-items-center">
                  <h5 className="mb-0">
                    <i className="fas fa-history me-2"></i>
                    Recent Transactions
                  </h5>
                  <Link
                    to="/transactions"
                    className="btn btn-sm btn-outline-primary"
                  >
                    View All
                  </Link>
                </div>
              </Card.Header>
              <Card.Body className="p-0">
                {recentTransactions.length === 0 ? (
                  <div className="text-center py-5">
                    <i className="fas fa-inbox fa-3x text-muted mb-3"></i>
                    <p className="text-muted">No transactions yet</p>
                    <Link to="/transactions" className="btn btn-primary">
                      <i className="fas fa-plus me-2"></i>Add Your First
                      Transaction
                    </Link>
                  </div>
                ) : (
                  <Table hover responsive className="mb-0">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Description</th>
                        <th>Category</th>
                        <th>Amount</th>
                        <th className="text-center">Receipt</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentTransactions.map((transaction) => (
                        <tr key={transaction._id}>
                          <td>
                            <small>
                              {new Date(transaction.date).toLocaleDateString()}
                            </small>
                          </td>
                          <td>{transaction.description}</td>
                          <td>
                            <Badge bg="secondary">{transaction.category}</Badge>
                          </td>
                          <td>
                            <span
                              className={
                                transaction.type === "income"
                                  ? "text-success"
                                  : "text-danger"
                              }
                            >
                              {transaction.type === "income" ? "+" : "-"}$
                              {transaction.amount.toFixed(2)}
                            </span>
                          </td>
                          <td className="text-center">
                            {transaction.receipt ? (
                              <Button
                                variant="link"
                                size="sm"
                                onClick={() => viewReceipt(transaction)}
                                className="p-0"
                              >
                                <i className="fas fa-receipt text-primary fa-2x"></i>
                              </Button>
                            ) : (
                              <span className="text-muted">-</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                )}
              </Card.Body>
            </Card>
          </Col>

          {/* Quick Actions + Budget Status */}
          <Col lg={4}>
            <Card className="border-0 shadow-sm mb-4 dashboard-main-section">
              <Card.Header className="bg-white border-bottom">
                <h5 className="mb-0">
                  <i className="fas fa-bolt me-2"></i>Quick Actions
                </h5>
              </Card.Header>
              <Card.Body className="d-grid gap-2">
                <Button
                  variant="primary"
                  onClick={() => navigate("/transactions")}
                  className="text-start"
                >
                  <i className="fas fa-plus-circle me-2"></i>Add Transaction
                </Button>
                <Button
                  variant="success"
                  onClick={() => navigate("/budgets")}
                  className="text-start"
                >
                  <i className="fas fa-wallet me-2"></i>Create Budget
                </Button>
                <Button
                  variant="info"
                  onClick={() => navigate("/chatbot")}
                  className="text-start"
                >
                  <i className="fas fa-robot me-2"></i>Ask AI Advisor
                </Button>
              </Card.Body>
            </Card>

            <Card className="border-0 shadow-sm dashboard-main-section">
              <Card.Header className="bg-white border-bottom">
                <h5 className="mb-0">
                  <i className="fas fa-chart-pie me-2"></i>Budget Status
                </h5>
              </Card.Header>
              <Card.Body>
                {budgets.length === 0 ? (
                  <div className="text-center py-3">
                    <p className="text-muted mb-2">No budgets set</p>
                    <Link
                      to="/budgets"
                      className="btn btn-sm btn-outline-success"
                    >
                      Create Budget
                    </Link>
                  </div>
                ) : (
                  budgets.slice(0, 3).map((budget) => (
                    <div key={budget._id} className="mb-3">
                      <div className="d-flex justify-content-between mb-1">
                        <strong>{budget.category}</strong>
                        <span className="text-muted">
                          {budget.percentageUsed}%
                        </span>
                      </div>
                      <div className="d-flex justify-content-between mb-1">
                        <small className="text-muted">
                          ${budget.spent?.toFixed(2) || "0.00"} / $
                          {budget.amount.toFixed(2)}
                        </small>
                      </div>
                      <div className="progress" style={{ height: "8px" }}>
                        <div
                          className={`progress-bar ${
                            budget.percentageUsed > 100
                              ? "bg-danger"
                              : budget.percentageUsed > 75
                              ? "bg-warning"
                              : "bg-success"
                          }`}
                          style={{
                            width: `${Math.min(budget.percentageUsed, 100)}%`,
                          }}
                        ></div>
                      </div>
                    </div>
                  ))
                )}
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </Container>

      {/* Receipt Modal */}
      <Modal
        show={showReceiptModal}
        onHide={() => setShowReceiptModal(false)}
        size="lg"
        centered
      >
        <Modal.Header closeButton>
          <Modal.Title>
            <i className="fas fa-receipt me-2 text-primary"></i>Receipt Preview
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {selectedReceipt && (
            <>
              <Card className="mb-3 bg-light border-0">
                <Card.Body>
                  <Row>
                    <Col md={6}>
                      <small className="text-muted">Description</small>
                      <h6>{selectedReceipt.description}</h6>
                    </Col>
                    <Col md={3}>
                      <small className="text-muted">Amount</small>
                      <h6
                        className={
                          selectedReceipt.type === "income"
                            ? "text-success"
                            : "text-danger"
                        }
                      >
                        {selectedReceipt.type === "income" ? "+" : "-"}$
                        {selectedReceipt.amount}
                      </h6>
                    </Col>
                    <Col md={3}>
                      <small className="text-muted">Category</small>
                      <h6>
                        <Badge bg="secondary">{selectedReceipt.category}</Badge>
                      </h6>
                    </Col>
                  </Row>
                </Card.Body>
              </Card>

              <div className="text-center">
                {selectedReceipt.url.toLowerCase().endsWith(".pdf") ? (
                  <iframe
                    src={selectedReceipt.url}
                    width="100%"
                    height="500px"
                    style={{ border: "none" }}
                    title="Receipt"
                  />
                ) : (
                  <img
                    src={selectedReceipt.url}
                    alt="Receipt"
                    className="img-fluid rounded shadow"
                    style={{ maxHeight: "500px" }}
                    onError={(e) => {
                      e.target.src =
                        "https://via.placeholder.com/400x300?text=Receipt+Not+Found";
                    }}
                  />
                )}
                <div className="mt-3">
                  <a
                    href={selectedReceipt.url}
                    download
                    className="btn btn-success"
                  >
                    <i className="fas fa-download me-2"></i>Download
                  </a>
                </div>
              </div>
            </>
          )}
        </Modal.Body>
      </Modal>
    </>
  );
};

export default Dashboard;
