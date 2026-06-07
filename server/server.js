const express = require("express");
const mysql = require("mysql2/promise");
const cors = require("cors");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { Server } = require("socket.io");
const http = require("http");

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "http://localhost:3000",
    methods: ["GET", "POST"]
  }
});

app.use(cors());
app.use(express.json());

const JWT_SECRET = "fraud-shield-secret-key-2024";

// MySQL connection pool
const DB_CONFIG = {
  host: 'localhost',
  user: 'root',
  password: '1234',  // Change if you set a password
  database: 'fraudshield',
  port: 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
};

let pool;

// Initialize database
async function initDatabase() {
  try {
    pool = mysql.createPool(DB_CONFIG);
    const connection = await pool.getConnection();
    console.log('✅ MySQL Database Connected Successfully');
    connection.release();
    
    // Create users table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id VARCHAR(50) PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        fullName VARCHAR(255) NOT NULL,
        role ENUM('admin', 'user') DEFAULT 'user',
        isActive BOOLEAN DEFAULT TRUE,
        lastLogin DATETIME,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_email (email),
        INDEX idx_role (role)
      )
    `);
    console.log('✅ Users table ready');

    // Create sessions table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS sessions (
        id VARCHAR(50) PRIMARY KEY,
        userId VARCHAR(50) NOT NULL,
        token TEXT NOT NULL,
        expiresAt DATETIME NOT NULL,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_userId (userId),
        INDEX idx_expiresAt (expiresAt)
      )
    `);
    console.log('✅ Sessions table ready');

    // Create alerts table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS alerts (
        id VARCHAR(50) PRIMARY KEY,
        transactionId VARCHAR(50) NOT NULL,
        userId VARCHAR(50),
        alertType ENUM('high_risk', 'medium_risk', 'unusual_activity', 'location_mismatch') NOT NULL,
        message TEXT NOT NULL,
        status ENUM('pending', 'acknowledged', 'resolved', 'dismissed') DEFAULT 'pending',
        acknowledgedBy VARCHAR(50),
        acknowledgedAt DATETIME,
        resolvedAt DATETIME,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_transactionId (transactionId),
        INDEX idx_userId (userId),
        INDEX idx_status (status)
      )
    `);
    console.log('✅ Alerts table ready');

    // Create feedback table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS feedback (
        id VARCHAR(50) PRIMARY KEY,
        transactionId VARCHAR(50) NOT NULL,
        reviewedBy VARCHAR(50) NOT NULL,
        actualLabel ENUM('fraud', 'legitimate') NOT NULL,
        predictedLabel ENUM('fraud', 'legitimate') NOT NULL,
        confidence DECIMAL(5,2),
        notes TEXT,
        usedForTraining BOOLEAN DEFAULT FALSE,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (transactionId) REFERENCES transactions(id) ON DELETE CASCADE,
        INDEX idx_transactionId (transactionId),
        INDEX idx_usedForTraining (usedForTraining)
      )
    `);
    console.log('✅ Feedback table ready');

    // Create transactions table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS transactions (
        id VARCHAR(50) PRIMARY KEY,
        userId VARCHAR(50),
        amount DECIMAL(10,2),
        merchantName VARCHAR(255),
        merchantCategory VARCHAR(100),
        location VARCHAR(255),
        cardLast4 VARCHAR(4),
        timestamp DATETIME,
        riskScore INT,
        status VARCHAR(50),
        riskLevel VARCHAR(50),
        processedAt DATETIME,
        processingTime INT,
        investigatorNotes TEXT,
        reviewedAt DATETIME,
        reviewedBy VARCHAR(100),
        mlScore INT,
        modelVersion VARCHAR(50),
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_userId (userId),
        INDEX idx_status (status),
        INDEX idx_riskScore (riskScore),
        INDEX idx_timestamp (timestamp)
      )
    `);
    console.log('✅ Transactions table ready');

    // Create audit_logs table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS audit_logs (
        id VARCHAR(50) PRIMARY KEY,
        userId VARCHAR(50) NOT NULL,
        action VARCHAR(255) NOT NULL,
        entityType VARCHAR(50),
        entityId VARCHAR(50),
        details TEXT,
        ipAddress VARCHAR(45),
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_userId (userId),
        INDEX idx_action (action),
        INDEX idx_createdAt (createdAt)
      )
    `);
    console.log('✅ Audit logs table ready');

    // Create default admin user if not exists
    const [existingAdmin] = await pool.query(
      'SELECT id FROM users WHERE email = ?',
      ['admin@fraudshield.com']
    );

    if (existingAdmin.length === 0) {
      const hashedPassword = await bcrypt.hash('Admin@123', 10);
      await pool.query(
        'INSERT INTO users (id, email, password, fullName, role) VALUES (?, ?, ?, ?, ?)',
        ['admin_001', 'admin@fraudshield.com', hashedPassword, 'System Administrator', 'admin']
      );
      console.log('✅ Default admin user created (admin@fraudshield.com / Admin@123)');
    }
  } catch (error) {
    console.error('❌ Database connection failed:', error);
    process.exit(1);
  }
}

