import React from 'react';

const History = ({ calculations, onDelete, onClear }) => {
  const formatTimestamp = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatResult = (result) => {
    const num = parseFloat(result);
    if (isNaN(num)) return result;
    
    // Format large numbers with exponential notation
    if (Math.abs(num) >= 1e12 || (Math.abs(num) < 1e-6 && num !== 0)) {
      return num.toExponential(6);
    }
    
    // Round to avoid floating point precision issues
    if (num % 1 !== 0) {
      return num.toFixed(8).replace(/\.?0+$/, '');
    }
    
    return num.toString();
  };

  return (
    <div className="history">
      <div className="history-header">
        <h2>Calculation History</h2>
        <div className="history-actions">
          <button 
            className="clear-history-btn"
            onClick={onClear}
            disabled={calculations.length === 0}
          >
            Clear All
          </button>
        </div>
      </div>
      
      <div className="history-content">
        {calculations.length === 0 ? (
          <div className="no-history">
            <p>No calculations yet</p>
            <p className="no-history-subtitle">Start calculating to see your history here</p>
          </div>
        ) : (
          <div className="history-list">
            {calculations.map((calc) => (
              <div key={calc.id} className="history-item">
                <div className="history-item-content">
                  <div className="history-expression">
                    {calc.expression}
                  </div>
                  <div className="history-result">
                    = {formatResult(calc.result)}
                  </div>
                  <div className="history-timestamp">
                    {formatTimestamp(calc.timestamp)}
                  </div>
                </div>
                <button 
                  className="delete-btn"
                  onClick={() => onDelete(calc.id)}
                  title="Delete calculation"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default History;