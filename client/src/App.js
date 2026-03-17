import React, { useState, useEffect } from 'react';
import Calculator from './components/Calculator';
import History from './components/History';
import './styles.css';

const App = () => {
  const [calculations, setCalculations] = useState([]);
  const [showHistory, setShowHistory] = useState(false);

  // Fetch calculations from server
  const fetchCalculations = async () => {
    try {
      const response = await fetch('/api/calculations');
      const data = await response.json();
      if (data.success) {
        setCalculations(data.data);
      }
    } catch (error) {
      console.error('Error fetching calculations:', error);
    }
  };

  // Save calculation to server
  const saveCalculation = async (expression, result) => {
    try {
      const response = await fetch('/api/calculations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          expression,
          result,
          timestamp: new Date().toISOString()
        }),
      });
      const data = await response.json();
      if (data.success) {
        setCalculations(prev => [data.data, ...prev]);
      }
    } catch (error) {
      console.error('Error saving calculation:', error);
    }
  };

  // Delete calculation
  const deleteCalculation = async (id) => {
    try {
      const response = await fetch(`/api/calculations/${id}`, {
        method: 'DELETE',
      });
      const data = await response.json();
      if (data.success) {
        setCalculations(prev => prev.filter(calc => calc.id !== id));
      }
    } catch (error) {
      console.error('Error deleting calculation:', error);
    }
  };

  // Clear all calculations
  const clearHistory = async () => {
    try {
      const response = await fetch('/api/calculations', {
        method: 'DELETE',
      });
      const data = await response.json();
      if (data.success) {
        setCalculations([]);
      }
    } catch (error) {
      console.error('Error clearing calculations:', error);
    }
  };

  useEffect(() => {
    fetchCalculations();
  }, []);

  return (
    <div className="app">
      <header className="app-header">
        <h1>Web Calculator</h1>
        <button 
          className="history-toggle"
          onClick={() => setShowHistory(!showHistory)}
        >
          {showHistory ? 'Hide History' : 'Show History'}
        </button>
      </header>
      
      <main className="app-main">
        <div className="calculator-container">
          <Calculator onCalculation={saveCalculation} />
        </div>
        
        {showHistory && (
          <div className="history-container">
            <History
              calculations={calculations}
              onDelete={deleteCalculation}
              onClear={clearHistory}
            />
          </div>
        )}
      </main>
      
      <footer className="app-footer">
        <p>&copy; 2024 Web Calculator. Built with React & Node.js</p>
      </footer>
    </div>
  );
};

export default App;