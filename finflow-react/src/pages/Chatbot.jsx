import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Container,
  Row,
  Col,
  Card,
  Form,
  Button,
  Badge,
  Spinner,
} from "react-bootstrap";
import Navigation from "../components/Navbar";
import LoadingSpinner from "../components/LoadingSpinner";
import { chatbotAPI } from "../services/api";
import { useAuth } from "../context/AuthContext";

const Chatbot = () => {
  const { user } = useAuth();

  const [messages, setMessages] = useState(() => {
    const saved = localStorage.getItem("chatHistory");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (err) {
        console.error("Error loading history:", err);
      }
    }
    return [
      {
        text: `Hi ${
          user?.name || "there"
        }! 👋\n\nI'm your AI Financial Advisor. I can:\n\n💰 Create transactions ("I spent $15 on coffee")\n📊 Set budgets ("Budget $200 for food")\n💵 Check your balance\n📈 Analyze spending\n\nWhat would you like to do?`,
        sender: "assistant",
        timestamp: new Date().toISOString(),
      },
    ];
  });

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [accessStatus, setAccessStatus] = useState(null);
  const [checkingAccess, setCheckingAccess] = useState(true);
  const [conversationHistory, setConversationHistory] = useState([]);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (messages.length > 0) {
      try {
        localStorage.setItem(
          "chatHistory",
          JSON.stringify(messages.slice(-50))
        );
      } catch (err) {
        console.error("Error saving history:", err);
      }
    }
  }, [messages]);

  const checkAccess = useCallback(async () => {
    try {
      setCheckingAccess(true);
      console.log("Checking chatbot access...");

      if (user?.role === "admin") {
        console.log("Admin user - access granted");
        setAccessStatus("approved");
        setCheckingAccess(false);
        return;
      }

      const response = await chatbotAPI.getAccessStatus();
      console.log("Access status response:", response);

      if (response && response.success) {
        setAccessStatus(response.data.status);
      } else {
        setAccessStatus("none");
      }
    } catch (error) {
      console.error("Error checking access:", error);
      setAccessStatus("none");
    } finally {
      setCheckingAccess(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      checkAccess();
    }
  }, [user, checkAccess]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const requestAccess = async () => {
    try {
      console.log("Requesting chatbot access...");

      const response = await chatbotAPI.requestAccess();
      console.log("Request access response:", response);

      if (response && response.success) {
        alert("✅ Access request submitted! An admin will review it soon.");
        await checkAccess();
      } else {
        alert("❌ " + (response?.message || "Request failed"));
      }
    } catch (error) {
      console.error("Request access error:", error);
      const errorMsg =
        error?.response?.data?.message || error?.message || "Request failed";
      alert("❌ " + errorMsg);
    }
  };

  const clearHistory = () => {
    if (!window.confirm("Clear all chat history?")) return;

    localStorage.removeItem("chatHistory");
    setMessages([
      {
        text: `Chat cleared! How can I help you today, ${user?.name}?`,
        sender: "assistant",
        timestamp: new Date().toISOString(),
      },
    ]);
    setConversationHistory([]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMessage = input.trim();
    setInput("");

    const newUserMsg = {
      text: userMessage,
      sender: "user",
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, newUserMsg]);
    setLoading(true);

    try {
      console.log("Sending message:", userMessage);

      const response = await chatbotAPI.sendMessage({
        message: userMessage,
        conversationHistory: conversationHistory,
      });

      console.log("Chat response:", response);

      if (response && response.success) {
        if (response.actionTaken && response.functionCalled) {
          const actionNames = {
            create_transaction: "✅ Transaction Created",
            create_budget: "✅ Budget Created",
            get_financial_summary: "📊 Summary Loaded",
            get_budget_status: "📈 Budgets Checked",
          };

          const systemMsg = {
            text: actionNames[response.functionCalled] || "✅ Action Completed",
            sender: "system",
            timestamp: new Date().toISOString(),
          };
          setMessages((prev) => [...prev, systemMsg]);
        }

        const assistantMsg = {
          text: response.message || "I've processed your request!",
          sender: "assistant",
          timestamp: new Date().toISOString(),
          functionCalled: response.functionCalled,
        };

        setMessages((prev) => [...prev, assistantMsg]);

        setConversationHistory((prev) => [
          ...prev,
          { role: "user", content: userMessage },
          { role: "assistant", content: assistantMsg.text },
        ]);
      } else {
        throw new Error(response?.message || "Request failed");
      }
    } catch (error) {
      console.error("Chat error:", error);

      const errorMsg = {
        text:
          error?.response?.data?.message ||
          error?.message ||
          "I'm having trouble. Please try again.",
        sender: "assistant",
        timestamp: new Date().toISOString(),
        isError: true,
      };

      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  const quickQuestions = [
    { text: "Add a transaction", icon: "plus-circle" },
    { text: "Check my balance", icon: "wallet" },
    { text: "Create a budget", icon: "chart-line" },
    { text: "How am I doing?", icon: "chart-bar" },
    { text: "Show my budgets", icon: "tasks" },
  ];

  if (checkingAccess) {
    return (
      <>
        <Navigation />
        <Container className="mt-4">
          <LoadingSpinner message="Checking access..." />
        </Container>
      </>
    );
  }

  if (accessStatus !== "approved") {
    return (
      <>
        <Navigation />
        <Container className="mt-4">
          <Row>
            <Col lg={8} className="mx-auto">
              <Card className="border-0 shadow-lg">
                <Card.Body className="text-center py-5">
                  <i className="fas fa-robot fa-5x text-primary mb-4"></i>
                  <h2 className="mb-3">AI Financial Advisor</h2>
                  <p className="lead text-muted mb-4">
                    Premium Feature - Get AI-powered financial assistance
                  </p>

                  {accessStatus === "none" && (
                    <>
                      <div className="alert alert-info text-start mb-4">
                        <h6>
                          <i className="fas fa-star me-2"></i>AI Can:
                        </h6>
                        <ul className="mb-0">
                          <li>Create transactions through chat</li>
                          <li>Set budgets conversationally</li>
                          <li>Check your balance instantly</li>
                          <li>Analyze spending patterns</li>
                          <li>Provide personalized advice</li>
                        </ul>
                      </div>
                      <Button
                        variant="primary"
                        size="lg"
                        onClick={requestAccess}
                      >
                        <i className="fas fa-paper-plane me-2"></i>
                        Request Access
                      </Button>
                    </>
                  )}

                  {accessStatus === "pending" && (
                    <>
                      <div className="alert alert-warning mb-3">
                        <i className="fas fa-clock me-2"></i>
                        <strong>Request Pending</strong> - Awaiting admin
                        approval
                      </div>
                      <Button variant="outline-secondary" onClick={checkAccess}>
                        <i className="fas fa-sync me-2"></i>
                        Refresh Status
                      </Button>
                    </>
                  )}

                  {accessStatus === "denied" && (
                    <>
                      <div className="alert alert-danger mb-3">
                        <i className="fas fa-times-circle me-2"></i>
                        <strong>Access Denied</strong>
                      </div>
                      <Button variant="warning" onClick={requestAccess}>
                        <i className="fas fa-redo me-2"></i>
                        Request Again
                      </Button>
                    </>
                  )}
                </Card.Body>
              </Card>
            </Col>
          </Row>
        </Container>
      </>
    );
  }

  return (
    <>
      <Navigation />

      <Container
        fluid
        className="px-4"
        style={{ height: "calc(100vh - 70px)", paddingBottom: "2rem" }}
      >
        <Row className="h-100">
          <Col lg={10} xl={9} className="mx-auto h-100 d-flex flex-column py-3">
            <div className="d-flex align-items-center justify-content-between mb-3">
              <div className="d-flex align-items-center gap-3">
                <div className="position-relative">
                  <div
                    className="rounded-3 p-3"
                    style={{
                      background:
                        "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                    }}
                  >
                    <i className="fas fa-robot fa-2x text-white"></i>
                  </div>
                  <span className="position-absolute bottom-0 end-0 translate-middle p-2 bg-success border border-2 border-white rounded-circle">
                    <span className="visually-hidden">Online</span>
                  </span>
                </div>
                <div>
                  <h4 className="mb-0">AI Financial Advisor</h4>
                  <small className="text-success">
                    <i
                      className="fas fa-circle"
                      style={{ fontSize: "6px" }}
                    ></i>{" "}
                    Online
                  </small>
                </div>
              </div>

              <div className="d-flex gap-2 align-items-center">
                <Button
                  variant="outline-danger"
                  size="sm"
                  onClick={clearHistory}
                  disabled={loading}
                >
                  <i className="fas fa-trash me-1"></i>Clear
                </Button>
                <Badge bg="success" className="px-3 py-2">
                  <i className="fas fa-check-circle me-1"></i>Premium
                </Badge>
              </div>
            </div>

            <Card className="border-0 shadow-sm mb-3">
              <Card.Body className="py-2">
                <div className="d-flex gap-2 flex-wrap justify-content-center">
                  {quickQuestions.map((q, idx) => (
                    <Button
                      key={idx}
                      variant="outline-primary"
                      size="sm"
                      onClick={() => setInput(q.text)}
                      disabled={loading}
                      className="rounded-pill"
                    >
                      <i className={`fas fa-${q.icon} me-1`}></i>
                      {q.text}
                    </Button>
                  ))}
                </div>
              </Card.Body>
            </Card>

            <Card
              className="border-0 shadow-sm flex-grow-1 d-flex flex-column"
              style={{ maxHeight: "calc(100vh - 280px)" }}
            >
              <Card.Body
                className="flex-grow-1 overflow-auto p-4"
                style={{
                  background: "linear-gradient(to bottom, #f9fafb, #ffffff)",
                }}
              >
                {messages.map((msg, idx) => {
                  if (msg.sender === "system") {
                    return (
                      <div key={idx} className="text-center my-3">
                        <Badge
                          bg="success"
                          className="px-4 py-2 rounded-pill shadow-sm"
                        >
                          <i className="fas fa-check-circle me-2"></i>
                          {msg.text}
                        </Badge>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={idx}
                      className={`d-flex mb-3 ${
                        msg.sender === "user"
                          ? "justify-content-end"
                          : "justify-content-start"
                      }`}
                    >
                      {msg.sender === "assistant" && (
                        <div className="me-2 mt-1">
                          <div
                            className="rounded-circle p-2"
                            style={{
                              background:
                                "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                              width: "36px",
                              height: "36px",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                            }}
                          >
                            <i
                              className="fas fa-robot text-white"
                              style={{ fontSize: "16px" }}
                            ></i>
                          </div>
                        </div>
                      )}

                      <div style={{ maxWidth: "65%" }}>
                        {msg.sender === "assistant" && (
                          <div className="mb-1 ms-1">
                            <small className="text-primary fw-bold">
                              AI Advisor
                            </small>
                            {msg.functionCalled && (
                              <Badge bg="info" size="sm" className="ms-2">
                                <i className="fas fa-magic me-1"></i>
                                Action Taken
                              </Badge>
                            )}
                          </div>
                        )}

                        <div
                          className="p-3 shadow-sm"
                          style={{
                            borderRadius:
                              msg.sender === "user"
                                ? "20px 20px 4px 20px"
                                : "20px 20px 20px 4px",
                            background:
                              msg.sender === "user"
                                ? "linear-gradient(135deg, #667eea 0%, #764ba2 100%)"
                                : msg.isError
                                ? "#fef2f2"
                                : "#ffffff",
                            color:
                              msg.sender === "user"
                                ? "#ffffff"
                                : msg.isError
                                ? "#dc2626"
                                : "#1f2937",
                            border:
                              msg.sender === "user"
                                ? "none"
                                : msg.isError
                                ? "1px solid #fecaca"
                                : "1px solid #e5e7eb",
                            wordBreak: "break-word",
                          }}
                        >
                          <div
                            style={{
                              whiteSpace: "pre-wrap",
                              lineHeight: "1.6",
                            }}
                          >
                            {msg.text}
                          </div>
                          <div className="mt-2 text-end">
                            <small style={{ opacity: 0.7, fontSize: "0.7rem" }}>
                              {new Date(msg.timestamp).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </small>
                          </div>
                        </div>
                      </div>

                      {msg.sender === "user" && (
                        <div className="ms-2 mt-1">
                          <div
                            className="bg-primary rounded-circle p-2"
                            style={{
                              width: "36px",
                              height: "36px",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                            }}
                          >
                            <span
                              className="text-white fw-bold"
                              style={{ fontSize: "14px" }}
                            >
                              {user?.name?.charAt(0).toUpperCase() || "U"}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}

                {loading && (
                  <div className="d-flex justify-content-start mb-3">
                    <div className="me-2 mt-1">
                      <div
                        className="rounded-circle p-2"
                        style={{
                          background:
                            "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                          width: "36px",
                          height: "36px",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <i
                          className="fas fa-robot text-white"
                          style={{ fontSize: "16px" }}
                        ></i>
                      </div>
                    </div>
                    <div>
                      <small className="text-primary fw-bold d-block mb-1 ms-1">
                        AI Advisor
                      </small>
                      <div
                        className="p-3 bg-white rounded-4 shadow-sm border"
                        style={{ borderRadius: "20px 20px 20px 4px" }}
                      >
                        <div className="typing-indicator">
                          <span></span>
                          <span></span>
                          <span></span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </Card.Body>

              <Card.Footer className="bg-white border-top p-3">
                <Form onSubmit={handleSubmit}>
                  <div className="d-flex gap-2 align-items-end">
                    <Form.Control
                      as="textarea"
                      rows={1}
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyPress={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          handleSubmit(e);
                        }
                      }}
                      placeholder='Try: "I spent $15 on coffee" or "Set $200 budget for food"'
                      disabled={loading}
                      style={{
                        borderRadius: "24px",
                        padding: "12px 20px",
                        border: "2px solid #e5e7eb",
                        resize: "none",
                        fontSize: "0.95rem",
                      }}
                    />
                    <Button
                      type="submit"
                      disabled={loading || !input.trim()}
                      className="rounded-pill px-4"
                      style={{
                        background:
                          "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                        border: "none",
                        minWidth: "100px",
                        height: "48px",
                      }}
                    >
                      {loading ? (
                        <Spinner animation="border" size="sm" />
                      ) : (
                        <>
                          <i className="fas fa-paper-plane me-2"></i>
                          Send
                        </>
                      )}
                    </Button>
                  </div>
                </Form>
                <div className="text-center mt-2">
                  <small className="text-muted">
                    <i className="fas fa-shield-alt me-1"></i>
                    AI can create transactions & budgets for you
                  </small>
                </div>
              </Card.Footer>
            </Card>
          </Col>
        </Row>
      </Container>
    </>
  );
};

export default Chatbot;
