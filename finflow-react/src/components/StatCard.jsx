import React from "react";
import { Card } from "react-bootstrap";

const StatCard = ({ title, value, icon, color = "primary", onClick }) => {
  return (
    <Card
      className={`border-0 bg-${color} text-white h-100 dashboard-card`}
      style={{ cursor: onClick ? "pointer" : "default" }}
      onClick={onClick}
    >
      <Card.Body>
        <div className="d-flex justify-content-between align-items-center">
          <div>
            <h6 className="opacity-75 mb-2">{title}</h6>
            <h3 className="mb-0">{value}</h3>
          </div>
          <div
            className="bg-white bg-opacity-25 rounded-circle d-flex align-items-center justify-content-center"
            style={{ width: "60px", height: "60px" }}
          >
            <i className={`fas fa-${icon} fa-2x`}></i>
          </div>
        </div>
      </Card.Body>
    </Card>
  );
};

export default StatCard;
