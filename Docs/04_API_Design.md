# CivicPulse – API Design

> Implementation note: this document contains the original target contract. Citizen register/login/profile and report/issue/dashboard routes are now implemented in FastAPI; the root README lists the active contract. Notifications and authority status updates are still future work.

## Overview

The CivicPulse API acts as the communication layer between the frontend, backend, and future AI services.

All frontend requests are handled through REST APIs developed using Node.js and Express.js.

---

# Base URL

/api

---

# Authentication APIs

## Register User

POST /api/auth/register

### Request

{
  "name": "John Doe",
  "email": "john@example.com",
  "phone": "9876543210",
  "password": "********"
}

### Response

201 Created

{
  "message": "User registered successfully"
}

---

## Login User

POST /api/auth/login

### Request

{
  "email": "john@example.com",
  "password": "********"
}

### Response

200 OK

{
  "token": "...",
  "user": {
    "id": "...",
    "name": "John Doe",
    "role": "Citizen"
  }
}

---

# Report APIs

## Create Report

POST /api/reports

Purpose:
Creates a new report or attaches it to an existing Issue Cluster.

Request Data

- Main Image
- Context Images
- Description
- Voice Description (optional)
- Latitude
- Longitude

Response

201 Created

Returns:

- Report ID
- Cluster ID
- Current Priority
- Status

---

## Get All Reports

GET /api/reports

Returns all reports.

---

## Get Report by ID

GET /api/reports/:id

Returns report details.

---

# Issue Cluster APIs

## Get All Issue Clusters

GET /api/clusters

Returns all active Issue Clusters.

---

## Get Cluster Details

GET /api/clusters/:id

Returns

- Images
- Location
- Report Count
- Status
- Priority Score

---

## Update Cluster Status

PUT /api/clusters/:id/status

Authorities can update:

- Pending
- Assigned
- In Progress
- Resolved
- Closed

---

# Dashboard APIs

## Dashboard Statistics

GET /api/dashboard/stats

Returns

- Total Reports
- Total Clusters
- Pending Issues
- Resolved Issues
- High Priority Issues

---

## Recent Issues

GET /api/dashboard/recent

Returns latest Issue Clusters.

---

# Notification APIs

## Get Notifications

GET /api/notifications

Returns all notifications for the logged-in user.

---

# Duplicate Detection API

POST /api/reports/check-duplicate

Purpose

Checks whether a nearby Issue Cluster already exists.

Future AI enhancements can improve duplicate detection using image similarity.

---

# HTTP Status Codes

200 OK

201 Created

400 Bad Request

401 Unauthorized

403 Forbidden

404 Not Found

500 Internal Server Error

---

# Authentication

Protected APIs require JWT authentication.

The client must include:

Authorization: Bearer <token>

---

# Future APIs

Future versions may include:

- AI Image Classification
- Voice-to-Text
- Heatmap Data
- Analytics Reports
- Department Performance
- Predictive Insights

---

# API Design Principles

- Simple
- RESTful
- Secure
- Scalable
- Easy to Integrate