import React, { useState, useEffect } from "react";
import {
  Container,
  Row,
  Col,
  Card,
  Button,
  Badge,
  Table,
  ProgressBar,
  Tabs,
  Tab,
  Modal,
  Alert,
} from "react-bootstrap";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { adminAPI } from "../services/api";
import Navigation from "../components/Navbar";
import LoadingSpinner from "../components/LoadingSpinner";

const Admin = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [pendingRequests, setPendingRequests] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");
  const [darkMode, setDarkMode] = useState(false);
  const [showBudgetModal, setShowBudgetModal] = useState(false);

  useEffect(() => {
    loadAdminData();

    // Load dark mode preference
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

  useEffect(() => {
    loadAdminData();
  }, []);

  const loadAdminData = async () => {
    try {
      setLoading(true);
      const [statsRes, usersRes, requestsRes, transRes, budgetRes] =
        await Promise.all([
          adminAPI.getStats(),
          adminAPI.getUsers(),
          adminAPI.getPendingRequests(),
          adminAPI.getAllTransactions(),
          adminAPI.getAllBudgets(),
        ]);

      if (statsRes.success) setStats(statsRes.data);
      if (usersRes.success) setUsers(usersRes.data);
      if (requestsRes.success) setPendingRequests(requestsRes.data);
      if (transRes.success) setTransactions(transRes.data);
      if (budgetRes.success) setBudgets(budgetRes.data);
    } catch (error) {
      console.error("Error loading admin data:", error);
    } finally {
      setLoading(false);
    }
  };
  const handleChangeRole = async (userItem) => {
    const newRole = userItem.role === "admin" ? "user" : "admin";

    if (
      !window.confirm(
        `Change ${userItem.name}'s role to ${newRole.toUpperCase()}?`
      )
    )
      return;

    try {
      const response = await adminAPI.updateUserRole(userItem._id, newRole);
      if (response.success) {
        alert(
          `✅ ${userItem.name} is now ${
            newRole === "admin" ? "an administrator" : "a regular user"
          }!`
        );
        await loadAdminData();
      }
    } catch (error) {
      alert("❌ Error: " + (error.response?.data?.message || error.message));
    }
  };

  const handleToggleRestriction = async (userItem) => {
    const action = userItem.isRestricted ? "unrestrict" : "restrict";
    const message = userItem.isRestricted
      ? `Unrestrict ${userItem.name}? They will regain full access.`
      : `Restrict ${userItem.name}? They will be blocked from adding/editing data.`;

    if (!window.confirm(message)) return;

    try {
      const response = await adminAPI.toggleRestriction(userItem._id);
      if (response.success) {
        alert(`✅ ${userItem.name} has been ${action}ed!`);
        await loadAdminData();
      }
    } catch (error) {
      alert("❌ Error: " + (error.response?.data?.message || error.message));
    }
  };

  const handleDeleteUser = async (userItem) => {
    if (userItem._id === user._id) {
      alert("❌ You cannot delete your own account!");
      return;
    }

    const confirmMsg = `⚠️ DELETE ${userItem.name}?\n\nThis will permanently delete:\n✗ User account\n✗ All transactions\n✗ All budgets\n\nThis CANNOT be undone!`;

    if (!window.confirm(confirmMsg)) return;

    const emailCheck = window.prompt(`Type "${userItem.email}" to confirm:`);

    if (emailCheck !== userItem.email) {
      alert("❌ Cancelled - email did not match");
      return;
    }

    try {
      const response = await adminAPI.deleteUserCompletely(userItem._id);
      if (response.success) {
        alert(
          `✅ ${userItem.name} deleted!\n\nRemoved:\n- ${response.data.deletedTransactions} transactions\n- ${response.data.deletedBudgets} budgets`
        );
        await loadAdminData();
      }
    } catch (error) {
      alert("❌ Error: " + (error.response?.data?.message || error.message));
    }
  };

  // Calculate money flow metrics
  const calculateMoneyFlow = () => {
    if (!stats?.transactions?.breakdown)
      return { income: 0, expenses: 0, net: 0 };

    let income = 0,
      expenses = 0;
    stats.transactions.breakdown.forEach((item) => {
      if (item._id === "income") income = item.total;
      if (item._id === "expense") expenses = item.total;
    });

    return { income, expenses, net: income - expenses };
  };

  // Get top spending categories
  const getTopCategories = () => {
    const categoryMap = {};
    transactions
      .filter((t) => t.type === "expense")
      .forEach((t) => {
        if (!categoryMap[t.category]) categoryMap[t.category] = 0;
        categoryMap[t.category] += t.amount;
      });

    return Object.entries(categoryMap)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([category, total]) => ({ category, total }));
  };

  // Get most active users
  const getMostActiveUsers = () => {
    return users
      .filter((u) => u.role === "user")
      .sort(
        (a, b) =>
          (b.statistics?.transactions || 0) - (a.statistics?.transactions || 0)
      )
      .slice(0, 5);
  };

  // Get users needing attention
  const getUsersNeedingAttention = () => {
    return budgets
      .filter((b) => b.percentageUsed > 100)
      .map((b) => ({
        ...b.user,
        category: b.category,
        overBudget: b.spent - b.amount,
      }))
      .slice(0, 5);
  };

  const handleApprove = async (userId, userName) => {
    if (!window.confirm(`Approve AI access for ${userName}?`)) return;
    try {
      await adminAPI.approveAccess(userId);
      alert("✅ Access approved!");
      loadAdminData();
    } catch (error) {
      alert("❌ " + error.message);
    }
  };

  const handleDeny = async (userId, userName) => {
    const reason = window.prompt(
      `Deny AI access for ${userName}?\n\nEnter reason (optional):`
    );
    if (reason === null) return;

    try {
      await adminAPI.denyAccess(userId, reason || "No reason provided");
      alert("❌ Access denied");
      loadAdminData();
    } catch (error) {
      alert("❌ " + error.message);
    }
  };

  const handleToggleAccess = async (userId, userName, currentStatus) => {
    if (currentStatus === "approved") {
      if (!window.confirm(`Revoke AI access for ${userName}?`)) return;
      try {
        await adminAPI.revokeAccess(userId);
        alert("✅ Access revoked");
        loadAdminData();
      } catch (error) {
        alert("❌ " + error.message);
      }
    } else if (currentStatus === "none" || currentStatus === "denied") {
      handleApprove(userId, userName);
    }
  };

  const exportFinancialReport = () => {
    const moneyFlow = calculateMoneyFlow();
    const topCats = getTopCategories();

    const reportData = {
      generatedAt: new Date().toISOString(),
      generatedBy: user?.name || "Admin",
      summary: {
        totalUsers: stats?.users?.total || 0,
        totalIncome: moneyFlow.income,
        totalExpenses: moneyFlow.expenses,
        netBalance: moneyFlow.net,
        totalTransactions: stats?.transactions?.total || 0,
        totalBudgets: stats?.budgets?.total || 0,
      },
      topSpendingCategories: topCats,
      transactions: transactions.slice(0, 100).map((t) => ({
        date: new Date(t.date).toLocaleDateString(),
        user: t.user?.name || "Unknown",
        type: t.type,
        category: t.category,
        amount: t.amount,
        description: t.description,
      })),
    };

    // Create downloadable JSON
    const blob = new Blob([JSON.stringify(reportData, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `FinFlow-Report-${
      new Date().toISOString().split("T")[0]
    }.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    alert("✅ Financial report exported successfully!");
  };

  const moneyFlow = calculateMoneyFlow();
  const topCategories = getTopCategories();
  const activeUsers = getMostActiveUsers();
  const overBudgetUsers = getUsersNeedingAttention();

  if (loading) {
    return (
      <>
        <Navigation />
        <Container className="mt-4">
          <LoadingSpinner message="Loading admin dashboard..." />
        </Container>
      </>
    );
  }

  return (
    <>
      <Navigation />

      <Container
        fluid
        className="mt-4 px-4"
        style={{ background: "transparent" }}
      >
        {/* ========== HEADER ========== */}
        <Row className="mb-4">
          <Col>
            <h2>
              <i className="fas fa-user-shield me-2"></i>Admin Dashboard
            </h2>
            <p className="admin-subtitle" style={{ color: "#6b7280" }}>
              System management and financial oversight
            </p>
          </Col>
          <Col className="text-end">
            <Button variant="outline-primary" onClick={loadAdminData}>
              <i className="fas fa-sync me-2"></i>Refresh Data
            </Button>
          </Col>
        </Row>

        {/* ========== SYSTEM OVERVIEW CARDS ========== */}
        <Row className="g-4 mb-4 admin-stats">
          <Col lg={3} md={6}>
            <Card
              className="border-0 shadow-sm h-100 stat-card"
              style={{ borderLeft: "4px solid #2563eb" }}
            >
              <Card.Body>
                <div className="d-flex justify-content-between align-items-center">
                  <div>
                    <p className="text-muted mb-1">Total Users</p>
                    <h2 className="mb-0">{stats?.users?.total || 0}</h2>
                    <small className="text-success">
                      <i className="fas fa-arrow-up me-1"></i>
                      {stats?.users?.regular || 0} Students
                    </small>
                  </div>
                  <div className="bg-primary bg-opacity-10 rounded-circle p-3">
                    <i className="fas fa-users fa-2x text-primary"></i>
                  </div>
                </div>
              </Card.Body>
            </Card>
          </Col>

          <Col lg={3} md={6}>
            <Card
              className="border-0 shadow-sm h-100 stat-card"
              style={{ borderLeft: "4px solid #10b981" }}
            >
              <Card.Body>
                <div className="d-flex justify-content-between align-items-center">
                  <div>
                    <p className="text-muted mb-1">Total Money Flow</p>
                    <h2 className="mb-0">${moneyFlow.income.toFixed(0)}</h2>
                    <small
                      className={
                        moneyFlow.net >= 0 ? "text-success" : "text-danger"
                      }
                    >
                      <i
                        className={`fas fa-${
                          moneyFlow.net >= 0 ? "arrow-up" : "arrow-down"
                        } me-1`}
                      ></i>
                      Net: ${moneyFlow.net.toFixed(0)}
                    </small>
                  </div>
                  <div className="bg-success bg-opacity-10 rounded-circle p-3">
                    <i className="fas fa-dollar-sign fa-2x text-success"></i>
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
                    <p className="text-muted mb-1">AI Access Requests</p>
                    <h2 className="mb-0">{pendingRequests.length}</h2>
                    <small className="text-warning">
                      <i className="fas fa-clock me-1"></i>
                      Pending approval
                    </small>
                  </div>
                  <div className="bg-warning bg-opacity-10 rounded-circle p-3">
                    <i className="fas fa-robot fa-2x text-warning"></i>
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
                    <p className="text-muted mb-1">Over Budget</p>
                    <h2 className="mb-0">{overBudgetUsers.length}</h2>
                    <small className="text-danger">
                      <i className="fas fa-exclamation-triangle me-1"></i>
                      Need attention
                    </small>
                  </div>
                  <div className="bg-danger bg-opacity-10 rounded-circle p-3">
                    <i className="fas fa-chart-line fa-2x text-danger"></i>
                  </div>
                </div>
              </Card.Body>
            </Card>
          </Col>
        </Row>

        {/* ========== MONEY FLOW VISUALIZATION ========== */}
        <Row className="mb-4">
          <Col>
            <Card className="border-0 shadow-sm card-main-content">
              <Card.Header className="border-bottom">
                <h5 className="mb-0">
                  <i className="fas fa-chart-area me-2"></i>
                  System-Wide Financial Flow
                </h5>
              </Card.Header>
              <Card.Body>
                <Row className="mb-4">
                  <Col md={6}>
                    <h6 className="text-muted mb-3">Income vs Expenses</h6>
                    <div className="mb-3">
                      <div className="d-flex justify-content-between mb-2">
                        <span className="fw-bold text-success">
                          <i className="fas fa-arrow-up me-1"></i>Total Income
                        </span>
                        <span className="fw-bold text-success">
                          ${moneyFlow.income.toFixed(2)}
                        </span>
                      </div>
                      <ProgressBar
                        now={100}
                        variant="success"
                        style={{ height: "30px" }}
                        label="100%"
                      />
                    </div>

                    <div className="mb-3">
                      <div className="d-flex justify-content-between mb-2">
                        <span className="fw-bold text-danger">
                          <i className="fas fa-arrow-down me-1"></i>Total
                          Expenses
                        </span>
                        <span className="fw-bold text-danger">
                          ${moneyFlow.expenses.toFixed(2)}
                        </span>
                      </div>
                      <ProgressBar
                        now={
                          moneyFlow.income > 0
                            ? (moneyFlow.expenses / moneyFlow.income) * 100
                            : 0
                        }
                        variant="danger"
                        style={{ height: "30px" }}
                        label={`${
                          moneyFlow.income > 0
                            ? (
                                (moneyFlow.expenses / moneyFlow.income) *
                                100
                              ).toFixed(0)
                            : 0
                        }%`}
                      />
                    </div>

                    <Card
                      className={`bg-${
                        moneyFlow.net >= 0 ? "success" : "danger"
                      } text-white mt-3`}
                    >
                      <Card.Body>
                        <div className="d-flex justify-content-between">
                          <div>
                            <small className="opacity-75">
                              Net System Balance
                            </small>
                            <h3 className="mb-0">
                              ${moneyFlow.net.toFixed(2)}
                            </h3>
                          </div>
                          <i
                            className={`fas fa-${
                              moneyFlow.net >= 0
                                ? "check-circle"
                                : "exclamation-triangle"
                            } fa-3x opacity-50`}
                          ></i>
                        </div>
                      </Card.Body>
                    </Card>
                  </Col>

                  <Col md={6}>
                    <h6 className="text-muted mb-3">Top Spending Categories</h6>
                    {topCategories.length === 0 ? (
                      <p className="text-center text-muted">
                        No expense data yet
                      </p>
                    ) : (
                      topCategories.map((cat, idx) => {
                        const totalExpenses = topCategories.reduce(
                          (sum, c) => sum + c.total,
                          0
                        );
                        const percentage = (
                          (cat.total / totalExpenses) *
                          100
                        ).toFixed(1);
                        const colors = [
                          "#2563eb",
                          "#10b981",
                          "#f59e0b",
                          "#ef4444",
                          "#8b5cf6",
                        ];

                        return (
                          <div key={cat.category} className="mb-3">
                            <div className="d-flex justify-content-between mb-1">
                              <span>
                                <Badge bg="secondary" className="me-2">
                                  {idx + 1}
                                </Badge>
                                <strong>{cat.category}</strong>
                              </span>
                              <span className="fw-bold">
                                ${cat.total.toFixed(2)}
                                <span className="text-muted ms-2">
                                  ({percentage}%)
                                </span>
                              </span>
                            </div>
                            <ProgressBar
                              now={parseFloat(percentage)}
                              style={{
                                height: "20px",
                                backgroundColor: "#e5e7eb",
                              }}
                            >
                              <div
                                className="progress-bar"
                                style={{
                                  width: `${percentage}%`,
                                  backgroundColor: colors[idx % colors.length],
                                }}
                              ></div>
                            </ProgressBar>
                          </div>
                        );
                      })
                    )}
                  </Col>
                </Row>

                <Row className="mt-4">
                  <Col>
                    <div className="d-flex gap-2">
                      <Button
                        variant="outline-primary"
                        size="sm"
                        onClick={exportFinancialReport}
                      >
                        <i className="fas fa-download me-2"></i>Export Financial
                        Report
                      </Button>
                      <Button
                        variant="outline-secondary"
                        size="sm"
                        onClick={() => setActiveTab("overview")}
                      >
                        <i className="fas fa-chart-bar me-2"></i>Detailed
                        Analytics
                      </Button>
                    </div>
                  </Col>
                </Row>
              </Card.Body>
            </Card>
          </Col>
        </Row>

        {/* ========== MAIN CONTENT TABS ========== */}
        <Card className="border-0 shadow-sm card-main-content">
          <Card.Body>
            <Tabs
              activeKey={activeTab}
              onSelect={(k) => setActiveTab(k)}
              className="mb-3"
            >
              {/* ========== AI ACCESS CONTROL TAB ========== */}
              <Tab
                eventKey="ai-access"
                title={
                  <>
                    <i className="fas fa-robot me-2"></i>
                    AI Access Control
                    {pendingRequests.length > 0 && (
                      <Badge bg="warning" className="ms-2">
                        {pendingRequests.length}
                      </Badge>
                    )}
                  </>
                }
              >
                <h5 className="mb-3">AI Chatbot Access Management</h5>

                {/* Pending Requests */}
                {pendingRequests.length > 0 && (
                  <Card className="bg-warning bg-opacity-10 border-warning mb-4">
                    <Card.Body>
                      <h6 className="text-warning">
                        <i className="fas fa-clock me-2"></i>
                        Pending Approval ({pendingRequests.length})
                      </h6>
                      <Table hover responsive className="mb-0">
                        <thead>
                          <tr>
                            <th>User</th>
                            <th>Email</th>
                            <th>Requested</th>
                            <th>Activity</th>
                            <th>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {pendingRequests.map((req) => (
                            <tr key={req._id}>
                              <td>
                                <strong>{req.name}</strong>
                              </td>
                              <td>{req.email}</td>
                              <td>
                                {new Date(
                                  req.aiChatbotAccess.requestedAt
                                ).toLocaleDateString()}
                              </td>
                              <td>
                                <small className="text-muted">
                                  {req.statistics?.transactions || 0}{" "}
                                  transactions
                                </small>
                              </td>
                              <td>
                                <div className="btn-group btn-group-sm">
                                  <Button
                                    variant="success"
                                    onClick={() =>
                                      handleApprove(req._id, req.name)
                                    }
                                  >
                                    <i className="fas fa-check me-1"></i>Approve
                                  </Button>
                                  <Button
                                    variant="danger"
                                    onClick={() =>
                                      handleDeny(req._id, req.name)
                                    }
                                  >
                                    <i className="fas fa-times me-1"></i>Deny
                                  </Button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </Table>
                    </Card.Body>
                  </Card>
                )}

                {/* All Users with AI Access Toggle */}
                <h6 className="mb-3">All Users - AI Access Management</h6>
                <Table hover responsive>
                  <thead>
                    <tr>
                      <th>User</th>
                      <th>Email</th>
                      <th>Activity Level</th>
                      <th>AI Access</th>
                      <th>Quick Toggle</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users
                      .filter((u) => u.role === "user")
                      .map((u) => {
                        const aiStatus = u.aiChatbotAccess?.status || "none";
                        const statusBadge = {
                          approved: (
                            <Badge bg="success">
                              <i className="fas fa-check me-1"></i>Approved
                            </Badge>
                          ),
                          pending: (
                            <Badge bg="warning">
                              <i className="fas fa-clock me-1"></i>Pending
                            </Badge>
                          ),
                          denied: (
                            <Badge bg="danger">
                              <i className="fas fa-times me-1"></i>Denied
                            </Badge>
                          ),
                          none: <Badge bg="secondary">No Request</Badge>,
                        };

                        const activityLevel =
                          (u.statistics?.transactions || 0) > 10
                            ? "High"
                            : (u.statistics?.transactions || 0) > 5
                            ? "Medium"
                            : "Low";
                        const activityColor =
                          activityLevel === "High"
                            ? "success"
                            : activityLevel === "Medium"
                            ? "warning"
                            : "secondary";

                        return (
                          <tr key={u._id}>
                            <td>
                              <strong>{u.name}</strong>
                            </td>
                            <td>{u.email}</td>
                            <td>
                              <Badge bg={activityColor}>{activityLevel}</Badge>
                              <br />
                              <small className="text-muted">
                                {u.statistics?.transactions || 0} transactions
                              </small>
                            </td>
                            <td>{statusBadge[aiStatus]}</td>
                            <td>
                              {aiStatus === "pending" ? (
                                <div className="btn-group btn-group-sm">
                                  <Button
                                    variant="success"
                                    size="sm"
                                    onClick={() => handleApprove(u._id, u.name)}
                                  >
                                    <i className="fas fa-check"></i>
                                  </Button>
                                  <Button
                                    variant="danger"
                                    size="sm"
                                    onClick={() => handleDeny(u._id, u.name)}
                                  >
                                    <i className="fas fa-times"></i>
                                  </Button>
                                </div>
                              ) : (
                                <Button
                                  variant={
                                    aiStatus === "approved"
                                      ? "outline-danger"
                                      : "outline-success"
                                  }
                                  size="sm"
                                  onClick={() =>
                                    handleToggleAccess(u._id, u.name, aiStatus)
                                  }
                                >
                                  {aiStatus === "approved" ? (
                                    <>
                                      <i className="fas fa-ban me-1"></i>Revoke
                                    </>
                                  ) : (
                                    <>
                                      <i className="fas fa-check me-1"></i>Grant
                                    </>
                                  )}
                                </Button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </Table>
              </Tab>

              {/* ========== USER MANAGEMENT TAB ========== */}
              <Tab
                eventKey="user-management"
                title={
                  <>
                    <i className="fas fa-users-cog me-2"></i>
                    User Management
                    <Badge bg="primary" className="ms-2">
                      {users.length}
                    </Badge>
                  </>
                }
              >
                <h5 className="mb-4">User Account Management</h5>

                <Row className="g-3 mb-4">
                  <Col md={3}>
                    <Card
                      className="border-0 shadow-sm text-center"
                      style={{ borderTop: "3px solid #3b82f6" }}
                    >
                      <Card.Body>
                        <h3 className="text-primary mb-0">{users.length}</h3>
                        <small className="text-muted">Total Users</small>
                      </Card.Body>
                    </Card>
                  </Col>
                  <Col md={3}>
                    <Card
                      className="border-0 shadow-sm text-center"
                      style={{ borderTop: "3px solid #10b981" }}
                    >
                      <Card.Body>
                        <h3 className="text-success mb-0">
                          {
                            users.filter(
                              (u) => u.role === "user" && !u.isRestricted
                            ).length
                          }
                        </h3>
                        <small className="text-muted">Active Users</small>
                      </Card.Body>
                    </Card>
                  </Col>
                  <Col md={3}>
                    <Card
                      className="border-0 shadow-sm text-center"
                      style={{ borderTop: "3px solid #f59e0b" }}
                    >
                      <Card.Body>
                        <h3 className="text-warning mb-0">
                          {users.filter((u) => u.role === "admin").length}
                        </h3>
                        <small className="text-muted">Admins</small>
                      </Card.Body>
                    </Card>
                  </Col>
                  <Col md={3}>
                    <Card
                      className="border-0 shadow-sm text-center"
                      style={{ borderTop: "3px solid #ef4444" }}
                    >
                      <Card.Body>
                        <h3 className="text-danger mb-0">
                          {users.filter((u) => u.isRestricted).length}
                        </h3>
                        <small className="text-muted">Restricted</small>
                      </Card.Body>
                    </Card>
                  </Col>
                </Row>

                <Card className="border-0 shadow-sm">
                  <Card.Header className="bg-white">
                    <h6 className="mb-0">
                      <i className="fas fa-users me-2"></i>
                      All Users ({users.length})
                    </h6>
                  </Card.Header>
                  <Card.Body className="p-0">
                    <Table hover responsive>
                      <thead>
                        <tr>
                          <th>User</th>
                          <th>Email</th>
                          <th>Role</th>
                          <th>Status</th>
                          <th>Joined</th>
                          <th className="text-center">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {users.map((userItem) => (
                          <tr
                            key={userItem._id}
                            className={
                              userItem.isRestricted ? "table-warning" : ""
                            }
                          >
                            <td>
                              <div className="d-flex align-items-center gap-2">
                                {userItem.profilePicture ? (
                                  <img
                                    src={userItem.profilePicture}
                                    alt={userItem.name}
                                    className="rounded-circle"
                                    style={{
                                      width: "32px",
                                      height: "32px",
                                      objectFit: "cover",
                                    }}
                                  />
                                ) : (
                                  <div
                                    className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center"
                                    style={{
                                      width: "32px",
                                      height: "32px",
                                      fontSize: "14px",
                                    }}
                                  >
                                    {userItem.name?.charAt(0).toUpperCase()}
                                  </div>
                                )}
                                <strong>{userItem.name}</strong>
                              </div>
                            </td>
                            <td>
                              <small className="text-muted">
                                {userItem.email}
                              </small>
                            </td>
                            <td>
                              <Badge
                                bg={
                                  userItem.role === "admin"
                                    ? "danger"
                                    : "primary"
                                }
                              >
                                <i
                                  className={`fas fa-${
                                    userItem.role === "admin"
                                      ? "user-shield"
                                      : "user"
                                  } me-1`}
                                ></i>
                                {userItem.role}
                              </Badge>
                            </td>
                            <td>
                              {userItem.isRestricted ? (
                                <Badge bg="danger">
                                  <i className="fas fa-ban me-1"></i>Restricted
                                </Badge>
                              ) : (
                                <Badge bg="success">
                                  <i className="fas fa-check-circle me-1"></i>
                                  Active
                                </Badge>
                              )}
                            </td>
                            <td>
                              <small>
                                {new Date(
                                  userItem.createdAt
                                ).toLocaleDateString()}
                              </small>
                            </td>
                            <td>
                              <div className="d-flex gap-1 justify-content-center">
                                <Button
                                  variant="outline-primary"
                                  size="sm"
                                  onClick={() => handleChangeRole(userItem)}
                                  title={`Make ${
                                    userItem.role === "admin" ? "User" : "Admin"
                                  }`}
                                >
                                  <i className="fas fa-user-tag"></i>
                                </Button>

                                <Button
                                  variant={
                                    userItem.isRestricted
                                      ? "outline-success"
                                      : "outline-warning"
                                  }
                                  size="sm"
                                  onClick={() =>
                                    handleToggleRestriction(userItem)
                                  }
                                  title={
                                    userItem.isRestricted
                                      ? "Unrestrict"
                                      : "Restrict"
                                  }
                                >
                                  <i
                                    className={`fas fa-${
                                      userItem.isRestricted ? "unlock" : "lock"
                                    }`}
                                  ></i>
                                </Button>

                                <Button
                                  variant="outline-danger"
                                  size="sm"
                                  onClick={() => handleDeleteUser(userItem)}
                                  title="Delete User"
                                  disabled={userItem._id === user._id}
                                >
                                  <i className="fas fa-trash"></i>
                                </Button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  </Card.Body>
                </Card>
              </Tab>

              {/* ========== USER INSIGHTS TAB ========== */}
              <Tab
                eventKey="users"
                title={
                  <>
                    <i className="fas fa-users me-2"></i>User Insights
                  </>
                }
              >
                <Row className="g-4">
                  {/* Most Active Users */}
                  <Col lg={6}>
                    <Card className="h-100">
                      <Card.Header className="bg-success text-white">
                        <h6 className="mb-0">
                          <i className="fas fa-fire me-2"></i>Most Active Users
                        </h6>
                      </Card.Header>
                      <Card.Body>
                        {activeUsers.length === 0 ? (
                          <p className="text-center text-muted">
                            No active users yet
                          </p>
                        ) : (
                          <div className="list-group list-group-flush">
                            {activeUsers.map((u, idx) => (
                              <div
                                key={u._id}
                                className="list-group-item border-0"
                              >
                                <div className="d-flex justify-content-between align-items-center">
                                  <div>
                                    <Badge bg="primary" className="me-2">
                                      #{idx + 1}
                                    </Badge>
                                    <strong>{u.name}</strong>
                                    <br />
                                    <small className="text-muted">
                                      {u.email}
                                    </small>
                                  </div>
                                  <div className="text-end">
                                    <Badge bg="success">
                                      {u.statistics?.transactions || 0} trans.
                                    </Badge>
                                    <br />
                                    <small className="text-muted">
                                      {u.statistics?.budgets || 0} budgets
                                    </small>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </Card.Body>
                    </Card>
                  </Col>

                  {/* Users Over Budget */}
                  <Col lg={6}>
                    <Card className="h-100">
                      <Card.Header className="bg-danger text-white">
                        <h6 className="mb-0">
                          <i className="fas fa-exclamation-triangle me-2"></i>
                          Users Over Budget
                        </h6>
                      </Card.Header>
                      <Card.Body>
                        {overBudgetUsers.length === 0 ? (
                          <div className="text-center py-4">
                            <i className="fas fa-check-circle fa-3x text-success mb-2"></i>
                            <p className="text-muted mb-0">
                              All users within budget! 🎉
                            </p>
                          </div>
                        ) : (
                          <div className="list-group list-group-flush">
                            {overBudgetUsers.map((u) => (
                              <div
                                key={u._id}
                                className="list-group-item border-0"
                              >
                                <div className="d-flex justify-content-between align-items-center">
                                  <div>
                                    <strong>{u.name}</strong>
                                    <br />
                                    <small className="text-muted">
                                      {u.category} budget
                                    </small>
                                  </div>
                                  <div className="text-end">
                                    <Badge bg="danger">
                                      <i className="fas fa-arrow-up me-1"></i>$
                                      {u.overBudget?.toFixed(2)} over
                                    </Badge>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </Card.Body>
                    </Card>
                  </Col>
                </Row>

                {/* User Statistics */}
                <Row className="mt-4">
                  <Col>
                    <Card>
                      <Card.Header className="bg-white">
                        <h6 className="mb-0">
                          <i className="fas fa-chart-pie me-2"></i>User
                          Distribution
                        </h6>
                      </Card.Header>
                      <Card.Body>
                        <Row className="text-center">
                          <Col md={3}>
                            <h4 className="text-primary">
                              {stats?.users?.total || 0}
                            </h4>
                            <small className="text-muted">Total Users</small>
                          </Col>
                          <Col md={3}>
                            <h4 className="text-success">
                              {stats?.users?.regular || 0}
                            </h4>
                            <small className="text-muted">Students</small>
                          </Col>
                          <Col md={3}>
                            <h4 className="text-danger">
                              {stats?.users?.admins || 0}
                            </h4>
                            <small className="text-muted">Admins</small>
                          </Col>
                          <Col md={3}>
                            <h4 className="text-warning">
                              {
                                users.filter(
                                  (u) =>
                                    u.aiChatbotAccess?.status === "approved"
                                ).length
                              }
                            </h4>
                            <small className="text-muted">AI Access</small>
                          </Col>
                        </Row>
                      </Card.Body>
                    </Card>
                  </Col>
                </Row>
              </Tab>

              {/* ========== SYSTEM OVERVIEW TAB ========== */}
              <Tab
                eventKey="overview"
                title={
                  <>
                    <i className="fas fa-tachometer-alt me-2"></i>System
                    Overview
                  </>
                }
              >
                <Row className="g-4">
                  <Col lg={6}>
                    <Card>
                      <Card.Header className="bg-white">
                        <h6 className="mb-0">
                          <i className="fas fa-exchange-alt me-2"></i>
                          Transaction Overview
                        </h6>
                      </Card.Header>
                      <Card.Body>
                        <div className="d-flex justify-content-between mb-3">
                          <div>
                            <small className="text-muted">
                              Total Transactions
                            </small>
                            <h4>{stats?.transactions?.total || 0}</h4>
                          </div>
                          <div className="text-end">
                            <small className="text-muted">Total Value</small>
                            <h4>
                              $
                              {(moneyFlow.income + moneyFlow.expenses).toFixed(
                                0
                              )}
                            </h4>
                          </div>
                        </div>

                        <div className="mb-2">
                          <div className="d-flex justify-content-between">
                            <small>Income Transactions</small>
                            <small>
                              {stats?.transactions?.breakdown?.find(
                                (b) => b._id === "income"
                              )?.count || 0}
                            </small>
                          </div>
                          <ProgressBar
                            variant="success"
                            now={40}
                            style={{ height: "8px" }}
                          />
                        </div>

                        <div className="mb-2">
                          <div className="d-flex justify-content-between">
                            <small>Expense Transactions</small>
                            <small>
                              {stats?.transactions?.breakdown?.find(
                                (b) => b._id === "expense"
                              )?.count || 0}
                            </small>
                          </div>
                          <ProgressBar
                            variant="danger"
                            now={60}
                            style={{ height: "8px" }}
                          />
                        </div>
                      </Card.Body>
                    </Card>
                  </Col>

                  <Col lg={6}>
                    <Card>
                      <Card.Header className="bg-white">
                        <h6 className="mb-0">
                          <i className="fas fa-wallet me-2"></i>Budget Overview
                        </h6>
                      </Card.Header>
                      <Card.Body>
                        <div className="d-flex justify-content-between mb-3">
                          <div>
                            <small className="text-muted">Total Budgets</small>
                            <h4>{stats?.budgets?.total || 0}</h4>
                          </div>
                          <div className="text-end">
                            <small className="text-muted">
                              Avg Budget Amount
                            </small>
                            <h4>
                              $
                              {budgets.length > 0
                                ? (
                                    budgets.reduce(
                                      (sum, b) => sum + b.amount,
                                      0
                                    ) / budgets.length
                                  ).toFixed(0)
                                : "0"}
                            </h4>
                          </div>
                        </div>

                        <div
                          className="alert alert-info mb-0"
                          style={{ cursor: "pointer" }}
                          onClick={() => setShowBudgetModal(true)}
                          onMouseEnter={(e) =>
                            (e.currentTarget.style.transform = "scale(1.02)")
                          }
                          onMouseLeave={(e) =>
                            (e.currentTarget.style.transform = "scale(1)")
                          }
                        >
                          <div className="d-flex justify-content-between align-items-center">
                            <small>
                              <i className="fas fa-info-circle me-2"></i>
                              <strong>
                                {
                                  budgets.filter((b) => b.percentageUsed > 100)
                                    .length
                                }
                              </strong>{" "}
                              budgets currently exceeded
                            </small>
                            <i className="fas fa-external-link-alt"></i>
                          </div>
                        </div>
                      </Card.Body>
                    </Card>
                  </Col>
                </Row>

                {/* Recent Activity */}
                <Row className="mt-4">
                  <Col>
                    <Card>
                      <Card.Header className="bg-white">
                        <h6 className="mb-0">
                          <i className="fas fa-history me-2"></i>Recent System
                          Activity
                        </h6>
                      </Card.Header>
                      <Card.Body>
                        <Table hover size="sm">
                          <thead>
                            <tr>
                              <th>User</th>
                              <th>Action</th>
                              <th>Amount</th>
                              <th>Date</th>
                            </tr>
                          </thead>
                          <tbody>
                            {transactions.slice(0, 10).map((t) => (
                              <tr key={t._id}>
                                <td>{t.user?.name || "Unknown"}</td>
                                <td>
                                  <Badge
                                    bg={
                                      t.type === "income" ? "success" : "danger"
                                    }
                                  >
                                    {t.type}
                                  </Badge>{" "}
                                  {t.category}
                                </td>
                                <td className="fw-bold">
                                  {t.type === "income" ? "+" : "-"}$
                                  {t.amount.toFixed(2)}
                                </td>
                                <td>
                                  <small>
                                    {new Date(t.date).toLocaleDateString()}
                                  </small>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </Table>
                      </Card.Body>
                    </Card>
                  </Col>
                </Row>
              </Tab>
            </Tabs>
          </Card.Body>
        </Card>
      </Container>

      {/* ========== BUDGET OVERVIEW MODAL ========== */}
      <Modal
        show={showBudgetModal}
        onHide={() => setShowBudgetModal(false)}
        size="lg"
        centered
      >
        <Modal.Header closeButton>
          <Modal.Title>
            <i className="fas fa-wallet me-2"></i>
            Budget Overview - Exceeded Budgets
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {budgets.filter((b) => b.percentageUsed > 100).length === 0 ? (
            <div className="text-center py-4">
              <i className="fas fa-check-circle fa-3x text-success mb-3"></i>
              <h5>All Budgets On Track!</h5>
              <p className="text-muted">No budgets have been exceeded</p>
            </div>
          ) : (
            <>
              <Alert variant="danger">
                <i className="fas fa-exclamation-triangle me-2"></i>
                <strong>
                  {budgets.filter((b) => b.percentageUsed > 100).length}
                </strong>{" "}
                budget
                {budgets.filter((b) => b.percentageUsed > 100).length > 1
                  ? "s"
                  : ""}{" "}
                currently exceeded
              </Alert>

              <Table hover responsive>
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Category</th>
                    <th>Period</th>
                    <th className="text-end">Budget</th>
                    <th className="text-end">Spent</th>
                    <th className="text-end">Over By</th>
                    <th className="text-center">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {budgets
                    .filter((b) => b.percentageUsed > 100)
                    .sort((a, b) => b.percentageUsed - a.percentageUsed)
                    .map((budget) => {
                      const overAmount = (budget.spent || 0) - budget.amount;

                      return (
                        <tr key={budget._id}>
                          <td>
                            <i className="fas fa-user me-2 text-primary"></i>
                            {budget.user?.name || "Unknown"}
                          </td>
                          <td>
                            <Badge bg="secondary">{budget.category}</Badge>
                          </td>
                          <td>
                            <small>
                              {new Date(budget.startDate).toLocaleDateString()}{" "}
                              - {new Date(budget.endDate).toLocaleDateString()}
                            </small>
                          </td>
                          <td className="text-end">
                            <strong>${budget.amount.toFixed(2)}</strong>
                          </td>
                          <td className="text-end text-danger fw-bold">
                            ${(budget.spent || 0).toFixed(2)}
                          </td>
                          <td className="text-end text-danger fw-bold">
                            +${overAmount.toFixed(2)}
                          </td>
                          <td className="text-center">
                            <Badge bg="danger" style={{ minWidth: "60px" }}>
                              {budget.percentageUsed}%
                            </Badge>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </Table>

              <Card className="bg-light border-0 mt-3">
                <Card.Body>
                  <Row className="text-center">
                    <Col md={4}>
                      <h5 className="text-danger mb-0">
                        {budgets.filter((b) => b.percentageUsed > 100).length}
                      </h5>
                      <small className="text-muted">Exceeded Budgets</small>
                    </Col>
                    <Col md={4}>
                      <h5 className="text-danger mb-0">
                        $
                        {budgets
                          .filter((b) => b.percentageUsed > 100)
                          .reduce(
                            (sum, b) => sum + ((b.spent || 0) - b.amount),
                            0
                          )
                          .toFixed(2)}
                      </h5>
                      <small className="text-muted">Total Overspending</small>
                    </Col>
                    <Col md={4}>
                      <h5 className="text-primary mb-0">
                        {
                          [
                            ...new Set(
                              budgets
                                .filter((b) => b.percentageUsed > 100)
                                .map((b) => b.user?._id)
                            ),
                          ].length
                        }
                      </h5>
                      <small className="text-muted">Users Affected</small>
                    </Col>
                  </Row>
                </Card.Body>
              </Card>
            </>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowBudgetModal(false)}>
            Close
          </Button>
        </Modal.Footer>
      </Modal>
    </>
  );
};

export default Admin;
