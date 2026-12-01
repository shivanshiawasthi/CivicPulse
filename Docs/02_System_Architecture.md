# CivicPulse – System Architecture

> Implementation note: this document began as the long-term target design. The running prototype now uses React/Vite, FastAPI, SQLAlchemy, and SQLite, with citizen registration/login and bearer-token profile lookup. See the root README for current behavior; AI, authority, and analytics sections remain future scope.

## System Overview

CivicPulse follows a modular, scalable architecture that separates responsibilities between the frontend, backend, database, AI services, and analytics layer.

The architecture is designed to keep the citizen experience simple while allowing intelligent processing and data-driven decision making in the backend.

---

# High-Level Architecture

```
                    Citizens
                        │
                        ▼
              React Frontend (Web App)
                        │
                 REST API (HTTPS)
                        │
                        ▼
             Node.js + Express Backend
                        │
      ┌─────────────────┼─────────────────┐
      │                 │                 │
      ▼                 ▼                 ▼
 MongoDB          AI Service        Analytics Layer
(Database)        (Python)      (Python + SQL + Power BI)
```

---

# Frontend Responsibilities

The frontend is responsible for:

- User Registration
- User Login
- Report Issue
- Track Complaint
- Dashboard
- Notifications
- User Profile
- Automatic GPS Permission
- Camera Access
- Voice Recording

The frontend should remain lightweight.

Business logic should remain in the backend.

---

# Backend Responsibilities

The backend is the central brain of CivicPulse.

It is responsible for:

- Authentication
- User Management
- Report Processing
- Duplicate Detection
- Issue Clustering
- Priority Calculation
- Notifications
- Timeline Management
- API Security

No frontend component should directly access the database.

---

# Database Responsibilities

MongoDB stores all operational data.

Collections include:

- Users
- IssueClusters
- CitizenReports
- Notifications
- StatusHistory

The database should never store duplicate issue clusters.

---

# AI Service Responsibilities

The AI Service is an independent Python module.

Future responsibilities include:

- Image Classification
- Voice-to-Text
- Image Similarity
- Severity Estimation
- Best Representative Image Selection

The backend communicates with the AI service using REST APIs.

---

# Analytics Layer

The Analytics Layer is independent from the application.

Its responsibilities include:

- Data Cleaning
- SQL Queries
- Trend Analysis
- Power BI Dashboards
- KPI Reports
- Heatmaps
- Predictive Analytics (Future)

This layer supports data-driven decision making for authorities.

---

# Core System Workflow

Citizen

↓

Capture Issue Image

↓

Capture Context Images

↓

GPS Detection

↓

Voice/Text Description

↓

Backend Validation

↓

Duplicate Detection

↓

Issue Cluster

↓

Priority Engine

↓

Database

↓

Authority Dashboard

↓

Status Updates

↓

Citizen Notification

---

# Design Principles

The architecture follows five principles:

1. Simplicity
2. Transparency
3. Reliability
4. Automation
5. Scalability

Every future feature should follow these principles.

---

# Technology Stack

## Frontend

- React
- React Router
- Axios
- CSS

## Backend

- Node.js
- Express.js
- JWT
- Multer
- Bcrypt

## Database

- MongoDB
- Mongoose

## AI

- Python
- FastAPI
- YOLO (Future)

## Analytics

- SQL
- Python
- Pandas
- Power BI

---

# Scalability

The architecture allows future integration of:

- Mobile Applications
- Smart City APIs
- IoT Devices
- CCTV Analysis
- GIS Systems
- Machine Learning Models

without major architectural changes.

---

# Architecture Goal

Keep the citizen experience simple while allowing the backend to perform intelligent processing, transparent issue management, and future analytics.