// WebSocket connection handling
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);

  socket.on('authenticate', async (token) => {
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      socket.userId = decoded.userId;
      socket.join(`user_${decoded.userId}`);
      console.log(`User ${decoded.userId} authenticated on socket ${socket.id}`);
    } catch (error) {
      console.error('Socket authentication failed:', error);
    }
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

// Authentication Middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, JWT_SECRET, async (err, decoded) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }

    try {
      const [sessions] = await pool.query(
        'SELECT * FROM sessions WHERE userId = ? AND token = ? AND expiresAt > NOW()',
        [decoded.userId, token]
      );

      if (sessions.length === 0) {
        return res.status(403).json({ error: 'Session expired or invalid' });
      }

      req.user = decoded;
      next();
    } catch (error) {
      return res.status(500).json({ error: 'Authentication failed' });
    }
  });
};

// Role-based authorization middleware
const requireRole = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
    next();
  };
};

// Audit logging helper
const logAudit = async (userId, action, entityType, entityId, details, ipAddress) => {
  try {
    const logId = 'LOG' + Date.now() + Math.random().toString(36).substring(2, 11);
    await pool.query(
      'INSERT INTO audit_logs (id, userId, action, entityType, entityId, details, ipAddress) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [logId, userId, action, entityType, entityId, JSON.stringify(details), ipAddress]
    );
  } catch (error) {
    console.error('Audit logging failed:', error);
  }
};

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "connected", database: "fraudshield" });
});

// Get transaction count
app.get("/api/transactions/count", async (req, res) => {
  try {
    const [[result]] = await pool.query('SELECT COUNT(*) as count FROM transactions');
    res.json({ success: true, count: result.count });
  } catch (err) {
    console.error('❌ Count fetch failed:', err);
    res.status(500).json({ error: "Count fetch failed" });
  }
});

// Get fraud analysis data
app.get("/api/analytics/fraud-analysis", async (req, res) => {
  try {
    const [[stats]] = await pool.query(`
      SELECT
        COUNT(*) as total,
        SUM(CASE WHEN riskScore >= 70 THEN 1 ELSE 0 END) as highRisk,
        SUM(CASE WHEN riskScore >= 50 AND riskScore < 70 THEN 1 ELSE 0 END) as mediumRisk,
        SUM(CASE WHEN riskScore < 50 THEN 1 ELSE 0 END) as lowRisk,
        AVG(riskScore) as avgRiskScore
      FROM transactions
    `);

    res.json({
      success: true,
      data: stats
    });
  } catch (err) {
    console.error('❌ Analysis fetch failed:', err);
    res.status(500).json({ error: "Analysis fetch failed" });
  }
});

