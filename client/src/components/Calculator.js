import React, { useState, useEffect } from 'react';
import Display from './Display';
import Button from './Button';

const Calculator = ({ onCalculation }) => {
  const [display, setDisplay] = useState('0');
  const [previousValue, setPreviousValue] = useState(null);
  const [operation, setOperation] = useState(null);
  const [waitingForNext, setWaitingForNext] = useState(false);

  const handleNumber = (num) => {
    if (waitingForNext) {
      setDisplay(String(num));
      setWaitingForNext(false);
    } else {
      setDisplay(display === '0' ? String(num) : display + num);
    }
  };

  const handleDecimal = () => {
    if (waitingForNext) {
      setDisplay('0.');
      setWaitingForNext(false);
    } else if (display.indexOf('.') === -1) {
      setDisplay(display + '.');
    }
  };

  const handleOperation = (nextOperation) => {
    const inputValue = parseFloat(display);

    if (previousValue === null) {
      setPreviousValue(inputValue);
    } else if (operation) {
      const currentValue = previousValue || 0;
      const newValue = performCalculation(currentValue, inputValue, operation);

      setDisplay(String(newValue));
      setPreviousValue(newValue);
    }

    setWaitingForNext(true);
    setOperation(nextOperation);
  };

  const performCalculation = (firstValue, secondValue, operation) => {
    switch (operation) {
      case '+':
        return firstValue + secondValue;
      case '-':
        return firstValue - secondValue;
      case '*':
        return firstValue * secondValue;
      case '/':
        return firstValue / secondValue;
      default:
        return secondValue;
    }
  };

  const handleEquals = () => {
    const inputValue = parseFloat(display);

    if (previousValue !== null && operation) {
      const newValue = performCalculation(previousValue, inputValue, operation);
      const expression = `${previousValue} ${operation} ${inputValue}`;
      
      setDisplay(String(newValue));
      setPreviousValue(null);
      setOperation(null);
      setWaitingForNext(true);

      // Save calculation to history
      if (onCalculation) {
        onCalculation(expression, newValue);
      }
    }
  };

  const handleClear = () => {
    setDisplay('0');
    setPreviousValue(null);
    setOperation(null);
    setWaitingForNext(false);
  };

  const handlePlusMinus = () => {
    if (display !== '0') {
      setDisplay(display.charAt(0) === '-' ? display.slice(1) : '-' + display);
    }
  };

  const handlePercent = () => {
    const value = parseFloat(display) / 100;
    setDisplay(String(value));
  };

  // Keyboard support
  useEffect(() => {
    const handleKeyPress = (event) => {
      const { key } = event;

      if (key >= '0' && key <= '9') {
        handleNumber(key);
      } else if (key === '.') {
        handleDecimal();
      } else if (['+', '-', '*', '/'].includes(key)) {
        handleOperation(key);
      } else if (key === 'Enter' || key === '=') {
        event.preventDefault();
        handleEquals();
      } else if (key === 'Escape' || key.toLowerCase() === 'c') {
        handleClear();
      } else if (key === 'Backspace') {
        if (display.length > 1) {
          setDisplay(display.slice(0, -1));
        } else {
          setDisplay('0');
        }
      }
    };

    document.addEventListener('keydown', handleKeyPress);
    return () => document.removeEventListener('keydown', handleKeyPress);
  }, [display, previousValue, operation, waitingForNext]);

  return (
    <div className="calculator">
      <Display value={display} />
      
      <div className="calculator-buttons">
        <div className="button-row">
          <Button className="function" onClick={handleClear}>C</Button>
          <Button className="function" onClick={handlePlusMinus}>±</Button>
          <Button className="function" onClick={handlePercent}>%</Button>
          <Button className="operator" onClick={() => handleOperation('/')}>÷</Button>
        </div>
        
        <div className="button-row">
          <Button onClick={() => handleNumber(7)}>7</Button>
          <Button onClick={() => handleNumber(8)}>8</Button>
          <Button onClick={() => handleNumber(9)}>9</Button>
          <Button className="operator" onClick={() => handleOperation('*')}>×</Button>
        </div>
        
        <div className="button-row">
          <Button onClick={() => handleNumber(4)}>4</Button>
          <Button onClick={() => handleNumber(5)}>5</Button>
          <Button onClick={() => handleNumber(6)}>6</Button>
          <Button className="operator" onClick={() => handleOperation('-')}>−</Button>
        </div>
        
        <div className="button-row">
          <Button onClick={() => handleNumber(1)}>1</Button>
          <Button onClick={() => handleNumber(2)}>2</Button>
          <Button onClick={() => handleNumber(3)}>3</Button>
          <Button className="operator" onClick={() => handleOperation('+')}>+</Button>
        </div>
        
        <div className="button-row">
          <Button className="zero" onClick={() => handleNumber(0)}>0</Button>
          <Button onClick={handleDecimal}>.</Button>
          <Button className="equals" onClick={handleEquals}>=</Button>
        </div>
      </div>
    </div>
  );
};

export default Calculator;