# CivicPulse – Database Design

## Overview

The CivicPulse database is designed around one core principle:

> "One real-world issue should exist as one Issue Cluster."

Instead of storing multiple duplicate complaints for the same civic issue, the system groups similar reports into a single Issue Cluster while maintaining accurate report statistics.

The database is designed to support:

- Efficient issue reporting
- Duplicate detection
- Automatic priority calculation
- Authority management
- Future AI integration
- Data analytics

---

# Database Collections

## 1. Users

Stores all registered users of the system.

### Fields

- _id
- name
- email
- phone
- password
- role (Citizen / Authority / Admin)
- createdAt
- updatedAt

---

## 2. IssueClusters

This is the central collection of CivicPulse.

Each Issue Cluster represents one real-world civic issue.

Examples:

- One pothole
- One garbage dump
- One broken streetlight

### Fields

- clusterId
- category
- title
- description
- latitude
- longitude
- address
- priorityScore
- status
- department
- reportCount
- images
- createdAt
- updatedAt

### Status Values

- Pending
- Assigned
- In Progress
- Resolved
- Closed

---

## 3. Reports

Stores every report submitted by citizens.

If a report matches an existing Issue Cluster, it is linked to that cluster instead of creating a new one.

### Fields

- reportId
- clusterId
- mainImage
- contextImages
- description
- voiceDescription
- latitude
- longitude
- gpsAccuracy
- submittedAt

---

## 4. Departments

Stores departments responsible for resolving issues.

### Example Departments

- Roads
- Water Supply
- Electricity
- Sanitation
- Public Works

### Fields

- departmentId
- departmentName
- contactEmail
- contactPhone

---

## 5. Notifications

Stores notifications sent to users.

### Fields

- notificationId
- userId
- title
- message
- isRead
- createdAt

---

# Relationships

User

↓

creates

↓

Report

↓

belongs to

↓

Issue Cluster

↓

assigned to

↓

Department

↓

updates

↓

Notification

---

# Priority Score

Priority is automatically calculated.

The score ranges from:

0 – 100

Factors affecting priority include:

- Number of reports
- Issue severity
- Issue age
- Location importance (future enhancement)

Example:

Low : 0–40

Medium : 41–70

High : 71–90

Critical : 91–100

---

# Duplicate Detection

When a new report is submitted, the system:

1. Checks for nearby Issue Clusters.
2. Compares the issue category.
3. Determines whether it is the same issue.
4. If yes:
   - Increase reportCount
   - Add new images
5. Otherwise:
   - Create a new Issue Cluster.

---

# Future Enhancements

The database is designed to support future features without major redesign.

Examples:

- AI image classification
- Voice-to-text processing
- Smart duplicate detection
- Heatmap generation
- Power BI dashboards
- Predictive analytics

---

# Database Philosophy

The database is designed to:

- Reduce duplicate reports
- Keep reporting simple
- Support transparent issue tracking
- Generate high-quality data for analytics
- Scale for future AI capabilities