// Get live analytics (real-time aggregated data)
app.get("/api/analysis/live", async (req, res) => {
  try {
    const [transactions] = await pool.query(`
      SELECT
        status,
        riskScore,
        amount,
        merchantCategory,
        location,
        timestamp,
        DATE(timestamp) as txnDate
      FROM transactions
      ORDER BY timestamp DESC
      LIMIT 500
    `);

    const total = transactions.length;
    const fraudulent = transactions.filter(t => t.status === 'Flagged' || t.status === 'Declined').length;
    const suspicious = transactions.filter(t => t.status === 'Review').length;
    const safe = transactions.filter(t => t.status === 'Safe').length;

    // Fraud by merchant category
    const merchantStats = {};
    transactions.forEach(t => {
      if (!merchantStats[t.merchantCategory]) {
        merchantStats[t.merchantCategory] = { total: 0, fraudulent: 0 };
      }
      merchantStats[t.merchantCategory].total++;
      if (t.status === 'Flagged' || t.status === 'Declined') {
        merchantStats[t.merchantCategory].fraudulent++;
      }
    });

    // Fraud by location
    const locationStats = {};
    transactions.forEach(t => {
      if (!locationStats[t.location]) {
        locationStats[t.location] = { total: 0, fraudulent: 0 };
      }
      locationStats[t.location].total++;
      if (t.status === 'Flagged' || t.status === 'Declined') {
        locationStats[t.location].fraudulent++;
      }
    });

    // Daily trend
    const dailyTrend = {};
    transactions.forEach(t => {
      const date = t.txnDate;
      if (!dailyTrend[date]) {
        dailyTrend[date] = { date, total: 0, fraudulent: 0, safe: 0 };
      }
      dailyTrend[date].total++;
      if (t.status === 'Flagged' || t.status === 'Declined') {
        dailyTrend[date].fraudulent++;
      } else if (t.status === 'Safe') {
        dailyTrend[date].safe++;
      }
    });

    res.json({
      success: true,
      data: {
        summary: {
          total,
          fraudulent,
          suspicious,
          safe,
          fraudRate: ((fraudulent / total) * 100).toFixed(2)
        },
        merchantStats: Object.entries(merchantStats).map(([category, stats]) => ({
          category,
          ...stats,
          fraudRate: ((stats.fraudulent / stats.total) * 100).toFixed(2)
        })),
        locationStats: Object.entries(locationStats).map(([location, stats]) => ({
          location,
          ...stats,
          fraudRate: ((stats.fraudulent / stats.total) * 100).toFixed(2)
        })),
        dailyTrend: Object.values(dailyTrend).slice(-7)
      }
    });
  } catch (err) {
    console.error('❌ Live analytics fetch failed:', err);
    res.status(500).json({ error: "Live analytics fetch failed" });
  }
});

// Test ML model with transaction data
app.post("/api/model/test", async (req, res) => {
  try {
    const { modelType, transactionId } = req.body;

    // Get test transactions
    let transactions;
    if (transactionId) {
      [transactions] = await pool.query('SELECT * FROM transactions WHERE id = ?', [transactionId]);
    } else {
      [transactions] = await pool.query('SELECT * FROM transactions ORDER BY timestamp DESC LIMIT 100');
    }

    if (transactions.length === 0) {
      return res.status(404).json({ error: 'No transactions found' });
    }

    // Simulate ML model predictions
    const predictions = transactions.map(txn => {
      let predictedRisk = 0;
      const actualStatus = txn.status;

      // Rule-based model
      if (modelType === 'rule-based' || modelType === 'hybrid') {
        if (txn.amount > 5000) predictedRisk += 35;
        if (txn.amount > 10000) predictedRisk += 20;
        if (txn.merchantCategory === 'Online') predictedRisk += 15;
        if (txn.location && txn.location.includes('India')) predictedRisk += 10;
      }

      // ML model (simulated)
      if (modelType === 'ml' || modelType === 'hybrid') {
        predictedRisk += Math.random() * 30;
      }

      predictedRisk = Math.min(100, Math.round(predictedRisk));

      const predictedStatus = predictedRisk >= 70 ? 'Flagged' : predictedRisk >= 50 ? 'Review' : 'Safe';
      const isCorrect =
        (actualStatus === 'Flagged' && predictedStatus === 'Flagged') ||
        (actualStatus === 'Safe' && predictedStatus === 'Safe') ||
        (actualStatus === 'Declined' && predictedStatus === 'Flagged');

      return {
        transactionId: txn.id,
        actualStatus,
        predictedStatus,
        actualRisk: txn.riskScore,
        predictedRisk,
        isCorrect
      };
    });

    // Calculate metrics
    const truePositives = predictions.filter(p => p.actualStatus === 'Flagged' && p.predictedStatus === 'Flagged').length;
    const falsePositives = predictions.filter(p => p.actualStatus === 'Safe' && p.predictedStatus === 'Flagged').length;
    const trueNegatives = predictions.filter(p => p.actualStatus === 'Safe' && p.predictedStatus === 'Safe').length;
    const falseNegatives = predictions.filter(p => p.actualStatus === 'Flagged' && p.predictedStatus === 'Safe').length;

    const accuracy = ((truePositives + trueNegatives) / predictions.length * 100).toFixed(2);
    const precision = truePositives + falsePositives > 0 ? ((truePositives / (truePositives + falsePositives)) * 100).toFixed(2) : 0;
    const recall = truePositives + falseNegatives > 0 ? ((truePositives / (truePositives + falseNegatives)) * 100).toFixed(2) : 0;
    const f1Score = precision > 0 && recall > 0 ? (2 * (precision * recall) / (parseFloat(precision) + parseFloat(recall))).toFixed(2) : 0;

    res.json({
      success: true,
      modelType,
      metrics: {
        accuracy: parseFloat(accuracy),
        precision: parseFloat(precision),
        recall: parseFloat(recall),
        f1Score: parseFloat(f1Score),
        confusionMatrix: {
          truePositives,
          falsePositives,
          trueNegatives,
          falseNegatives
        }
      },
      predictions: predictions.slice(0, 10),
      totalTested: predictions.length
    });
  } catch (err) {
    console.error('❌ Model test failed:', err);
    res.status(500).json({ error: "Model test failed" });
  }
});

