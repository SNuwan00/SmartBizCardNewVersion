const express = require('express');
const multer = require('multer');
const mysql = require('mysql2');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const xss = require('xss');
const validator = require('validator');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// Load environment variables based on NODE_ENV
const envFile = process.env.NODE_ENV === 'production' ? '.env.production' : '.env';
dotenv.config({ path: envFile });

const app = express();

// JWT Secret (add this to your .env file)
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-this-in-production';

// Security middleware
app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false,
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 50,
  message: 'Too many requests from this IP, please try again later.'
});

// Auth rate limiting (stricter)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Too many authentication attempts from this IP, please try again later.'
});

app.use(limiter);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// CORS configuration
const corsOptions = {
  origin: [
    process.env.FRONTEND_URL || 'http://localhost:5173',
    'https://qrhub.csbodima.lk'
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  exposedHeaders: ['Content-Length', 'X-Foo', 'X-Bar']
};

app.use(cors(corsOptions));

// Database connection with multipleStatements enabled
const db = mysql.createConnection({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'landing_pages_db',
  charset: 'utf8mb4',
  acquireTimeout: 60000,
  timeout: 60000,
  reconnect: true,
  multipleStatements: true
});

// Connect to database
db.connect((err) => {
  if (err) {
    console.error('MySQL connection failed:', err);
    console.error('MySQL error:', err);
    process.exit(1);
  } else {
    console.log('MySQL Connected successfully');
    // Initialize database tables
    initializeTables();
  }
});

// Function to initialize database tables
const initializeTables = () => {
  // Create tables in the correct order (users first, then auth, then landings)
  const createTablesScript = `
    -- Create users table (without password)
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      email VARCHAR(255) UNIQUE NOT NULL,
      full_name VARCHAR(255) NOT NULL,
      phone_number VARCHAR(50) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_email (email)
    );

    -- Create user_auth table for passwords
    CREATE TABLE IF NOT EXISTS user_auth (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      email VARCHAR(255) NOT NULL,
      password VARCHAR(255) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      INDEX idx_email (email),
      INDEX idx_user_id (user_id)
    );

    -- Create landings table with foreign key to users
    CREATE TABLE IF NOT EXISTS landings (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      business_name VARCHAR(255),
      logo_path VARCHAR(255),
      user_id INT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      INDEX idx_user_id (user_id),
      INDEX idx_name (name)
    );
  `;

  db.query(createTablesScript, (err) => {
    if (err) {
      console.error('Error creating tables:', err);
    } else {
      console.log('All tables ready');
      console.log('✓ Users table ready');
      console.log('✓ User_auth table ready');
      console.log('✓ Landings table ready');
    }
  });
};

// Function to ensure tables exist before database operations
const ensureTablesExist = () => {
  return new Promise((resolve, reject) => {
    // Execute each table creation separately to avoid syntax issues
    const createUsersTable = `
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        full_name VARCHAR(255) NOT NULL,
        phone_number VARCHAR(50) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_email (email)
      )
    `;

    db.query(createUsersTable, (err) => {
      if (err) {
        console.error('Error creating users table:', err);
        return reject(err);
      }

      const createAuthTable = `
        CREATE TABLE IF NOT EXISTS user_auth (
          id INT AUTO_INCREMENT PRIMARY KEY,
          user_id INT NOT NULL,
          email VARCHAR(255) NOT NULL,
          password VARCHAR(255) NOT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          INDEX idx_email (email),
          INDEX idx_user_id (user_id)
        )
      `;

      db.query(createAuthTable, (err) => {
        if (err) {
          console.error('Error creating user_auth table:', err);
          return reject(err);
        }

        const createLandingsTable = `
          CREATE TABLE IF NOT EXISTS landings (
            id INT AUTO_INCREMENT PRIMARY KEY,
            name VARCHAR(255) NOT NULL,
            business_name VARCHAR(255),
            logo_path VARCHAR(255),
            user_id INT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            INDEX idx_user_id (user_id),
            INDEX idx_name (name)
          )
        `;

        db.query(createLandingsTable, (err) => {
          if (err) {
            console.error('Error creating landings table:', err);
            return reject(err);
          }

          // Add foreign key constraints if they don't exist
          const addForeignKeys = `
            ALTER TABLE user_auth 
            ADD CONSTRAINT fk_user_auth_user_id 
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
            
            ALTER TABLE landings 
            ADD CONSTRAINT fk_landings_user_id 
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
          `;

          // Execute foreign key constraints (ignore errors if they already exist)
          db.query(addForeignKeys, (err) => {
            // We ignore foreign key errors as they might already exist
            resolve();
          });
        });
      });
    });
  });
};

// Middleware to authenticate JWT token
const authenticateToken = async (req, res, next) => {
  try {
    // Ensure tables exist before processing
    await ensureTablesExist();
    
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({ error: 'Access token is required' });
    }

    jwt.verify(token, JWT_SECRET, (err, user) => {
      if (err) {
        return res.status(403).json({ error: 'Invalid or expired token' });
      }
      req.user = user;
      next();
    });
  } catch (error) {
    console.error('Authentication error:', error);
    res.status(500).json({ error: 'Authentication failed' });
  }
};

