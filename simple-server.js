const http = require('http');
const url = require('url');

// In-memory storage for calculations
let calculations = [];
let currentId = 1;

// Helper function to parse JSON from request body
function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk.toString();
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (error) {
        reject(error);
      }
    });
  });
}

// Helper function to send JSON response
function sendJSON(res, statusCode, data) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  });
  res.end(JSON.stringify(data));
}

const server = http.createServer(async (req, res) => {
  const parsedUrl = url.parse(req.url, true);
  const method = req.method;
  const pathname = parsedUrl.pathname;

  // Handle CORS preflight
  if (method === 'OPTIONS') {
    res.writeHead(200, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    res.end();
    return;
  }

  try {
    // Routes
    if (pathname === '/' && method === 'GET') {
      sendJSON(res, 200, {
        message: 'Web Calculator API',
        version: '1.0.0',
        endpoints: {
          'GET /api/calculations': 'Get all calculations',
          'POST /api/calculations': 'Store new calculation',
          'GET /api/calculations/:id': 'Get specific calculation',
          'DELETE /api/calculations/:id': 'Delete calculation',
          'DELETE /api/calculations': 'Clear all calculations',
          'GET /api/health': 'Health check'
        }
      });
    }
    
    else if (pathname === '/api/health' && method === 'GET') {
      sendJSON(res, 200, {
        success: true,
        message: 'Calculator API is running',
        timestamp: new Date().toISOString()
      });
    }
    
    else if (pathname === '/api/calculations' && method === 'GET') {
      sendJSON(res, 200, {
        success: true,
        data: calculations
      });
    }
    
    else if (pathname === '/api/calculations' && method === 'POST') {
      const body = await parseBody(req);
      const { expression, result, timestamp } = body;
      
      if (!expression || result === undefined) {
        sendJSON(res, 400, {
          success: false,
          message: 'Expression and result are required'
        });
        return;
      }
      
      const calculation = {
        id: currentId++,
        expression,
        result,
        timestamp: timestamp || new Date().toISOString()
      };
      
      calculations.unshift(calculation);
      
      // Keep only last 50 calculations
      if (calculations.length > 50) {
        calculations = calculations.slice(0, 50);
      }
      
      sendJSON(res, 201, {
        success: true,
        data: calculation,
        message: 'Calculation stored successfully'
      });
    }
    
    else if (pathname === '/api/calculations' && method === 'DELETE') {
      calculations = [];
      currentId = 1;
      
      sendJSON(res, 200, {
        success: true,
        message: 'All calculations cleared successfully'
      });
    }
    
    else if (pathname.startsWith('/api/calculations/') && method === 'GET') {
      const id = parseInt(pathname.split('/')[3]);
      const calculation = calculations.find(calc => calc.id === id);
      
      if (!calculation) {
        sendJSON(res, 404, {
          success: false,
          message: 'Calculation not found'
        });
        return;
      }
      
      sendJSON(res, 200, {
        success: true,
        data: calculation
      });
    }
    
    else if (pathname.startsWith('/api/calculations/') && method === 'DELETE') {
      const id = parseInt(pathname.split('/')[3]);
      const initialLength = calculations.length;
      calculations = calculations.filter(calc => calc.id !== id);
      
      if (calculations.length === initialLength) {
        sendJSON(res, 404, {
          success: false,
          message: 'Calculation not found'
        });
        return;
      }
      
      sendJSON(res, 200, {
        success: true,
        message: 'Calculation deleted successfully'
      });
    }
    
    else {
      sendJSON(res, 404, {
        success: false,
        message: 'Not found'
      });
    }

  } catch (error) {
    console.error('Server error:', error);
    sendJSON(res, 500, {
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`🚀 Web Calculator API is running on port ${PORT}`);
  console.log(`📊 Visit http://localhost:${PORT} for API documentation`);
  console.log(`🔗 API endpoints available at http://localhost:${PORT}/api/`);
});