// Get live transactions stream
app.get("/api/transactions/live", async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 20;
    const [transactions] = await pool.query(
      'SELECT * FROM transactions ORDER BY timestamp DESC LIMIT ?',
      [limit]
    );
    res.json({ success: true, data: transactions });
  } catch (err) {
    console.error('❌ Live transactions fetch failed:', err);
    res.status(500).json({ error: "Live transactions fetch failed" });
  }
});

// Manual transaction verification
app.post("/api/transactions/:id/verify", async (req, res) => {
  try {
    const { id } = req.params;
    const { verifiedStatus, verifierNotes, verifiedBy } = req.body;

    await pool.query(
      `UPDATE transactions
       SET status = ?,
           investigatorNotes = ?,
           reviewedBy = ?,
           reviewedAt = NOW()
       WHERE id = ?`,
      [verifiedStatus, verifierNotes, verifiedBy, id]
    );

    await logAudit(verifiedBy || 'SYSTEM', 'TRANSACTION_VERIFIED', 'transaction', id, {
      verifiedStatus,
      verifierNotes
    }, req.ip);

    res.json({ success: true, message: 'Transaction verified successfully' });
  } catch (err) {
    console.error('❌ Transaction verification failed:', err);
    res.status(500).json({ error: "Transaction verification failed" });
  }
});

// ===== AUTHENTICATION ENDPOINTS =====

