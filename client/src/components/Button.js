import React from 'react';

const Button = ({ className = '', onClick, children, disabled = false }) => {
  const handleClick = (e) => {
    e.preventDefault();
    if (!disabled && onClick) {
      onClick();
    }
  };

  const handleMouseDown = (e) => {
    e.preventDefault();
  };

  return (
    <button
      className={`calculator-button ${className}`}
      onClick={handleClick}
      onMouseDown={handleMouseDown}
      disabled={disabled}
      type="button"
    >
      {children}
    </button>
  );
};

export default Button;