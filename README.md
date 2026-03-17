# Web Calculator

A simple web-based calculator that performs basic arithmetic operations such as addition, subtraction, multiplication, and division with history tracking.

## Features

- Basic arithmetic operations (+, -, *, /)
- Real-time calculation display
- Calculation history with persistent storage
- Clean and responsive design
- RESTful API for calculation management

## Tech Stack

- **Frontend**: React, React Scripts
- **Backend**: Node.js, Express
- **Styling**: CSS3

## Project Structure

```
web-calculator/
├── client/                      # Frontend React application
│   ├── public/                  # Public assets
│   ├── src/                     # Source files
│   │   ├── components/          # React components
│   │   │   ├── Calculator.js     # Main calculator component
│   │   │   ├── Button.js         # Button component
│   │   │   ├── Display.js        # Display component
│   │   │   └── History.js        # History component
│   │   ├── App.js                # Main application file
│   │   ├── index.js              # Entry point for React
│   │   └── styles.css            # CSS styles
│   └── package.json              # Frontend dependencies
├── server/                      # Backend Node.js application
│   ├── index.js                 # Entry point for the Node.js server
│   └── package.json             # Backend dependencies
└── README.md                    # Project documentation
```

## Installation

### Backend Setup
1. Navigate to the server directory:
   ```bash
   cd server
   npm install
   npm start
   ```

### Frontend Setup
1. Navigate to the client directory:
   ```bash
   cd client
   npm install
   npm start
   ```

## API Endpoints

- `POST /api/calculations` - Store a new calculation
- `GET /api/calculations` - Get all calculations
- `GET /api/calculations/:id` - Get a specific calculation
- `DELETE /api/calculations/:id` - Delete a calculation

## Usage

1. Start the backend server (runs on port 5000)
2. Start the frontend application (runs on port 3000)
3. Open your browser to `http://localhost:3000`
4. Use the calculator to perform basic arithmetic operations
5. View calculation history in the history panel

## License

MIT License