// Register new user
app.post("/api/auth/register", async (req, res) => {
  try {
    const { email, password, fullName, role = 'user' } = req.body;

    if (!email || !password || !fullName) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.status(400).json({ error: 'Email already registered' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const userId = 'USR' + Date.now() + Math.random().toString(36).substring(2, 11);

    await pool.query(
      'INSERT INTO users (id, email, password, fullName, role) VALUES (?, ?, ?, ?, ?)',
      [userId, email, hashedPassword, fullName, role]
    );

    await logAudit(userId, 'USER_REGISTERED', 'user', userId, { email, fullName }, req.ip);

    res.json({ success: true, message: 'User registered successfully', userId });
  } catch (error) {
    console.error('Registration failed:', error);
    res.status(500).json({ error: 'Registration failed' });
  }
});

// Login
app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }

    const [users] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);

    if (users.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = users[0];

    if (!user.isActive) {
      return res.status(403).json({ error: 'Account is deactivated' });
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { userId: user.id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    const sessionId = 'SES' + Date.now() + Math.random().toString(36).substring(2, 11);
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    await pool.query(
      'INSERT INTO sessions (id, userId, token, expiresAt) VALUES (?, ?, ?, ?)',
      [sessionId, user.id, token, expiresAt]
    );

    await pool.query('UPDATE users SET lastLogin = NOW() WHERE id = ?', [user.id]);

    await logAudit(user.id, 'USER_LOGIN', 'user', user.id, { email }, req.ip);

    res.json({
      success: true,
      token,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role
      }
    });
  } catch (error) {
    console.error('Login failed:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

// Logout
app.post("/api/auth/logout", authenticateToken, async (req, res) => {
  try {
    const token = req.headers['authorization'].split(' ')[1];
    await pool.query('DELETE FROM sessions WHERE token = ?', [token]);
    await logAudit(req.user.userId, 'USER_LOGOUT', 'user', req.user.userId, {}, req.ip);
    res.json({ success: true, message: 'Logged out successfully' });
  } catch (error) {
    console.error('Logout failed:', error);
    res.status(500).json({ error: 'Logout failed' });
  }
});

// Get current user
app.get("/api/auth/me", authenticateToken, async (req, res) => {
  try {
    const [users] = await pool.query(
      'SELECT id, email, fullName, role, lastLogin, createdAt FROM users WHERE id = ?',
      [req.user.userId]
    );

    if (users.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ success: true, user: users[0] });
  } catch (error) {
    console.error('Failed to fetch user:', error);
    res.status(500).json({ error: 'Failed to fetch user data' });
  }
});

// ===== USER MANAGEMENT ENDPOINTS (Admin Only) =====

// Get all users (Admin)
app.get("/api/users", authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const [users] = await pool.query(
      'SELECT id, email, fullName, role, isActive, lastLogin, createdAt FROM users ORDER BY createdAt DESC'
    );
    res.json({ success: true, users });
  } catch (error) {
    console.error('Failed to fetch users:', error);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// Update user (Admin)
app.put("/api/users/:id", authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const { id } = req.params;
    const { fullName, role, isActive } = req.body;

    await pool.query(
      'UPDATE users SET fullName = ?, role = ?, isActive = ? WHERE id = ?',
      [fullName, role, isActive, id]
    );

    await logAudit(req.user.userId, 'USER_UPDATED', 'user', id, { fullName, role, isActive }, req.ip);

    res.json({ success: true, message: 'User updated successfully' });
  } catch (error) {
    console.error('Failed to update user:', error);
    res.status(500).json({ error: 'Failed to update user' });
  }
});

// Delete user (Admin)
app.delete("/api/users/:id", authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const { id } = req.params;

    if (id === req.user.userId) {
      return res.status(400).json({ error: 'Cannot delete your own account' });
    }

    await pool.query('DELETE FROM users WHERE id = ?', [id]);
    await logAudit(req.user.userId, 'USER_DELETED', 'user', id, {}, req.ip);

    res.json({ success: true, message: 'User deleted successfully' });
  } catch (error) {
    console.error('Failed to delete user:', error);
    res.status(500).json({ error: 'Failed to delete user' });
  }
});

// ===== TRANSACTION ENDPOINTS =====

