import React from 'react';

const Display = ({ value }) => {
  const formatValue = (val) => {
    // Handle very long numbers
    const numStr = String(val);
    if (numStr.length > 12) {
      const num = parseFloat(val);
      if (Math.abs(num) >= 1e12 || Math.abs(num) < 1e-6) {
        return num.toExponential(6);
      } else {
        return num.toPrecision(8);
      }
    }
    return numStr;
  };

  return (
    <div className="calculator-display">
      <div className="display-value">
        {formatValue(value)}
      </div>
    </div>
  );
};

export default Display;