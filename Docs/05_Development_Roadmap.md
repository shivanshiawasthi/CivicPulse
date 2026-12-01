# CivicPulse – Development Roadmap

> Current implementation status: citizen report, tracking, overview, registration, login, and profile lookup are connected to a FastAPI/SQLite prototype. The unchecked Node/Mongo setup steps below are historical planning notes; remaining work includes authority updates, status history, notifications, and production hardening.

## Project Progress

### Phase 1 – Planning & Documentation ✅

- [x] Project Vision
- [x] System Architecture
- [x] Database Design
- [x] API Design

---

## Phase 2 – Backend Development

### Backend Setup

- [x] Initialize Python FastAPI backend
- [x] Install dependencies and configure local settings
- [x] Configure API server
- [x] Persist data with SQLite

---

### Authentication Module

- [x] Citizen user model
- [x] Register API
- [x] Login API
- [x] Argon2 password hashing
- [x] Signed bearer tokens and current-user endpoint

---

### Citizen Report Module

- [x] Citizen report and issue models
- [x] Image uploads (up to three)
- [ ] Voice-to-text description
- [x] Optional GPS capture
- [x] Text description
- [x] Create Report API

---

### Issue Cluster Module

- [ ] IssueCluster Model
- [ ] Duplicate Detection
- [ ] Cluster Creation
- [ ] Report Count Update
- [ ] Priority Calculation

---

### Department Module

- [ ] Department Model
- [ ] Assign Department
- [ ] Status Update API

---

### Notification Module

- [ ] Notification Model
- [ ] Notification API

---

## Phase 3 – Frontend Integration

- [x] Connect Login
- [x] Connect Register
- [x] Connect Report Form
- [x] Upload Images
- [x] Capture GPS
- [x] Display API-backed Dashboard

---

## Phase 4 – Analytics

- [ ] Export Data
- [ ] SQL Analysis
- [ ] Python Analysis
- [ ] Power BI Dashboard
- [ ] KPI Dashboard

---

## Phase 5 – AI (Future)

- [ ] Image Classification
- [ ] Duplicate Detection using AI
- [ ] Voice-to-Text
- [ ] Severity Prediction

---

## Future Enhancements

- [ ] Mobile Application
- [ ] Live Map
- [ ] Heatmaps
- [ ] Smart Notifications
- [ ] AI Category Suggestion
- [ ] Predictive Analytics

---

## Project Status

Citizen reporting, issue tracking, account access, and the community overview are implemented as a local MVP. Next focus: authority assignment/status updates, status history, notifications, and deployment hardening.