// Utility functions
const isValidEmail = (email) => {
  return validator.isEmail(email);
};

const isValidUrl = (string) => {
  try {
    new URL(string);
    return true;
  } catch (_) {
    return false;
  }
};

const isValidColor = (color) => {
  return /^#[0-9A-F]{6}$/i.test(color);
};

const sanitizeInput = (input) => {
  return xss(input);
};

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = path.join(__dirname, 'logoImage');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: function (req, file, cb) {
    if (!file.mimetype.startsWith('image/')) {
      return cb(new Error('Only image files are allowed!'), false);
    }
    cb(null, true);
  }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Authentication Routes

// Step 1: Register user with basic info
app.post('/api/register', authLimiter, async (req, res) => {
  try {
    // Ensure tables exist
    await ensureTablesExist();
    
    const { email, fullName, phoneNumber } = req.body;

    // Validate input
    if (!email || !fullName || !phoneNumber) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'Invalid email format' });
    }

    // Sanitize input
    const sanitizedEmail = sanitizeInput(email.toLowerCase().trim());
    const sanitizedFullName = sanitizeInput(fullName.trim());
    const sanitizedPhoneNumber = sanitizeInput(phoneNumber.trim());

    // Check if user already exists in users table
    const checkUserQuery = 'SELECT id FROM users WHERE email = ?';
    db.query(checkUserQuery, [sanitizedEmail], (err, results) => {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ error: 'Database error occurred' });
      }

      if (results.length > 0) {
        return res.status(400).json({ error: 'User with this email already exists' });
      }

      // User doesn't exist, proceed to step 2
      res.json({ 
        success: true, 
        message: 'User validation successful. Please proceed with password setup.',
        email: sanitizedEmail,
        fullName: sanitizedFullName,
        phoneNumber: sanitizedPhoneNumber
      });
    });

  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Registration failed' });
  }
});

