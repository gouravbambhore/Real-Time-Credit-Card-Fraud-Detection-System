# System Design Documentation

## Table of Contents
1. [System Overview](#system-overview)
2. [Architecture Design](#architecture-design)
3. [System Components](#system-components)
4. [Design Patterns and Principles](#design-patterns-and-principles)
5. [Data Flow Design](#data-flow-design)
6. [Database Design](#database-design)
7. [API Design](#api-design)
8. [Security Design](#security-design)
9. [Scalability and Performance Design](#scalability-and-performance-design)
10. [Deployment Architecture](#deployment-architecture)
11. [Technology Stack](#technology-stack)
12. [System Interfaces](#system-interfaces)

---

## 1. System Overview

### 1.1 Purpose

**FRAUD SHIELD PRO** is a real-time fraud detection system designed to identify fraudulent credit card transactions using machine learning algorithms and rule-based systems. The system processes transactions in real-time, provides instant fraud detection, and offers comprehensive analytics and reporting capabilities.

### 1.2 System Goals

**Primary Goals:**
- **Real-time Processing**: Detect fraud within 100ms of transaction receipt
- **High Accuracy**: Achieve 85%+ accuracy in fraud detection
- **Low False Positive Rate**: Minimize legitimate transaction rejection (< 10%)
- **Scalability**: Handle 10,000+ transactions per day
- **Availability**: 99.5%+ uptime

**Secondary Goals:**
- Multiple ML model support for flexibility
- Comprehensive analytics and reporting
- User-friendly dashboard interface
- Secure authentication and authorization
- Real-time alerts and notifications

### 1.3 System Scope

**In Scope:**
- Credit card transaction fraud detection
- Real-time ML-based prediction
- Transaction monitoring and analytics
- User authentication and authorization
- Alert generation and notification
- Dashboard and reporting interface

**Out of Scope:**
- Payment processing
- Card issuing and management
- Customer onboarding
- Merchant management
- Financial settlement

### 1.4 Key Stakeholders

- **End Users**: Fraud analysts, security officers, administrators
- **System Administrators**: IT operations, DevOps
- **Developers**: Software engineers, ML engineers
- **Business Stakeholders**: Management, compliance officers

---

## 2. Architecture Design

### 2.1 High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                          CLIENT LAYER                                │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │         React Frontend Application (SPA)                       │  │
│  │  • Dashboard Interface                                         │  │
│  │  • Transaction Management                                      │  │
│  │  • Analytics & Reporting                                       │  │
│  │  • User Authentication UI                                      │  │
│  │  • Real-time Updates (WebSocket Client)                        │  │
│  └──────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────┘
                              ↕ HTTP/HTTPS
                              ↕ WebSocket
┌─────────────────────────────────────────────────────────────────────┐
│                      APPLICATION LAYER                               │
│  ┌────────────────────────────┐  ┌──────────────────────────────┐  │
│  │    Express.js Backend       │  │  Supabase Edge Function      │  │
│  │    REST API Server          │  │  ML Inference Service        │  │
│  │  • RESTful API Endpoints    │  │  • Feature Extraction        │  │
│  │  • Business Logic           │  │  • Model Prediction          │  │
│  │  • Authentication           │  │  • Model Selection           │  │
│  │  • Authorization            │  │  • Result Formatting         │  │
│  │  • WebSocket Server         │  │                              │  │
│  │  • Alert Management         │  │                              │  │
│  └────────────────────────────┘  └──────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────┘
                              ↕
┌─────────────────────────────────────────────────────────────────────┐
│                          DATA LAYER                                  │
│  ┌────────────────────────────┐  ┌──────────────────────────────┐  │
│  │     MySQL Database          │  │   Supabase (PostgreSQL)      │  │
│  │     Backend Storage         │  │   Frontend Storage           │  │
│  │  • Users                    │  │  • Transactions              │  │
│  │  • Sessions                 │  │  • ML Models Metadata        │  │
│  │  • Alerts                   │  │  • Real-time Subscriptions   │  │
│  │  • Audit Logs               │  │  • Authentication            │  │
│  │  • Feedback                 │  │                              │  │
│  └────────────────────────────┘  └──────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────┘
```

### 2.2 Architectural Patterns

#### **2.2.1 Layered Architecture**
- **Presentation Layer**: React frontend components
- **Application Layer**: Express.js backend API
- **Business Logic Layer**: ML models and fraud detection logic
- **Data Access Layer**: Database queries and ORM operations

#### **2.2.2 Microservices Pattern (Hybrid)**
- **Frontend Service**: React SPA
- **Backend Service**: Express.js REST API
- **ML Service**: Supabase Edge Function (serverless)
- **Database Services**: MySQL and Supabase PostgreSQL

#### **2.2.3 Event-Driven Architecture**
- **Event Sources**: Transaction creation, fraud detection, user actions
- **Event Handlers**: WebSocket events, real-time subscriptions
- **Event Bus**: Socket.io for real-time communication

#### **2.2.4 Serverless Pattern**
- **ML Inference**: Supabase Edge Functions (serverless)
- **Benefits**: Auto-scaling, cost-effective, low latency

### 2.3 System Layers

#### **Layer 1: Presentation Layer (Frontend)**
- **Technology**: React 18 + TypeScript
- **Purpose**: User interface, data visualization, user interaction
- **Components**: Dashboard, Forms, Charts, Tables

#### **Layer 2: Application Layer (Backend)**
- **Technology**: Express.js + Node.js
- **Purpose**: Business logic, API endpoints, authentication
- **Services**: REST API, WebSocket server, Authentication service

#### **Layer 3: ML Service Layer**
- **Technology**: Supabase Edge Functions (Deno)
- **Purpose**: Machine learning inference, fraud prediction
- **Services**: Feature extraction, model prediction, result formatting

#### **Layer 4: Data Layer**
- **Technology**: MySQL + PostgreSQL (Supabase)
- **Purpose**: Data persistence, query processing
- **Services**: Transaction storage, user management, analytics data

---

## 3. System Components

### 3.1 Frontend Components

#### **3.1.1 Dashboard Component**
- **Purpose**: Main landing page with transaction overview
- **Features**:
  - Summary statistics (total, fraudulent, suspicious, approved)
  - Recent transactions table
  - Real-time metrics updates
  - Quick action buttons

#### **3.1.2 Analysis Component**
- **Purpose**: Detailed analytics and visualizations
- **Features**:
  - Fraud distribution charts
  - Merchant-based analysis
  - Location-based risk assessment
  - Risk score distribution
  - Export capabilities (CSV)

#### **3.1.3 Transactions Component**
- **Purpose**: Transaction management and monitoring
- **Features**:
  - Transaction list with filtering
  - Real-time transaction generation
  - ML model selection
  - Transaction details view
  - Status management

#### **3.1.4 ML Models Component**
- **Purpose**: Model testing and comparison
- **Features**:
  - Model performance metrics
  - Confusion matrix visualization
  - Model testing interface
  - Performance comparison

#### **3.1.5 Authentication Components**
- **Purpose**: User authentication and authorization
- **Features**:
  - Login form
  - Registration form
  - Session management
  - Role-based UI rendering

### 3.2 Backend Components

#### **3.2.1 API Router**
- **Purpose**: Route HTTP requests to appropriate handlers
- **Endpoints**:
  - `/api/auth/*` - Authentication endpoints
  - `/api/transactions/*` - Transaction endpoints
  - `/api/analytics/*` - Analytics endpoints
  - `/api/alerts/*` - Alert endpoints
  - `/api/users/*` - User management endpoints

#### **3.2.2 Authentication Service**
- **Purpose**: Handle user authentication and authorization
- **Features**:
  - JWT token generation and validation
  - Password hashing (bcrypt)
  - Session management
  - Role-based access control (RBAC)

#### **3.2.3 Transaction Service**
- **Purpose**: Process and manage transactions
- **Features**:
  - Transaction CRUD operations
  - Transaction filtering and search
  - Risk score calculation
  - Status management

#### **3.2.4 Alert Service**
- **Purpose**: Generate and manage fraud alerts
- **Features**:
  - Alert generation (high-risk transactions)
  - Alert routing and notification
  - Alert status management
  - WebSocket alert broadcasting

#### **3.2.5 Analytics Service**
- **Purpose**: Generate analytics and reports
- **Features**:
  - Statistical aggregations
  - Merchant analytics
  - Location analytics
  - Risk distribution analysis

#### **3.2.6 WebSocket Service**
- **Purpose**: Real-time communication
- **Features**:
  - Real-time alert broadcasting
  - Client connection management
  - Authentication for WebSocket connections
  - Room-based messaging

### 3.3 ML Service Components

#### **3.3.1 Feature Extraction Engine**
- **Purpose**: Extract and engineer features from transactions
- **Features**:
  - Transaction amount normalization
  - Temporal feature extraction (hour, day)
  - Category and location risk mapping
  - Interaction term calculation
  - Feature vector construction

#### **3.3.2 Model Repository**
- **Purpose**: Store and manage ML models
- **Models**:
  - SVM (Support Vector Machine)
  - Logistic Regression
  - Decision Tree
  - Trained Logistic Regression
  - Ensemble Models

#### **3.3.3 Prediction Engine**
- **Purpose**: Execute ML model predictions
- **Features**:
  - Model selection based on request
  - Feature preprocessing
  - Model inference
  - Result formatting
  - Confidence calculation

#### **3.3.4 Ensemble Aggregator**
- **Purpose**: Combine predictions from multiple models
- **Features**:
  - Probability averaging
  - Weighted ensemble support
  - Model confidence weighting
  - Result aggregation

### 3.4 Data Layer Components

#### **3.4.1 Database Connection Pool**
- **Purpose**: Manage database connections efficiently
- **Features**:
  - Connection pooling (10 connections)
  - Connection reuse
  - Automatic reconnection
  - Connection health monitoring

#### **3.4.2 Query Optimizer**
- **Purpose**: Optimize database queries
- **Features**:
  - Index utilization
  - Query caching
  - Pagination support
  - Join optimization

#### **3.4.3 Real-time Subscriber**
- **Purpose**: Handle Supabase real-time subscriptions
- **Features**:
  - Table change listeners
  - Event filtering
  - Subscription management
  - Error handling

---

## 4. Design Patterns and Principles

### 4.1 Design Patterns Used

#### **4.1.1 Singleton Pattern**
- **Application**: Database connection pool
- **Purpose**: Ensure single connection pool instance
- **Implementation**: Connection pool created once and reused

#### **4.1.2 Factory Pattern**
- **Application**: ML model creation
- **Purpose**: Create appropriate model instance based on request
- **Implementation**: Model factory function selects model type

#### **4.1.3 Strategy Pattern**
- **Application**: ML model selection
- **Purpose**: Allow runtime model selection
- **Implementation**: Different prediction strategies for different models

#### **4.1.4 Observer Pattern**
- **Application**: Real-time updates
- **Purpose**: Notify subscribers of data changes
- **Implementation**: WebSocket events and Supabase subscriptions

#### **4.1.5 Middleware Pattern**
- **Application**: Express.js request processing
- **Purpose**: Chain request handlers
- **Implementation**: Authentication, logging, error handling middleware

### 4.2 Design Principles

#### **4.2.1 Separation of Concerns**
- **Frontend**: UI rendering and user interaction
- **Backend**: Business logic and API handling
- **ML Service**: Machine learning inference
- **Database**: Data persistence

#### **4.2.2 Single Responsibility Principle**
- Each component has one clear responsibility
- Functions do one thing well
- Classes and modules are focused

#### **4.2.3 DRY (Don't Repeat Yourself)**
- Reusable utility functions
- Shared components
- Common authentication logic
- Consistent error handling

#### **4.2.4 SOLID Principles**
- **S**ingle Responsibility: Each class/function has one job
- **O**pen/Closed: Open for extension, closed for modification
- **L**iskov Substitution: Derived classes are substitutable
- **I**nterface Segregation: Client-specific interfaces
- **D**ependency Inversion: Depend on abstractions

#### **4.2.5 Fail Fast Principle**
- Input validation at boundaries
- Early error detection
- Clear error messages
- Graceful degradation

---

## 5. Data Flow Design

### 5.1 Transaction Processing Flow

```
┌──────────────┐
│   User       │
│   Action     │
└──────┬───────┘
       │ 1. Click "Start Transactions"
       ↓
┌─────────────────────────────────┐
│   Frontend (React)              │
│   • Generate random transaction │
│   • Prepare transaction data    │
└──────┬──────────────────────────┘
       │ 2. POST /functions/v1/predict-fraud
       ↓
┌─────────────────────────────────┐
│   ML Service (Edge Function)    │
│   • Extract features            │
│   • Select ML model             │
│   • Run prediction              │
│   • Return prediction result    │
└──────┬──────────────────────────┘
       │ 3. Prediction Result
       ↓
┌─────────────────────────────────┐
│   Frontend (React)              │
│   • Combine ML + Rule scores    │
│   • Calculate risk score        │
│   • Determine status            │
└──────┬──────────────────────────┘
       │ 4. Insert Transaction
       ↓
┌─────────────────────────────────┐
│   Supabase Database             │
│   • Store transaction           │
│   • Trigger real-time event     │
└──────┬──────────────────────────┘
       │ 5. Real-time Update
       ↓
┌─────────────────────────────────┐
│   Frontend (React)              │
│   • Update transaction list     │
│   • Update dashboard metrics    │
│   • Show alert if high risk     │
└─────────────────────────────────┘
       │ 6. High Risk Alert (if risk_score >= 70)
       ↓
┌─────────────────────────────────┐
│   Backend (Express.js)          │
│   • Create alert                │
│   • Emit WebSocket event        │
└──────┬──────────────────────────┘
       │ 7. WebSocket Broadcast
       ↓
┌─────────────────────────────────┐
│   Connected Clients             │
│   • Receive alert notification  │
│   • Update UI                   │
└─────────────────────────────────┘
```

### 5.2 Authentication Flow

```
┌──────────────┐
│   User       │
│   Login      │
└──────┬───────┘
       │ 1. Enter credentials
       ↓
┌─────────────────────────────────┐
│   Frontend (React)              │
│   • Validate form               │
│   • Call Supabase auth          │
└──────┬──────────────────────────┘
       │ 2. POST /auth/login
       ↓
┌─────────────────────────────────┐
│   Supabase Auth Service         │
│   • Verify credentials          │
│   • Generate session            │
│   • Return JWT token            │
└──────┬──────────────────────────┘
       │ 3. Session & Token
       ↓
┌─────────────────────────────────┐
│   Frontend (React)              │
│   • Store token                 │
│   • Update user state           │
│   • Redirect to dashboard       │
└──────┬──────────────────────────┘
       │ 4. API Requests with Token
       ↓
┌─────────────────────────────────┐
│   Backend (Express.js)          │
│   • Validate JWT token          │
│   • Check session in MySQL      │
│   • Authorize request           │
└─────────────────────────────────┘
```

### 5.3 Analytics Data Flow

```
┌──────────────┐
│   User       │
│   View       │
│   Analysis   │
└──────┬───────┘
       │ 1. Navigate to Analysis Tab
       ↓
┌─────────────────────────────────┐
│   Frontend (React)              │
│   • Call loadAnalysisData()     │
└──────┬──────────────────────────┘
       │ 2. SELECT * FROM transactions
       ↓
┌─────────────────────────────────┐
│   Supabase Database             │
│   • Query all transactions      │
│   • Return transaction data     │
└──────┬──────────────────────────┘
       │ 3. Transaction Data
       ↓
┌─────────────────────────────────┐
│   Frontend (React)              │
│   • Calculate statistics        │
│   • Aggregate by merchant       │
│   • Calculate risk distribution │
│   • Format for charts           │
└──────┬──────────────────────────┘
       │ 4. Rendered Analytics
       ↓
┌─────────────────────────────────┐
│   User View                     │
│   • Charts and visualizations   │
│   • Summary statistics          │
│   • Export options              │
└─────────────────────────────────┘
```

---

## 6. Database Design

### 6.1 Database Architecture

#### **6.1.1 Dual Database Strategy**

**Supabase (PostgreSQL)** - Frontend Primary Database:
- **Purpose**: Transaction storage, ML model metadata, authentication
- **Advantages**: Real-time subscriptions, built-in auth, managed service
- **Use Cases**: Transaction CRUD, real-time updates, user authentication

**MySQL** - Backend Database:
- **Purpose**: Backend data storage, alerts, audit logs, sessions
- **Advantages**: Traditional SQL, control over schema, compatibility
- **Use Cases**: User management, alerts, audit logging, sessions

### 6.2 Entity-Relationship Diagram

```
┌──────────────┐         ┌──────────────┐
│    Users     │────────▶│  Sessions    │
│              │ 1:N     │              │
│ • id         │         │ • id         │
│ • email      │         │ • userId     │
│ • password   │         │ • token      │
│ • role       │         │ • expiresAt  │
└──────────────┘         └──────────────┘

┌──────────────┐         ┌──────────────┐
│ Transactions │────────▶│    Alerts    │
│              │ 1:N     │              │
│ • id         │         │ • id         │
│ • userId     │         │ • transaction│
│ • amount     │         │   Id         │
│ • riskScore  │         │ • alertType  │
│ • status     │         │ • status     │
│ • isFraud    │         │ • message    │
└──────────────┘         └──────────────┘

┌──────────────┐         ┌──────────────┐
│  ML Models   │         │ Transactions │
│              │         │              │
│ • id         │         │ • model      │
│ • name       │         │   Version    │
│ • accuracy   │         │              │
│ • precision  │         │              │
│ • recall     │         │              │
└──────────────┘         └──────────────┘

┌──────────────┐         ┌──────────────┐
│ Transactions │────────▶│  Feedback    │
│              │ 1:N     │              │
│ • id         │         │ • id         │
│              │         │ • transaction│
│              │         │   Id         │
│              │         │ • actualLabel│
│              │         │ • predicted  │
│              │         │   Label      │
└──────────────┘         └──────────────┘
```

### 6.3 Database Schema Design

#### **6.3.1 Transactions Table (Supabase)**

```sql
CREATE TABLE transactions (
  -- Primary Key
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  
  -- Transaction Identifiers
  transaction_id VARCHAR(255) UNIQUE NOT NULL,
  user_id VARCHAR(255),
  
  -- Transaction Details
  amount DECIMAL(10,2) NOT NULL,
  merchant_name VARCHAR(255),
  merchant_category VARCHAR(100),
  location VARCHAR(255),
  card_last4 VARCHAR(4),
  timestamp TIMESTAMP NOT NULL,
  
  -- Risk Assessment
  risk_score INTEGER NOT NULL CHECK (risk_score >= 0 AND risk_score <= 100),
  ml_score INTEGER,
  rule_score INTEGER,
  is_fraud BOOLEAN DEFAULT FALSE,
  fraud_probability DECIMAL(5,4) CHECK (fraud_probability >= 0 AND fraud_probability <= 1),
  
  -- Status and Processing
  status VARCHAR(50) DEFAULT 'pending',
  model_version VARCHAR(100),
  rule_flags JSONB,
  processing_time INTEGER,
  
  -- Review Information
  reviewed_by VARCHAR(255),
  reviewed_at TIMESTAMP,
  investigator_notes TEXT,
  
  -- Timestamps
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Indexes for Performance
CREATE INDEX idx_transactions_user_id ON transactions(user_id);
CREATE INDEX idx_transactions_status ON transactions(status);
CREATE INDEX idx_transactions_risk_score ON transactions(risk_score);
CREATE INDEX idx_transactions_timestamp ON transactions(timestamp DESC);
CREATE INDEX idx_transactions_is_fraud ON transactions(is_fraud);
CREATE INDEX idx_transactions_merchant_category ON transactions(merchant_category);
CREATE INDEX idx_transactions_location ON transactions(location);

-- Composite Indexes
CREATE INDEX idx_transactions_status_risk ON transactions(status, risk_score);
CREATE INDEX idx_transactions_timestamp_status ON transactions(timestamp DESC, status);
```

#### **6.3.2 ML Models Table (Supabase)**

```sql
CREATE TABLE ml_models (
  -- Primary Key
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  
  -- Model Information
  name VARCHAR(255) NOT NULL,
  version VARCHAR(100),
  
  -- Performance Metrics
  accuracy DECIMAL(5,2) CHECK (accuracy >= 0 AND accuracy <= 100),
  precision DECIMAL(5,2) CHECK (precision >= 0 AND precision <= 100),
  recall DECIMAL(5,2) CHECK (recall >= 0 AND recall <= 100),
  f1_score DECIMAL(5,2) CHECK (f1_score >= 0 AND f1_score <= 100),
  
  -- Status
  is_active BOOLEAN DEFAULT FALSE,
  
  -- Metadata
  trained_at TIMESTAMP,
  metadata JSONB,
  
  -- Timestamps
  created_at TIMESTAMP DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_ml_models_is_active ON ml_models(is_active);
CREATE INDEX idx_ml_models_name ON ml_models(name);
```

#### **6.3.3 Users Table (MySQL)**

```sql
CREATE TABLE users (
  -- Primary Key
  id VARCHAR(50) PRIMARY KEY,
  
  -- User Information
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  fullName VARCHAR(255) NOT NULL,
  
  -- Authorization
  role ENUM('admin', 'user') DEFAULT 'user',
  isActive BOOLEAN DEFAULT TRUE,
  
  -- Activity
  lastLogin DATETIME,
  
  -- Timestamps
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  -- Indexes
  INDEX idx_email (email),
  INDEX idx_role (role),
  INDEX idx_isActive (isActive)
);
```

#### **6.3.4 Alerts Table (MySQL)**

```sql
CREATE TABLE alerts (
  -- Primary Key
  id VARCHAR(50) PRIMARY KEY,
  
  -- References
  transactionId VARCHAR(50) NOT NULL,
  userId VARCHAR(50),
  
  -- Alert Information
  alertType ENUM('high_risk', 'medium_risk', 'unusual_activity', 'location_mismatch') NOT NULL,
  message TEXT NOT NULL,
  
  -- Status
  status ENUM('pending', 'acknowledged', 'resolved', 'dismissed') DEFAULT 'pending',
  
  -- Resolution
  acknowledgedBy VARCHAR(50),
  acknowledgedAt DATETIME,
  resolvedAt DATETIME,
  
  -- Timestamp
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  -- Indexes
  INDEX idx_transactionId (transactionId),
  INDEX idx_userId (userId),
  INDEX idx_status (status),
  INDEX idx_alertType (alertType),
  INDEX idx_createdAt (createdAt DESC)
);
```

#### **6.3.5 Sessions Table (MySQL)**

```sql
CREATE TABLE sessions (
  -- Primary Key
  id VARCHAR(50) PRIMARY KEY,
  
  -- Reference
  userId VARCHAR(50) NOT NULL,
  
  -- Session Information
  token TEXT NOT NULL,
  expiresAt DATETIME NOT NULL,
  
  -- Timestamp
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  -- Foreign Key
  FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
  
  -- Indexes
  INDEX idx_userId (userId),
  INDEX idx_expiresAt (expiresAt),
  INDEX idx_token (token(100))
);
```

#### **6.3.6 Audit Logs Table (MySQL)**

```sql
CREATE TABLE audit_logs (
  -- Primary Key
  id VARCHAR(50) PRIMARY KEY,
  
  -- User Reference
  userId VARCHAR(50) NOT NULL,
  
  -- Action Information
  action VARCHAR(255) NOT NULL,
  entityType VARCHAR(50),
  entityId VARCHAR(50),
  details TEXT,
  
  -- Request Information
  ipAddress VARCHAR(45),
  
  -- Timestamp
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  -- Indexes
  INDEX idx_userId (userId),
  INDEX idx_action (action),
  INDEX idx_createdAt (createdAt DESC),
  INDEX idx_entity (entityType, entityId)
);
```

### 6.4 Database Normalization

**Normalization Level: 3NF (Third Normal Form)**

**Rationale:**
- Eliminated redundant data
- Separated concerns (users, transactions, alerts)
- Proper foreign key relationships
- Optimized for read-heavy workloads

**Trade-offs:**
- Some denormalization in transactions table for query performance
- JSONB fields for flexible schema (rule_flags, metadata)

### 6.5 Data Partitioning Strategy

**Future Enhancement:**
- Partition transactions table by date (monthly partitions)
- Archive old transactions (> 1 year) to cold storage
- Separate active and historical data for performance

---

## 7. API Design

### 7.1 RESTful API Design Principles

- **Uniform Interface**: Consistent URL structure and HTTP methods
- **Stateless**: Each request contains all necessary information
- **Cacheable**: Appropriate cache headers for GET requests
- **Layered System**: Client doesn't need to know about intermediate layers
- **Code on Demand**: Server can send executable code (optional)

### 7.2 API Endpoint Structure

#### **7.2.1 Authentication Endpoints**

```
POST   /api/auth/register        # User registration
POST   /api/auth/login           # User login
POST   /api/auth/logout          # User logout (authenticated)
GET    /api/auth/me              # Get current user (authenticated)
```

#### **7.2.2 Transaction Endpoints**

```
GET    /api/transactions         # List transactions (authenticated)
POST   /api/transactions         # Create transaction
GET    /api/transactions/:id     # Get transaction details
PUT    /api/transactions/:id     # Update transaction (authenticated)
POST   /api/transactions/bulk-update  # Bulk update (admin)
GET    /api/transactions/live    # Get live transactions
```

#### **7.2.3 Analytics Endpoints**

```
GET    /api/analytics/dashboard      # Dashboard analytics (admin)
GET    /api/analytics/fraud-analysis # Fraud analysis data
GET    /api/analysis/live            # Live analytics
```

#### **7.2.4 Alert Endpoints**

```
GET    /api/alerts                  # List alerts (authenticated)
GET    /api/alerts/:id              # Get alert details
PUT    /api/alerts/:id/acknowledge  # Acknowledge alert
PUT    /api/alerts/:id/resolve      # Resolve alert
```

#### **7.2.5 User Management Endpoints (Admin)**

```
GET    /api/users                   # List users (admin)
GET    /api/users/:id               # Get user details
PUT    /api/users/:id               # Update user
DELETE /api/users/:id               # Delete user
```

#### **7.2.6 ML Model Endpoints**

```
POST   /api/model/test              # Test ML model
GET    /api/models                  # List available models
GET    /api/models/:id              # Get model details
```

#### **7.2.7 Export Endpoints**

```
GET    /api/export/transactions     # Export transactions CSV
GET    /api/export/pdf              # Export PDF report
```

#### **7.2.8 ML Prediction Endpoint (Supabase Edge Function)**

```
POST   /functions/v1/predict-fraud  # ML fraud prediction
```

### 7.3 API Request/Response Format

#### **Request Format:**
```json
{
  "headers": {
    "Authorization": "Bearer <JWT_TOKEN>",
    "Content-Type": "application/json"
  },
  "body": {
    // Request data
  }
}
```

#### **Response Format:**
```json
{
  "success": true,
  "data": {
    // Response data
  },
  "message": "Operation successful",
  "timestamp": "2024-01-15T10:30:00Z"
}
```

#### **Error Response Format:**
```json
{
  "success": false,
  "error": "Error message",
  "code": "ERROR_CODE",
  "timestamp": "2024-01-15T10:30:00Z"
}
```

### 7.4 API Authentication

#### **JWT Token Structure:**
```json
{
  "userId": "user_123",
  "email": "user@example.com",
  "role": "admin",
  "iat": 1705315800,
  "exp": 1705402200
}
```

#### **Authentication Flow:**
1. User logs in via `/api/auth/login`
2. Server generates JWT token (24-hour expiry)
3. Client stores token (localStorage/sessionStorage)
4. Subsequent requests include token in Authorization header
5. Server validates token on each request

### 7.5 API Rate Limiting

**Current Implementation:**
- No rate limiting (future enhancement)

**Recommended:**
- 100 requests/minute per user
- 1000 requests/minute per IP
- Token bucket algorithm

---

## 8. Security Design

### 8.1 Authentication Design

#### **8.1.1 Password Security**
- **Hashing Algorithm**: bcrypt with 10 rounds
- **Storage**: Hashed passwords only, never plaintext
- **Validation**: Minimum 8 characters, complexity requirements (future)

#### **8.1.2 Token-Based Authentication**
- **Method**: JWT (JSON Web Tokens)
- **Expiry**: 24 hours
- **Refresh**: Manual re-login (auto-refresh future enhancement)
- **Storage**: HTTP-only cookies or secure storage (recommended)

#### **8.1.3 Session Management**
- **Storage**: MySQL sessions table
- **Validation**: Token + session check on each request
- **Expiry**: Automatic cleanup of expired sessions
- **Security**: IP validation (optional, future enhancement)

### 8.2 Authorization Design

#### **8.2.1 Role-Based Access Control (RBAC)**
- **Roles**: Admin, User
- **Admin Permissions**:
  - Full access to all endpoints
  - User management
  - System configuration
  - Analytics dashboard
- **User Permissions**:
  - View own transactions
  - View analytics (limited)
  - Create transactions
  - No user management

#### **8.2.2 Resource-Based Authorization**
- Users can only access their own resources
- Admin can access all resources
- Middleware checks permissions before route handler

### 8.3 Data Security

#### **8.3.1 Data Encryption**
- **In Transit**: TLS 1.3 (HTTPS/WSS)
- **At Rest**: Database encryption (Supabase managed, MySQL recommended)
- **Sensitive Fields**: Card last4 only stored, full card numbers never stored

#### **8.3.2 Input Validation**
- **Frontend**: Client-side validation
- **Backend**: Server-side validation (required)
- **Types**: Type checking with TypeScript
- **Sanitization**: Input sanitization to prevent XSS

#### **8.3.3 SQL Injection Prevention**
- **Method**: Parameterized queries
- **ORM**: Using mysql2 with placeholders
- **Validation**: Input validation before queries

### 8.4 API Security

#### **8.4.1 CORS Configuration**
```javascript
const corsOptions = {
  origin: process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:5173'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
};
```

#### **8.4.2 HTTPS Enforcement**
- All API endpoints require HTTPS in production
- HTTP redirects to HTTPS
- HSTS headers set

#### **8.4.3 Security Headers**
```
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
X-XSS-Protection: 1; mode=block
Content-Security-Policy: default-src 'self'
Strict-Transport-Security: max-age=31536000
```

### 8.5 Audit and Logging

#### **8.5.1 Audit Logging**
- All user actions logged
- Transaction modifications logged
- Authentication events logged
- Admin actions logged

#### **8.5.2 Log Structure**
```json
{
  "id": "LOG_123",
  "userId": "user_123",
  "action": "TRANSACTION_CREATED",
  "entityType": "transaction",
  "entityId": "TXN_456",
  "details": {},
  "ipAddress": "192.168.1.1",
  "timestamp": "2024-01-15T10:30:00Z"
}
```

---

## 9. Scalability and Performance Design

### 9.1 Scalability Strategies

#### **9.1.1 Horizontal Scaling**
- **Frontend**: Stateless SPA, can be deployed to multiple CDN nodes
- **Backend**: Stateless API, can run multiple instances behind load balancer
- **ML Service**: Serverless edge functions auto-scale
- **Database**: Read replicas for read-heavy workloads

#### **9.1.2 Vertical Scaling**
- **Backend**: Increase server resources (CPU, RAM)
- **Database**: Upgrade database instance
- **Limitations**: Single database instance (mitigated with read replicas)

#### **9.1.3 Database Scaling**
- **Read Replicas**: Separate read and write operations
- **Connection Pooling**: Reuse database connections
- **Indexing**: Optimize query performance
- **Partitioning**: Partition large tables by date

### 9.2 Performance Optimization

#### **9.2.1 Frontend Optimization**
- **Code Splitting**: Lazy loading of components
- **Asset Optimization**: Minification, compression, caching
- **CDN**: Static assets served from CDN
- **Caching**: Browser caching for static assets

#### **9.2.2 Backend Optimization**
- **Connection Pooling**: Reuse database connections
- **Query Optimization**: Indexed queries, pagination
- **Response Caching**: Cache frequently accessed data (future)
- **Compression**: Gzip/Brotli compression for responses

#### **9.2.3 Database Optimization**
- **Indexes**: Strategic indexes on frequently queried columns
- **Query Optimization**: Efficient JOINs, proper WHERE clauses
- **Partitioning**: Partition large tables
- **Archiving**: Move old data to cold storage

#### **9.2.4 ML Service Optimization**
- **Feature Caching**: Cache extracted features
- **Model Optimization**: Quantization, pruning (future)
- **Batch Processing**: Process multiple transactions together (future)

### 9.3 Caching Strategy

#### **9.3.1 Client-Side Caching**
- Browser caching for static assets
- localStorage for user preferences
- Cache API for API responses (limited)

#### **9.3.2 Server-Side Caching (Future)**
- **Redis**: Cache frequently accessed data
  - User sessions
  - Transaction lists
  - Analytics aggregations
  - Merchant risk scores
- **Cache Invalidation**: TTL-based or event-based

### 9.4 Load Balancing

#### **9.4.1 Load Balancer Configuration (Future)**
- **Type**: Application Load Balancer (ALB)
- **Algorithm**: Round-robin or least connections
- **Health Checks**: Regular health check endpoints
- **SSL Termination**: HTTPS termination at load balancer

### 9.5 Performance Targets

- **API Response Time**: < 200ms (95th percentile)
- **ML Prediction Time**: < 100ms (average)
- **Database Query Time**: < 50ms (average)
- **Page Load Time**: < 2 seconds
- **Time to First Byte (TTFB)**: < 500ms

---

## 10. Deployment Architecture

### 10.1 Deployment Strategy

#### **10.1.1 Frontend Deployment**
- **Platform**: Vercel (recommended) or Netlify
- **Build**: Vite production build
- **CDN**: Automatic CDN distribution
- **Environment Variables**: Configured in platform settings

#### **10.1.2 Backend Deployment**
- **Platform**: AWS EC2, DigitalOcean, Heroku
- **Containerization**: Docker (recommended)
- **Orchestration**: Docker Compose (single server) or Kubernetes (multi-server)
- **Environment Variables**: Docker environment or secrets management

#### **10.1.3 ML Service Deployment**
- **Platform**: Supabase Edge Functions (managed)
- **Deployment**: Supabase CLI
- **Auto-scaling**: Automatic based on request volume

#### **10.1.4 Database Deployment**
- **Supabase**: Managed PostgreSQL (Supabase)
- **MySQL**: Managed service (AWS RDS, DigitalOcean Managed Databases) or self-hosted

### 10.2 Deployment Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                      CDN (Cloudflare/CloudFront)             │
│                  Static Assets (Frontend)                    │
└─────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────┐
│                   Frontend Hosting (Vercel)                  │
│              React SPA (Multiple Edge Locations)             │
└─────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────┐
│                    Load Balancer (Nginx/AWS ALB)             │
│              Route to Backend Instances                      │
└─────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────┐
│              Backend Instances (Docker Containers)           │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐                  │
│  │ Express  │  │ Express  │  │ Express  │                  │
│  │ Server 1 │  │ Server 2 │  │ Server 3 │                  │
│  └──────────┘  └──────────┘  └──────────┘                  │
└─────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────┐
│              Database Layer                                  │
│  ┌──────────────┐         ┌──────────────┐                 │
│  │  MySQL       │         │  Supabase    │                 │
│  │  (Primary)   │         │  PostgreSQL  │                 │
│  └──────────────┘         └──────────────┘                 │
│  ┌──────────────┐                                          │
│  │  MySQL       │                                          │
│  │  (Read       │                                          │
│  │   Replica)   │                                          │
│  └──────────────┘                                          │
└─────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────┐
│              ML Service (Supabase Edge Functions)            │
│              Auto-scaling Serverless Functions               │
└─────────────────────────────────────────────────────────────┘
```

### 10.3 Environment Configuration

#### **10.3.1 Production Environment**
```
Frontend:
  - NODE_ENV=production
  - VITE_SUPABASE_URL=https://xxx.supabase.co
  - VITE_SUPABASE_ANON_KEY=xxx

Backend:
  - NODE_ENV=production
  - DB_HOST=mysql.production.com
  - DB_USER=app_user
  - DB_PASSWORD=xxx (from secrets)
  - JWT_SECRET=xxx (from secrets)
  - PORT=5000

ML Service:
  - Managed by Supabase
  - Environment variables in Supabase dashboard
```

#### **10.3.2 Development Environment**
```
Frontend:
  - NODE_ENV=development
  - VITE_SUPABASE_URL=http://localhost:54321
  - VITE_SUPABASE_ANON_KEY=xxx

Backend:
  - NODE_ENV=development
  - DB_HOST=localhost
  - DB_USER=root
  - DB_PASSWORD=xxx
  - JWT_SECRET=dev_secret
  - PORT=5000
```

### 10.4 CI/CD Pipeline (Future)

#### **10.4.1 Pipeline Stages**
1. **Source Control**: Git repository (GitHub/GitLab)
2. **Build**: Run tests, build artifacts
3. **Test**: Unit tests, integration tests
4. **Deploy**: Deploy to staging/production
5. **Verify**: Health checks, smoke tests

#### **10.4.2 Deployment Automation**
- **Trigger**: Git push to main branch
- **Build**: Docker image build
- **Test**: Automated test suite
- **Deploy**: Automated deployment to production
- **Rollback**: Automatic rollback on failure

---

## 11. Technology Stack

### 11.1 Frontend Stack

| Layer | Technology | Version | Purpose |
|-------|-----------|---------|---------|
| Framework | React | 18.3.1 | UI framework |
| Language | TypeScript | 5.5.3 | Type safety |
| Build Tool | Vite | 5.4.2 | Build and dev server |
| Styling | TailwindCSS | 3.4.1 | Utility-first CSS |
| Charts | Recharts | 3.2.1 | Data visualization |
| Icons | Lucide React | 0.344.0 | Icon library |
| Database Client | Supabase JS | 2.57.4 | Database client |
| Real-time | Socket.io Client | 4.8.1 | WebSocket client |

### 11.2 Backend Stack

| Layer | Technology | Version | Purpose |
|-------|-----------|---------|---------|
| Runtime | Node.js | 18+ | JavaScript runtime |
| Framework | Express.js | 4.18.2 | Web framework |
| Database | MySQL2 | 3.6.0 | MySQL driver |
| Authentication | JWT | 9.0.2 | Token authentication |
| Hashing | bcrypt | 5.1.1 | Password hashing |
| WebSocket | Socket.io | 4.8.1 | Real-time communication |
| CORS | cors | 2.8.5 | CORS middleware |

### 11.3 ML Service Stack

| Layer | Technology | Version | Purpose |
|-------|-----------|---------|---------|
| Runtime | Deno | Latest | Edge runtime |
| Language | TypeScript | Latest | Type-safe ML code |
| Platform | Supabase Edge Functions | - | Serverless platform |

### 11.4 Database Stack

| Service | Technology | Version | Purpose |
|---------|-----------|---------|---------|
| Primary DB | PostgreSQL | 15+ | Supabase database |
| Backend DB | MySQL | 8.0+ | Backend storage |

### 11.5 Infrastructure Stack

| Service | Technology | Purpose |
|---------|-----------|---------|
| Hosting (Frontend) | Vercel/Netlify | Frontend hosting |
| Hosting (Backend) | AWS/DigitalOcean | Backend hosting |
| Containerization | Docker | Application containerization |
| Version Control | Git | Source code management |
| CI/CD | GitHub Actions (future) | Continuous integration |

---

## 12. System Interfaces

### 12.1 External Interfaces

#### **12.1.1 Supabase API**
- **Purpose**: Database operations, authentication, real-time subscriptions
- **Protocol**: HTTP/REST, WebSocket
- **Authentication**: API keys, JWT tokens

#### **12.1.2 Payment Processors (Future)**
- **Interfaces**: Stripe, PayPal, Square APIs
- **Purpose**: Transaction processing, fraud prevention integration
- **Protocol**: HTTP/REST

### 12.2 Internal Interfaces

#### **12.2.1 Frontend-Backend Interface**
- **Protocol**: HTTP/REST, WebSocket
- **Format**: JSON
- **Authentication**: JWT tokens

#### **12.2.2 Frontend-ML Service Interface**
- **Protocol**: HTTP/REST (Supabase Edge Function)
- **Format**: JSON
- **Authentication**: Supabase anon key

#### **12.2.3 Backend-Database Interface**
- **Protocol**: MySQL protocol
- **Connection**: Connection pooling
- **Authentication**: Database credentials

### 12.3 Data Exchange Formats

#### **12.3.1 Transaction Format**
```json
{
  "transaction_id": "TXN123456",
  "user_id": "user_123",
  "amount": 1500.00,
  "merchant_name": "Amazon",
  "merchant_category": "electronics",
  "location": "New York",
  "card_last4": "1234",
  "timestamp": "2024-01-15T10:30:00Z"
}
```

#### **12.3.2 ML Prediction Request Format**
```json
{
  "transaction": {
    "amount": 1500,
    "merchant_category": "electronics",
    "location": "New York",
    "card_last4": "1234",
    "user_id": "user_123"
  },
  "model_type": "ensemble"
}
```

#### **12.3.3 ML Prediction Response Format**
```json
{
  "success": true,
  "prediction": {
    "is_fraud": false,
    "fraud_probability": 0.23,
    "risk_score": 23,
    "model_used": "Ensemble (All Models)",
    "confidence": 0.54,
    "features_used": ["amount", "hour_unusual", "category_risk", ...]
  },
  "timestamp": "2024-01-15T10:30:00Z"
}
```

---

## Summary

The **FRAUD SHIELD PRO** system design follows modern software architecture principles with:

✅ **Layered Architecture**: Clear separation of concerns across frontend, backend, ML service, and data layers
✅ **Microservices Pattern**: Independent services for scalability and maintainability
✅ **Event-Driven Design**: Real-time capabilities with WebSocket and subscriptions
✅ **Serverless ML**: Cost-effective, auto-scaling ML inference
✅ **Security-First**: Comprehensive authentication, authorization, and data protection
✅ **Scalable Design**: Horizontal scaling support, caching strategies, performance optimization
✅ **Database Strategy**: Dual database approach for optimal performance and features

The system is designed to handle:
- **10,000+ transactions/day**
- **100+ concurrent users**
- **< 100ms ML prediction latency**
- **99.5%+ uptime**
- **Real-time fraud detection**

This architecture provides a solid foundation for production deployment and future enhancements.

---

**Document Status**: Complete
**Last Updated**: 2024
**Version**: 1.0


