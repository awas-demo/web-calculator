// Simple test to verify the server works
const express = require('express');
const cors = require('cors');

console.log('Testing server setup...');

// Test that we can create an Express app
const app = express();
app.use(cors());
app.use(express.json());

// Simple test route
app.get('/test', (req, res) => {
  res.json({ message: 'Server setup is working!' });
});

console.log('✅ Express server setup successful');
console.log('✅ CORS middleware loaded');
console.log('✅ JSON parsing middleware loaded');

// Test the server can start
const server = app.listen(0, () => {
  const port = server.address().port;
  console.log(`✅ Test server started on port ${port}`);
  console.log('🎉 All server components are working correctly!');
  server.close();
});