// Step 2: Complete registration with password
app.post('/api/complete-registration', authLimiter, async (req, res) => {
  try {
    // Ensure tables exist
    await ensureTablesExist();
    
    const { email, fullName, phoneNumber, password } = req.body;

    // Validate input
    if (!email || !fullName || !phoneNumber || !password) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'Invalid email format' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long' });
    }

    // Sanitize input
    const sanitizedEmail = sanitizeInput(email.toLowerCase().trim());
    const sanitizedFullName = sanitizeInput(fullName.trim());
    const sanitizedPhoneNumber = sanitizeInput(phoneNumber.trim());

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Start transaction
    db.beginTransaction((err) => {
      if (err) {
        console.error('Transaction error:', err);
        return res.status(500).json({ error: 'Transaction failed' });
      }

      // Insert user into users table
      const insertUserQuery = 'INSERT INTO users (email, full_name, phone_number) VALUES (?, ?, ?)';
      db.query(insertUserQuery, [sanitizedEmail, sanitizedFullName, sanitizedPhoneNumber], (err, userResults) => {
        if (err) {
          return db.rollback(() => {
            console.error('User insert error:', err);
            if (err.code === 'ER_DUP_ENTRY') {
              return res.status(400).json({ error: 'User with this email already exists' });
            }
            res.status(500).json({ error: 'Failed to create user account' });
          });
        }

        const userId = userResults.insertId;

        // Insert password into user_auth table
        const insertAuthQuery = 'INSERT INTO user_auth (user_id, email, password) VALUES (?, ?, ?)';
        db.query(insertAuthQuery, [userId, sanitizedEmail, hashedPassword], (err, authResults) => {
          if (err) {
            return db.rollback(() => {
              console.error('Auth insert error:', err);
              res.status(500).json({ error: 'Failed to create user authentication' });
            });
          }

          // Commit transaction
          db.commit((err) => {
            if (err) {
              return db.rollback(() => {
                console.error('Commit error:', err);
                res.status(500).json({ error: 'Failed to complete registration' });
              });
            }

            // Generate JWT token
            const token = jwt.sign(
              { 
                id: userId, 
                email: sanitizedEmail,
                fullName: sanitizedFullName 
              },
              JWT_SECRET,
              { expiresIn: '24h' }
            );

            // Return user data and token
            res.status(201).json({
              success: true,
              message: 'User registered successfully',
              token,
              user: {
                id: userId,
                email: sanitizedEmail,
                fullName: sanitizedFullName,
                phoneNumber: sanitizedPhoneNumber
              }
            });
          });
        });
      });
    });

  } catch (error) {
    console.error('Registration completion error:', error);
    res.status(500).json({ error: 'Registration failed' });
  }
});

// Login route
app.post('/api/login', authLimiter, async (req, res) => {
  try {
    // Ensure tables exist
    await ensureTablesExist();
    
    const { email, password } = req.body;

    // Validate input
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'Invalid email format' });
    }

    // Sanitize input
    const sanitizedEmail = sanitizeInput(email.toLowerCase().trim());

    // Find user and auth data with JOIN
    const findUserQuery = `
      SELECT 
        u.id, u.email, u.full_name, u.phone_number,
        ua.password
      FROM users u
      JOIN user_auth ua ON u.id = ua.user_id
      WHERE u.email = ?
    `;
    
    db.query(findUserQuery, [sanitizedEmail], async (err, results) => {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ error: 'Database error occurred' });
      }

      if (results.length === 0) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }

      const user = results[0];

      // Compare passwords
      const isPasswordValid = await bcrypt.compare(password, user.password);
      if (!isPasswordValid) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }

      // Generate JWT token
      const token = jwt.sign(
        { 
          id: user.id, 
          email: user.email,
          fullName: user.full_name 
        },
        JWT_SECRET,
        { expiresIn: '24h' }
      );

      // Return user data and token (without password)
      res.json({
        success: true,
        message: 'Login successful',
        token,
        user: {
          id: user.id,
          email: user.email,
          fullName: user.full_name,
          phoneNumber: user.phone_number
        }
      });
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

// Protected route example
app.get('/api/profile', authenticateToken, (req, res) => {
  res.json({
    success: true,
    user: req.user
  });
});

// Get user's landing pages
app.get('/api/my-pages', authenticateToken, async (req, res) => {
  try {
    await ensureTablesExist();
    
    const userId = req.user.id;
    const query = 'SELECT * FROM landings WHERE user_id = ? ORDER BY created_at DESC';
    
    db.query(query, [userId], (err, results) => {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ error: 'Database error occurred' });
      }

      res.json({
        success: true,
        pages: results
      });
    });
  } catch (error) {
    console.error('Error fetching user pages:', error);
    res.status(500).json({ error: 'Failed to fetch pages' });
  }
});