// Insert transaction
app.post("/api/transactions", async (req, res) => {
  try {
    const txn = req.body;
    await pool.query(
      `INSERT INTO transactions
       (id, userId, amount, merchantName, merchantCategory, location, cardLast4, timestamp, riskScore, status, riskLevel, processedAt, processingTime, mlScore, modelVersion)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        txn.id, txn.userId, txn.amount, txn.merchantName, txn.merchantCategory,
        txn.location, txn.cardLast4, txn.timestamp, txn.riskScore, txn.status,
        txn.riskLevel, txn.processedAt, txn.processingTime,
        txn.mlPrediction?.mlScore || null, txn.mlPrediction?.modelVersion || null
      ]
    );
    console.log(`✅ Transaction inserted: ${txn.id}`);

    // Create alert if high risk
    if (txn.riskScore >= 70) {
      const alertId = 'ALT' + Date.now() + Math.random().toString(36).substring(2, 11);
      const alertType = txn.riskScore >= 80 ? 'high_risk' : 'medium_risk';
      const message = `High-risk transaction detected: ₹${txn.amount} at ${txn.merchantName}`;

      await pool.query(
        'INSERT INTO alerts (id, transactionId, userId, alertType, message) VALUES (?, ?, ?, ?, ?)',
        [alertId, txn.id, txn.userId, alertType, message]
      );

      // Emit real-time alert via WebSocket
      io.emit('fraud_alert', {
        id: alertId,
        transactionId: txn.id,
        userId: txn.userId,
        alertType,
        message,
        transaction: txn,
        timestamp: new Date()
      });

      console.log(`🚨 Alert created for transaction: ${txn.id}`);
    }

    res.json({ success: true });
  } catch (err) {
    console.error('❌ Insert failed:', err);
    res.status(500).json({ error: "Insert failed" });
  }
});

// Update transaction (Admin Review)
app.put("/api/transactions/:id", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { status, notes } = req.body;
    await pool.query(
      "UPDATE transactions SET status = ?, investigatorNotes = ?, reviewedAt = NOW(), reviewedBy = ? WHERE id = ?",
      [status, notes, req.user.userId, id]
    );

    await logAudit(req.user.userId, 'TRANSACTION_REVIEWED', 'transaction', id, { status, notes }, req.ip);

    console.log(`✅ Transaction updated: ${id}`);
    res.json({ success: true });
  } catch (err) {
    console.error('❌ Update failed:', err);
    res.status(500).json({ error: "Update failed" });
  }
});

// Bulk update transactions (Admin)
app.post("/api/transactions/bulk-update", authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const { transactionIds, status, notes } = req.body;

    if (!Array.isArray(transactionIds) || transactionIds.length === 0) {
      return res.status(400).json({ error: 'Transaction IDs array required' });
    }

    const placeholders = transactionIds.map(() => '?').join(',');
    await pool.query(
      `UPDATE transactions SET status = ?, investigatorNotes = ?, reviewedAt = NOW(), reviewedBy = ? WHERE id IN (${placeholders})`,
      [status, notes, req.user.userId, ...transactionIds]
    );

    await logAudit(req.user.userId, 'BULK_TRANSACTION_UPDATE', 'transaction', null, { count: transactionIds.length, status }, req.ip);

    res.json({ success: true, updatedCount: transactionIds.length });
  } catch (err) {
    console.error('❌ Bulk update failed:', err);
    res.status(500).json({ error: "Bulk update failed" });
  }
});

// Fetch transactions (with filtering)
app.get("/api/transactions", authenticateToken, async (req, res) => {
  try {
    const { limit = 50, status, userId, minRisk, maxRisk, startDate, endDate } = req.query;
    let query = "SELECT * FROM transactions WHERE 1=1";
    const params = [];

    // Role-based filtering
    if (req.user.role === 'user') {
      query += " AND userId = ?";
      params.push(req.user.userId);
    } else if (userId) {
      query += " AND userId = ?";
      params.push(userId);
    }

    if (status) {
      query += " AND status = ?";
      params.push(status);
    }

    if (minRisk) {
      query += " AND riskScore >= ?";
      params.push(parseInt(minRisk));
    }

    if (maxRisk) {
      query += " AND riskScore <= ?";
      params.push(parseInt(maxRisk));
    }

    if (startDate) {
      query += " AND timestamp >= ?";
      params.push(startDate);
    }

    if (endDate) {
      query += " AND timestamp <= ?";
      params.push(endDate);
    }

    query += " ORDER BY timestamp DESC LIMIT ?";
    params.push(parseInt(limit));

    const [rows] = await pool.query(query, params);
    console.log(`✅ Fetched ${rows.length} transactions`);
    res.json(rows);
  } catch (err) {
    console.error('❌ Fetch failed:', err);
    res.status(500).json({ error: "Fetch failed" });
  }
});

// Get analytics dashboard data (Admin)
app.get("/api/analytics/dashboard", authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const [[totalStats]] = await pool.query(`
      SELECT
        COUNT(*) as totalTransactions,
        SUM(CASE WHEN status = 'Flagged' OR status = 'Review' THEN 1 ELSE 0 END) as flaggedCount,
        SUM(CASE WHEN status = 'Declined' THEN 1 ELSE 0 END) as declinedCount,
        SUM(CASE WHEN status = 'Flagged' AND riskLevel = 'Critical' THEN amount ELSE 0 END) as fraudPrevented,
        AVG(processingTime) as avgProcessingTime
      FROM transactions
    `);

    const [riskDistribution] = await pool.query(`
      SELECT riskLevel, COUNT(*) as count
      FROM transactions
      GROUP BY riskLevel
    `);

    const [statusDistribution] = await pool.query(`
      SELECT status, COUNT(*) as count
      FROM transactions
      GROUP BY status
    `);

    const [merchantStats] = await pool.query(`
      SELECT merchantName, COUNT(*) as transactionCount, SUM(CASE WHEN status = 'Flagged' THEN 1 ELSE 0 END) as fraudCount
      FROM transactions
      GROUP BY merchantName
      ORDER BY fraudCount DESC
      LIMIT 10
    `);

    const [locationStats] = await pool.query(`
      SELECT location, COUNT(*) as transactionCount, SUM(CASE WHEN status = 'Flagged' THEN 1 ELSE 0 END) as fraudCount
      FROM transactions
      GROUP BY location
      ORDER BY fraudCount DESC
      LIMIT 10
    `);

    const [dailyTrend] = await pool.query(`
      SELECT DATE(timestamp) as date,
        COUNT(*) as total,
        SUM(CASE WHEN status = 'Flagged' THEN 1 ELSE 0 END) as fraudCount
      FROM transactions
      WHERE timestamp >= DATE_SUB(NOW(), INTERVAL 30 DAY)
      GROUP BY DATE(timestamp)
      ORDER BY date DESC
    `);

    res.json({
      success: true,
      data: {
        totalStats,
        riskDistribution,
        statusDistribution,
        merchantStats,
        locationStats,
        dailyTrend
      }
    });
  } catch (err) {
    console.error('❌ Analytics fetch failed:', err);
    res.status(500).json({ error: "Analytics fetch failed" });
  }
});

// ===== ALERT ENDPOINTS =====

// Get alerts
app.get("/api/alerts", authenticateToken, async (req, res) => {
  try {
    const { status, limit = 50 } = req.query;
    let query = "SELECT * FROM alerts WHERE 1=1";
    const params = [];

    if (req.user.role === 'user') {
      query += " AND userId = ?";
      params.push(req.user.userId);
    }

    if (status) {
      query += " AND status = ?";
      params.push(status);
    }

    query += " ORDER BY createdAt DESC LIMIT ?";
    params.push(parseInt(limit));

    const [alerts] = await pool.query(query, params);
    res.json({ success: true, alerts });
  } catch (err) {
    console.error('❌ Alerts fetch failed:', err);
    res.status(500).json({ error: "Alerts fetch failed" });
  }
});

// Acknowledge alert
app.put("/api/alerts/:id/acknowledge", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query(
      "UPDATE alerts SET status = 'acknowledged', acknowledgedBy = ?, acknowledgedAt = NOW() WHERE id = ?",
      [req.user.userId, id]
    );
    res.json({ success: true });
  } catch (err) {
    console.error('❌ Alert acknowledge failed:', err);
    res.status(500).json({ error: "Alert acknowledge failed" });
  }
});

// Resolve alert
app.put("/api/alerts/:id/resolve", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query(
      "UPDATE alerts SET status = 'resolved', resolvedAt = NOW() WHERE id = ?",
      [id]
    );
    res.json({ success: true });
  } catch (err) {
    console.error('❌ Alert resolve failed:', err);
    res.status(500).json({ error: "Alert resolve failed" });
  }
});

// ===== FEEDBACK ENDPOINTS =====

// Submit feedback
app.post("/api/feedback", authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const { transactionId, actualLabel, predictedLabel, confidence, notes } = req.body;
    const feedbackId = 'FDB' + Date.now() + Math.random().toString(36).substring(2, 11);

    await pool.query(
      'INSERT INTO feedback (id, transactionId, reviewedBy, actualLabel, predictedLabel, confidence, notes) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [feedbackId, transactionId, req.user.userId, actualLabel, predictedLabel, confidence, notes]
    );

    await logAudit(req.user.userId, 'FEEDBACK_SUBMITTED', 'feedback', feedbackId, { transactionId, actualLabel }, req.ip);

    res.json({ success: true, feedbackId });
  } catch (err) {
    console.error('❌ Feedback submission failed:', err);
    res.status(500).json({ error: "Feedback submission failed" });
  }
});

// Get feedback for training
app.get("/api/feedback/training", authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const [feedback] = await pool.query(`
      SELECT f.*, t.*
      FROM feedback f
      JOIN transactions t ON f.transactionId = t.id
      WHERE f.usedForTraining = FALSE
      ORDER BY f.createdAt DESC
    `);
    res.json({ success: true, feedback });
  } catch (err) {
    console.error('❌ Training feedback fetch failed:', err);
    res.status(500).json({ error: "Training feedback fetch failed" });
  }
});

// ===== EXPORT ENDPOINTS =====

// Export transactions to CSV
app.get("/api/export/transactions", async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    let query = "SELECT * FROM transactions WHERE 1=1";
    const params = [];

    if (startDate) {
      query += " AND timestamp >= ?";
      params.push(startDate);
    }

    if (endDate) {
      query += " AND timestamp <= ?";
      params.push(endDate);
    }

    query += " ORDER BY timestamp DESC";

    const [transactions] = await pool.query(query, params);

    let csv = 'Transaction ID,User ID,Amount,Merchant,Category,Location,Card,Timestamp,Risk Score,Status,Risk Level,Reviewed By\n';
    transactions.forEach(txn => {
      csv += `${txn.id},${txn.userId},${txn.amount},${txn.merchantName},${txn.merchantCategory},${txn.location},${txn.cardLast4},${txn.timestamp},${txn.riskScore},${txn.status},${txn.riskLevel},${txn.reviewedBy || 'N/A'}\n`;
    });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=transactions_${Date.now()}.csv`);
    res.send(csv);

    await logAudit('SYSTEM', 'EXPORT_TRANSACTIONS', 'transaction', null, { count: transactions.length }, req.ip);
  } catch (err) {
    console.error('❌ Export failed:', err);
    res.status(500).json({ error: "Export failed" });
  }
});

