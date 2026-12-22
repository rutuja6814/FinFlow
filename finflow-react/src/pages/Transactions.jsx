import React, { useState, useEffect, useCallback } from "react";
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
} from "react-bootstrap";
import Navigation from "../components/Navbar";
import LoadingSpinner from "../components/LoadingSpinner";
import { transactionsAPI } from "../services/api";

const Transactions = () => {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState(null);
  const [filters, setFilters] = useState({ type: "", category: "" });
  const [selectedTransactions, setSelectedTransactions] = useState([]);
  const [selectAll, setSelectAll] = useState(false);
  const [formData, setFormData] = useState({
    type: "expense",
    category: "",
    amount: "",
    description: "",
    receipt: null,
  });
  const [submitting, setSubmitting] = useState(false);

  const expenseCategories = [
    "Food",
    "Transport",
    "Entertainment",
    "Education",
    "Shopping",
    "Bills",
    "Healthcare",
    "Other",
  ];
  const incomeCategories = ["Salary", "Freelance", "Scholarship", "Other"];

  const loadTransactions = useCallback(async () => {
    try {
      setLoading(true);
      const params = {};
      if (filters.type) params.type = filters.type;
      if (filters.category) params.category = filters.category;

      const response = await transactionsAPI.getAll(params);
      if (response.success) {
        setTransactions(response.data);
      }
    } catch (error) {
      console.error("Error loading transactions:", error);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadTransactions();
  }, [loadTransactions]);

  const viewReceipt = (transaction) => {
    if (!transaction.receipt) {
      alert("No receipt attached");
      return;
    }

    // Build full URL - handle missing leading slash
    let receiptUrl;
    if (transaction.receipt.startsWith("http")) {
      receiptUrl = transaction.receipt;
    } else if (transaction.receipt.startsWith("/")) {
      receiptUrl = `http://localhost:8000${transaction.receipt}`;
    } else {
      receiptUrl = `http://localhost:8000/${transaction.receipt}`;
    }

    console.log("📎 Opening receipt:", receiptUrl);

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

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (submitting) {
      console.log("Already submitting, ignoring");
      return;
    }

    try {
      setSubmitting(true);
      console.log("Starting submission...");

      const submitData = new FormData();
      submitData.append("type", formData.type);
      submitData.append("category", formData.category);
      submitData.append("amount", formData.amount);
      submitData.append("description", formData.description);

      if (formData.receipt) {
        submitData.append("receipt", formData.receipt);
        console.log("Receipt attached:", formData.receipt.name);
      }

      console.log("Submitting transaction:", {
        type: formData.type,
        category: formData.category,
        amount: formData.amount,
        description: formData.description,
        hasReceipt: !!formData.receipt,
      });

      const response = await transactionsAPI.create(submitData);

      console.log("API Response:", response);

      if (response.status >= 200 && response.status < 300) {
        console.log("Transaction added successfully!");

        alert("✅ Transaction added successfully!");

        setShowModal(false);

        setFormData({
          type: "expense",
          category: "",
          amount: "",
          description: "",
          receipt: null,
        });

        const fileInput = document.querySelector('input[type="file"]');
        if (fileInput) {
          fileInput.value = "";
        }

        await loadTransactions();
      } else {
        console.error("Unexpected response status:", response.status);
        alert("❌ Failed to add transaction. Please try again.");
      }
    } catch (error) {
      console.error("Submit error:", error);

      const errorMessage =
        error.response?.data?.message ||
        error.message ||
        "Failed to add transaction";

      alert("❌ Error: " + errorMessage);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSelectAll = () => {
    if (selectAll) {
      setSelectedTransactions([]);
    } else {
      setSelectedTransactions(transactions.map((t) => t._id));
    }
    setSelectAll(!selectAll);
  };

  const handleSelectTransaction = (id) => {
    if (selectedTransactions.includes(id)) {
      setSelectedTransactions(selectedTransactions.filter((tid) => tid !== id));
      setSelectAll(false);
    } else {
      const newSelected = [...selectedTransactions, id];
      setSelectedTransactions(newSelected);
      setSelectAll(newSelected.length === transactions.length);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedTransactions.length === 0) {
      alert("Please select transactions to delete");
      return;
    }

    const count = selectedTransactions.length;
    if (
      !window.confirm(
        `Delete ${count} transaction${
          count > 1 ? "s" : ""
        }? This cannot be undone.`
      )
    ) {
      return;
    }

    try {
      let deleted = 0;
      for (const id of selectedTransactions) {
        try {
          await transactionsAPI.delete(id);
          deleted++;
        } catch (err) {
          console.error(`Failed to delete ${id}:`, err);
        }
      }

      alert(`✅ Deleted ${deleted} transaction${deleted > 1 ? "s" : ""}!`);
      setSelectedTransactions([]);
      setSelectAll(false);
      await loadTransactions();
    } catch (error) {
      alert("❌ Error during bulk delete: " + error.message);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this transaction?")) return;

    try {
      await transactionsAPI.delete(id);
      alert("✅ Transaction deleted!");
      setSelectedTransactions(selectedTransactions.filter((tid) => tid !== id));
      await loadTransactions();
    } catch (error) {
      alert("❌ Error: " + error.message);
    }
  };

  if (loading) {
    return (
      <>
        <Navigation />
        <Container className="mt-4">
          <LoadingSpinner message="Loading transactions..." />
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
              <i className="fas fa-exchange-alt me-2"></i>
              My Transactions
            </h2>
            <p style={{ color: "#6b7280" }}>Track your income and expenses</p>
          </Col>
          <Col className="text-end">
            <Button variant="primary" onClick={() => setShowModal(true)}>
              <i className="fas fa-plus me-2"></i>Add Transaction
            </Button>
          </Col>
        </Row>

        {/* Filters */}
        <Card className="border-0 shadow-sm mb-4">
          <Card.Body>
            <Row className="g-3">
              <Col md={3}>
                <Form.Select
                  value={filters.type}
                  onChange={(e) =>
                    setFilters({ ...filters, type: e.target.value })
                  }
                >
                  <option value="">All Types</option>
                  <option value="income">Income</option>
                  <option value="expense">Expense</option>
                </Form.Select>
              </Col>
              <Col md={3}>
                <Form.Select
                  value={filters.category}
                  onChange={(e) =>
                    setFilters({ ...filters, category: e.target.value })
                  }
                >
                  <option value="">All Categories</option>
                  {expenseCategories.map((cat) => (
                    <option key={`expense-${cat}`} value={cat}>
                      {cat}
                    </option>
                  ))}
                  {incomeCategories.map((cat) => (
                    <option key={`income-${cat}`} value={cat}>
                      {cat}
                    </option>
                  ))}
                </Form.Select>
              </Col>
              <Col md={3}>
                <Button
                  variant="outline-secondary"
                  onClick={() => setFilters({ type: "", category: "" })}
                  className="w-100"
                >
                  <i className="fas fa-times me-2"></i>Clear Filters
                </Button>
              </Col>
              <Col md={3}>
                {selectedTransactions.length > 0 && (
                  <Button
                    variant="danger"
                    onClick={handleBulkDelete}
                    className="w-100"
                  >
                    <i className="fas fa-trash me-2"></i>
                    Delete ({selectedTransactions.length})
                  </Button>
                )}
              </Col>
            </Row>
          </Card.Body>
        </Card>

        {/* Transactions Table */}
        <Card className="border-0 shadow-sm transactions-main-table">
          <Card.Header className="border-bottom">
            <div className="d-flex justify-content-between align-items-center">
              <h5 className="mb-0">
                <i className="fas fa-list me-2"></i>
                All Transactions ({transactions.length})
              </h5>
              {transactions.length > 0 && (
                <Form.Check
                  type="checkbox"
                  label="Select All"
                  checked={selectAll}
                  onChange={handleSelectAll}
                  className="fw-bold"
                />
              )}
            </div>
          </Card.Header>
          <Card.Body className="p-0">
            {transactions.length === 0 ? (
              <div className="text-center py-5">
                <i className="fas fa-inbox fa-3x text-muted mb-3"></i>
                <p className="text-muted">No transactions found</p>
                <Button variant="primary" onClick={() => setShowModal(true)}>
                  <i className="fas fa-plus me-2"></i>Add Your First Transaction
                </Button>
              </div>
            ) : (
              <Table hover responsive className="mb-0">
                <thead>
                  <tr>
                    <th style={{ width: "50px" }}>
                      <Form.Check
                        type="checkbox"
                        checked={selectAll}
                        onChange={handleSelectAll}
                      />
                    </th>
                    <th>DATE</th>
                    <th>DESCRIPTION</th>
                    <th>CATEGORY</th>
                    <th>TYPE</th>
                    <th>AMOUNT</th>
                    <th>RECEIPT</th>
                    <th>ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((transaction) => (
                    <tr
                      key={transaction._id}
                      className={
                        selectedTransactions.includes(transaction._id)
                          ? "table-active"
                          : ""
                      }
                    >
                      <td>
                        <Form.Check
                          type="checkbox"
                          checked={selectedTransactions.includes(
                            transaction._id
                          )}
                          onChange={() =>
                            handleSelectTransaction(transaction._id)
                          }
                        />
                      </td>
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
                        <Badge
                          bg={
                            transaction.type === "income" ? "success" : "danger"
                          }
                        >
                          {transaction.type}
                        </Badge>
                      </td>
                      <td>
                        <span
                          className={
                            transaction.type === "income"
                              ? "text-success fw-bold"
                              : "text-danger fw-bold"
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
                            title="View Receipt"
                          >
                            <i className="fas fa-receipt text-primary fa-lg"></i>
                          </Button>
                        ) : (
                          <span
                            className="text-muted"
                            style={{ fontSize: "0.85rem" }}
                          >
                            -
                          </span>
                        )}
                      </td>
                      <td>
                        <Button
                          variant="outline-danger"
                          size="sm"
                          onClick={() => handleDelete(transaction._id)}
                        >
                          <i className="fas fa-trash"></i>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
          </Card.Body>
          {selectedTransactions.length > 0 && (
            <Card.Footer className="bg-light">
              <div className="d-flex justify-content-between align-items-center">
                <span className="fw-bold text-primary">
                  {selectedTransactions.length} transaction
                  {selectedTransactions.length > 1 ? "s" : ""} selected
                </span>
                <div className="d-flex gap-2">
                  <Button
                    variant="outline-secondary"
                    size="sm"
                    onClick={() => {
                      setSelectedTransactions([]);
                      setSelectAll(false);
                    }}
                  >
                    Clear Selection
                  </Button>
                  <Button variant="danger" size="sm" onClick={handleBulkDelete}>
                    <i className="fas fa-trash me-2"></i>
                    Delete Selected
                  </Button>
                </div>
              </div>
            </Card.Footer>
          )}
        </Card>
      </Container>

      {/* Add Transaction Modal */}
      <Modal
        show={showModal}
        onHide={() => setShowModal(false)}
        centered
        backdrop="static"
      >
        <Modal.Header closeButton>
          <Modal.Title>
            <i className="fas fa-plus-circle me-2"></i>
            Add Transaction
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form onSubmit={handleSubmit}>
            <Form.Group className="mb-3">
              <Form.Label>Type *</Form.Label>
              <Form.Select
                value={formData.type}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    type: e.target.value,
                    category: "",
                  })
                }
                required
                disabled={submitting}
              >
                <option value="expense">Expense</option>
                <option value="income">Income</option>
              </Form.Select>
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Category *</Form.Label>
              <Form.Select
                value={formData.category}
                onChange={(e) =>
                  setFormData({ ...formData, category: e.target.value })
                }
                required
                disabled={submitting}
              >
                <option value="">Select Category</option>
                {(formData.type === "expense"
                  ? expenseCategories
                  : incomeCategories
                ).map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </Form.Select>
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Amount *</Form.Label>
              <Form.Control
                type="number"
                step="0.01"
                min="0.01"
                value={formData.amount}
                onChange={(e) =>
                  setFormData({ ...formData, amount: e.target.value })
                }
                required
                disabled={submitting}
                placeholder="0.00"
              />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Description *</Form.Label>
              <Form.Control
                type="text"
                maxLength="200"
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                required
                disabled={submitting}
                placeholder="What was this transaction for?"
              />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>
                Receipt (Optional)
                <small className="text-muted ms-2">
                  - Image or PDF, max 5MB
                </small>
              </Form.Label>
              <Form.Control
                type="file"
                accept="image/*,.pdf"
                onChange={(e) =>
                  setFormData({ ...formData, receipt: e.target.files[0] })
                }
                disabled={submitting}
              />
              {formData.receipt && (
                <small className="text-success d-block mt-1">
                  <i className="fas fa-check me-1"></i>
                  {formData.receipt.name}
                </small>
              )}
            </Form.Group>

            <div className="d-grid gap-2">
              <Button variant="primary" type="submit" disabled={submitting}>
                {submitting ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2"></span>
                    Adding Transaction...
                  </>
                ) : (
                  <>
                    <i className="fas fa-save me-2"></i>
                    Add Transaction
                  </>
                )}
              </Button>
              <Button
                variant="outline-secondary"
                onClick={() => setShowModal(false)}
                disabled={submitting}
                type="button"
              >
                Cancel
              </Button>
            </div>
          </Form>
        </Modal.Body>
      </Modal>

      {/* Receipt Viewer Modal */}
      <Modal
        show={showReceiptModal}
        onHide={() => setShowReceiptModal(false)}
        size="lg"
        centered
      >
        <Modal.Header closeButton>
          <Modal.Title>
            <i className="fas fa-receipt me-2 text-primary"></i>
            Receipt Preview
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
                  <>
                    <iframe
                      src={selectedReceipt.url}
                      width="100%"
                      height="500px"
                      style={{ border: "none", borderRadius: "8px" }}
                      title="Receipt PDF"
                    />
                    <div className="mt-3">
                      <a
                        href={selectedReceipt.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-primary me-2"
                      >
                        <i className="fas fa-external-link-alt me-2"></i>
                        Open in New Tab
                      </a>
                    </div>
                  </>
                ) : (
                  <>
                    <img
                      src={selectedReceipt.url}
                      alt="Receipt"
                      className="img-fluid rounded shadow"
                      style={{ maxHeight: "500px", cursor: "zoom-in" }}
                      onClick={(e) => {
                        if (e.target.style.transform === "scale(1.5)") {
                          e.target.style.transform = "scale(1)";
                          e.target.style.cursor = "zoom-in";
                        } else {
                          e.target.style.transform = "scale(1.5)";
                          e.target.style.cursor = "zoom-out";
                        }
                      }}
                      onError={(e) => {
                        console.error(
                          "Failed to load receipt:",
                          selectedReceipt.url
                        );
                        e.target.src =
                          "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iI2YzZjRmNiIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LWZhbWlseT0iQXJpYWwiIGZvbnQtc2l6ZT0iMTgiIGZpbGw9IiM5Y2EzYWYiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGR5PSIuM2VtIj5SZWNlaXB0IE5vdCBGb3VuZDwvdGV4dD48L3N2Zz4=";
                        e.target.alt = "Receipt not found";
                      }}
                    />
                    <div className="mt-3">
                      <small className="text-muted d-block mb-2">
                        <i className="fas fa-search-plus me-1"></i>
                        Click image to zoom
                      </small>
                    </div>
                  </>
                )}
                <div className="mt-2">
                  <a
                    href={selectedReceipt.url}
                    download
                    className="btn btn-success"
                  >
                    <i className="fas fa-download me-2"></i>
                    Download Receipt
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

export default Transactions;