// Check if page name exists (protected route)
app.get('/api/check-page-name/:name', authenticateToken, async (req, res) => {
  try {
    await ensureTablesExist();
    
    const { name } = req.params;
    const landingName = sanitizeInput(name);
    
    console.log(`Received request to check page name: ${landingName}`);
    
    // Check file system
    const landingsDir = path.join(__dirname, 'landings');
    const filePath = path.join(landingsDir, `${landingName}.html`);
    const fileExists = fs.existsSync(filePath);
    
    console.log(`File exists: ${fileExists}`);
    
    // Also check database
    const query = 'SELECT COUNT(*) as count FROM landings WHERE name = ?';
    db.query(query, [landingName], (err, results) => {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ error: 'Database error' });
      }

      const dbExists = results[0].count > 0;
      const exists = fileExists || dbExists;

      console.log(`Page name "${landingName}" exists: ${exists}`);
      res.json({ exists });
    });
  } catch (error) {
    console.error('Error checking page name:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Save landing page (protected route)
app.post('/api/save-landing', authenticateToken, upload.single('logo'), async (req, res) => {
  try {
    await ensureTablesExist();
    
    const { name, businessName, intro, links, color, ptColor, btColor, bColor, template } = req.body;
    const logoFile = req.file;
    const userId = req.user.id;

    // Validate required fields
    if (!name || !businessName || !intro) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Sanitize inputs
    const sanitizedName = sanitizeInput(name);
    const sanitizedBusinessName = sanitizeInput(businessName);
    const sanitizedIntro = sanitizeInput(intro);

    // Validate colors
    const colors = [color, ptColor, btColor, bColor];
    for (const clr of colors) {
      if (clr && !isValidColor(clr)) {
        return res.status(400).json({ error: `Invalid color format: ${clr}` });
      }
    }

    // Parse and validate links
    let parsedLinks = [];
    try {
      parsedLinks = JSON.parse(links);
      if (!Array.isArray(parsedLinks)) {
        throw new Error('Links must be an array');
      }
      
      for (let i = 0; i < parsedLinks.length; i++) {
        const link = parsedLinks[i];
        if (!link.text || !link.url) {
          return res.status(400).json({ error: `Link ${i + 1} is missing text or URL` });
        }
        if (!isValidUrl(link.url)) {
          return res.status(400).json({ error: `Link ${i + 1} has an invalid URL format. Please use http:// or https://` });
        }
        // Sanitize link data
        link.text = sanitizeInput(link.text);
        link.url = sanitizeInput(link.url);
        link.icon = sanitizeInput(link.icon || 'fas fa-external-link-alt');
      }
    } catch (error) {
      return res.status(400).json({ error: 'Invalid links format' });
    }

    // Create landings directory
    const landingsDir = path.join(__dirname, 'landings');
    if (!fs.existsSync(landingsDir)) {
      fs.mkdirSync(landingsDir, { recursive: true });
    }

    // Generate HTML content
    const logoPath = logoFile ? `/logoImage/${logoFile.filename}` : null;
    const logoImageTag = logoPath ? 
      `<img src="${logoPath}" alt="${sanitizedBusinessName} Logo" style="width: 80px; height: 80px; object-fit: cover; border-radius: 50%; margin-bottom: 20px; box-shadow: 0 4px 8px rgba(0,0,0,0.1);">` : '';

    const linksHtml = parsedLinks.map(link => 
      `<a href="${link.url}" target="_blank" rel="noopener noreferrer" 
         style="display: flex; align-items: center; justify-content: center; 
                padding: 12px 24px; margin: 8px 0; background-color: ${bColor}; 
                color: ${btColor}; text-decoration: none; border-radius: 8px; 
                transition: transform 0.2s, box-shadow 0.2s; border: 2px solid ${bColor}; 
                font-weight: 500;"
         onmouseover="this.style.transform='translateY(-2px)'; this.style.boxShadow='0 4px 12px rgba(0,0,0,0.15)';"
         onmouseout="this.style.transform='translateY(0)'; this.style.boxShadow='0 2px 4px rgba(0,0,0,0.1)';">
        <i class="${link.icon}" style="margin-right: 8px; font-size: 16px;"></i>
        ${link.text}
      </a>`
    ).join('');

    const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${sanitizedBusinessName} - ${sanitizedName}</title>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        body {
            font-family: 'Arial', sans-serif;
            background-color: ${color};
            color: ${ptColor};
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
            background-image: linear-gradient(135deg, ${color} 0%, ${color}dd 100%);
        }
        .container {
            max-width: 400px;
            width: 100%;
            text-align: center;
            background: rgba(255, 255, 255, 0.1);
            backdrop-filter: blur(10px);
            border-radius: 20px;
            padding: 40px 30px;
            box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
            border: 1px solid rgba(255, 255, 255, 0.2);
        }
        h1 {
            font-size: 2.5em;
            margin-bottom: 10px;
            font-weight: 700;
            text-shadow: 2px 2px 4px rgba(0,0,0,0.1);
        }
        .intro {
            font-size: 1.1em;
            margin-bottom: 30px;
            opacity: 0.9;
            line-height: 1.6;
        }
        .links {
            display: flex;
            flex-direction: column;
            gap: 12px;
        }
        @media (max-width: 480px) {
            .container {
                padding: 30px 20px;
            }
            h1 {
                font-size: 2em;
            }
            .intro {
                font-size: 1em;
            }
        }
    </style>
</head>
<body>
    <div class="container">
        ${logoImageTag}
        <h1>${sanitizedBusinessName}</h1>
        <p class="intro">${sanitizedIntro}</p>
        <div class="links">
            ${linksHtml}
        </div>
    </div>
</body>
</html>`;

    // Save HTML file
    const filePath = path.join(landingsDir, `${sanitizedName}.html`);
    fs.writeFileSync(filePath, htmlContent);

    // Save to database with user_id
    const insertQuery = 'INSERT INTO landings (name, business_name, logo_path, user_id) VALUES (?, ?, ?, ?)';
    db.query(insertQuery, [sanitizedName, sanitizedBusinessName, logoPath, userId], (err, results) => {
      if (err) {
        console.error('Database insert error:', err);
        return res.status(500).json({ error: 'Failed to save landing page data' });
      }

      const baseUrl = process.env.BASE_URL || 'http://localhost:5001';
      const landingUrl = `${baseUrl}/landings/${sanitizedName}.html`;
      
      console.log('Landing page saved successfully:', landingUrl);
      res.json({
        success: true,
        message: 'Landing page created successfully!',
        url: landingUrl,
        name: sanitizedName
      });
    });

  } catch (error) {
    console.error('Save landing page error:', error);
    res.status(500).json({ error: 'Failed to save landing page' });
  }
});

// Serve static files
app.use('/logoImage', express.static(path.join(__dirname, 'logoImage')));
app.use('/landings', express.static(path.join(__dirname, 'landings')));

// Error handling middleware
app.use((error, req, res, next) => {
  console.error('Global error handler:', error);
  
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'File size too large. Maximum size is 5MB.' });
    }
    return res.status(400).json({ error: 'File upload error: ' + error.message });
  }
  
  res.status(500).json({ error: 'Internal server error' });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Start server
const PORT = process.env.PORT || 5001;
const HOST = '0.0.0.0';

app.listen(PORT, HOST, () => {
  const mode = process.env.NODE_ENV || 'development';
  console.log(`Server running on port ${PORT} in ${mode} mode`);
  console.log(`Server listening on all interfaces (${HOST}:${PORT})`);
  
  const origins = corsOptions.origin;
  console.log('CORS enabled for origins:', origins);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received. Shutting down gracefully...');
  db.end();
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('SIGINT received. Shutting down gracefully...');
  db.end();
  process.exit(0);
});