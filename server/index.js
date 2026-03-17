const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// In-memory storage for calculations (in production, use a database)
let calculations = [];
let currentId = 1;

// Routes

// Get all calculations
app.get('/api/calculations', (req, res) => {
  try {
    res.json({
      success: true,
      data: calculations
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching calculations',
      error: error.message
    });
  }
});

// Get specific calculation by ID
app.get('/api/calculations/:id', (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const calculation = calculations.find(calc => calc.id === id);
    
    if (!calculation) {
      return res.status(404).json({
        success: false,
        message: 'Calculation not found'
      });
    }
    
    res.json({
      success: true,
      data: calculation
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching calculation',
      error: error.message
    });
  }
});

// Store new calculation
app.post('/api/calculations', (req, res) => {
  try {
    const { expression, result, timestamp } = req.body;
    
    if (!expression || result === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Expression and result are required'
      });
    }
    
    const calculation = {
      id: currentId++,
      expression,
      result,
      timestamp: timestamp || new Date().toISOString()
    };
    
    calculations.unshift(calculation); // Add to beginning of array
    
    // Keep only last 50 calculations
    if (calculations.length > 50) {
      calculations = calculations.slice(0, 50);
    }
    
    res.status(201).json({
      success: true,
      data: calculation,
      message: 'Calculation stored successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error storing calculation',
      error: error.message
    });
  }
});

// Delete calculation
app.delete('/api/calculations/:id', (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const initialLength = calculations.length;
    calculations = calculations.filter(calc => calc.id !== id);
    
    if (calculations.length === initialLength) {
      return res.status(404).json({
        success: false,
        message: 'Calculation not found'
      });
    }
    
    res.json({
      success: true,
      message: 'Calculation deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting calculation',
      error: error.message
    });
  }
});

// Clear all calculations
app.delete('/api/calculations', (req, res) => {
  try {
    calculations = [];
    currentId = 1;
    
    res.json({
      success: true,
      message: 'All calculations cleared successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error clearing calculations',
      error: error.message
    });
  }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'Server is running',
    timestamp: new Date().toISOString()
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server is running on port ${PORT}`);
  console.log(`📝 API endpoints available at http://localhost:${PORT}/api`);
});