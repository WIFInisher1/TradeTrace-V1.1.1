import React from 'react';

export interface LogoProps {
  className?: string;
  size?: number | string;
  style?: React.CSSProperties;
}

export const Logo: React.FC<LogoProps> = ({ 
  className = '', 
  size, 
  style = {},
}) => (
  <img
    src="/logo.png"
    alt="TradeTrace Logo"
    className={className}
    style={{
      width: size,
      height: size,
      objectFit: 'contain',
      ...style
    }}
    referrerPolicy="no-referrer"
  />
);