// Export PDF report
app.get("/api/export/pdf", async (req, res) => {
  try {
    const PDFDocument = require('pdfkit');
    const doc = new PDFDocument();

    // Get dashboard data
    const [[stats]] = await pool.query(`
      SELECT
        COUNT(*) as total,
        SUM(CASE WHEN status = 'Flagged' OR status = 'Declined' THEN 1 ELSE 0 END) as fraudulent,
        SUM(CASE WHEN status = 'Review' THEN 1 ELSE 0 END) as suspicious,
        SUM(CASE WHEN status = 'Safe' THEN 1 ELSE 0 END) as safe,
        AVG(riskScore) as avgRiskScore
      FROM transactions
    `);

    const [transactions] = await pool.query('SELECT * FROM transactions ORDER BY timestamp DESC LIMIT 20');

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=fraud_report_${Date.now()}.pdf`);

    doc.pipe(res);

    // Title
    doc.fontSize(20).text('Fraud Detection Dashboard Report', { align: 'center' });
    doc.moveDown();
    doc.fontSize(10).text(`Generated: ${new Date().toLocaleString()}`, { align: 'center' });
    doc.moveDown(2);

    // Summary Statistics
    doc.fontSize(16).text('Summary Statistics', { underline: true });
    doc.moveDown();
    doc.fontSize(12);
    doc.text(`Total Transactions: ${stats.total}`);
    doc.text(`Fraudulent: ${stats.fraudulent} (${((stats.fraudulent / stats.total) * 100).toFixed(2)}%)`);
    doc.text(`Suspicious: ${stats.suspicious} (${((stats.suspicious / stats.total) * 100).toFixed(2)}%)`);
    doc.text(`Safe: ${stats.safe} (${((stats.safe / stats.total) * 100).toFixed(2)}%)`);
    doc.text(`Average Risk Score: ${stats.avgRiskScore ? stats.avgRiskScore.toFixed(2) : 'N/A'}`);
    doc.moveDown(2);

    // Recent Transactions
    doc.fontSize(16).text('Recent Transactions (Last 20)', { underline: true });
    doc.moveDown();
    doc.fontSize(10);

    transactions.slice(0, 20).forEach((txn, idx) => {
      doc.text(`${idx + 1}. ${txn.id} - $${txn.amount} - ${txn.status} (Risk: ${txn.riskScore})`);
    });

    doc.end();

    await logAudit('SYSTEM', 'EXPORT_PDF', 'report', null, { transactionCount: transactions.length }, req.ip);
  } catch (err) {
    console.error('❌ PDF export failed:', err);
    res.status(500).json({ error: "PDF export failed" });
  }
});

// Get audit logs (Admin)
app.get("/api/audit-logs", authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const { limit = 100 } = req.query;
    const [logs] = await pool.query(
      "SELECT * FROM audit_logs ORDER BY createdAt DESC LIMIT ?",
      [parseInt(limit)]
    );
    res.json({ success: true, logs });
  } catch (err) {
    console.error('❌ Audit logs fetch failed:', err);
    res.status(500).json({ error: "Audit logs fetch failed" });
  }
});

// Start server
const PORT = 5000;
initDatabase().then(() => {
  server.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
    console.log(`📊 API endpoints ready`);
    console.log(`⚡ WebSocket server ready`);
  });
});