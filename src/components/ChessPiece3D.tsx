import React from 'react';
import type { Color, PieceSymbol } from 'chess.js';

interface Props {
  type: PieceSymbol;
  color: Color;
  className?: string;
}

export const ChessPiece3D: React.FC<Props> = ({ type, color, className = 'w-full h-full' }) => {
  const isWhite = color === 'w';
  const gradId = `piece-${color}-${type}`;
  const rimId = `rim-${color}-${type}`;

  const primaryStops = isWhite
    ? { top: '#FFF7DF', mid: '#F4C96B', bot: '#B57B1E', stroke: '#4A2C0A' }
    : { top: '#473D6E', mid: '#1E1638', bot: '#0A0717', stroke: '#D4A853' };

  const accentStroke = isWhite ? '#7A4C10' : '#F3C969';

  const renderGlyph = () => {
    switch (type) {
      case 'k':
        return (
          <g>
            <path d="M22.5 5.5V12.5M19 9H26" stroke={accentStroke} strokeWidth="2.4" strokeLinecap="round" />
            <path
              d="M15 36.5H30L31.5 32.5C29 29.5 32 23 33.5 19.5C34.5 16.8 31.5 13.5 27.5 14.5C25.5 15 24 16.5 22.5 16.5C21 16.5 19.5 15 17.5 14.5C13.5 13.5 10.5 16.8 11.5 19.5C13 23 16 29.5 13.5 32.5L15 36.5Z"
              fill={`url(#${gradId})`}
              stroke={primaryStops.stroke}
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <path
              d="M12.5 39.5C12.5 37.8 14 36.5 16 36.5H29C31 36.5 32.5 37.8 32.5 39.5V41H12.5V39.5Z"
              fill={`url(#${rimId})`}
              stroke={primaryStops.stroke}
              strokeWidth="1.5"
            />
            <path d="M16 32.5H29" stroke={accentStroke} strokeWidth="1.3" strokeLinecap="round" opacity="0.8" />
          </g>
        );
      case 'q':
        return (
          <g>
            <circle cx="9.5" cy="14.5" r="2" fill={`url(#${rimId})`} stroke={primaryStops.stroke} strokeWidth="1.2" />
            <circle cx="15.8" cy="10.5" r="2" fill={`url(#${rimId})`} stroke={primaryStops.stroke} strokeWidth="1.2" />
            <circle cx="22.5" cy="9" r="2.2" fill={`url(#${rimId})`} stroke={primaryStops.stroke} strokeWidth="1.2" />
            <circle cx="29.2" cy="10.5" r="2" fill={`url(#${rimId})`} stroke={primaryStops.stroke} strokeWidth="1.2" />
            <circle cx="35.5" cy="14.5" r="2" fill={`url(#${rimId})`} stroke={primaryStops.stroke} strokeWidth="1.2" />
            <path
              d="M10.5 16.5L15 33.5H30L34.5 16.5L28 24.5L22.5 12L17 24.5L10.5 16.5Z"
              fill={`url(#${gradId})`}
              stroke={primaryStops.stroke}
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <path
              d="M13 36.5C13 34.8 14.5 33.5 16.5 33.5H28.5C30.5 33.5 32 34.8 32 36.5V40.5H13V36.5Z"
              fill={`url(#${rimId})`}
              stroke={primaryStops.stroke}
              strokeWidth="1.5"
            />
            <path d="M16.5 31H28.5" stroke={accentStroke} strokeWidth="1.2" opacity="0.8" />
          </g>
        );
      case 'r':
        return (
          <g>
            <path
              d="M12.5 10.5H16.5V13.5H20V10.5H25V13.5H28.5V10.5H32.5V17.5L29.5 20.5V32.5L32 35.5H13L15.5 32.5V20.5L12.5 17.5V10.5Z"
              fill={`url(#${gradId})`}
              stroke={primaryStops.stroke}
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <path
              d="M11.5 38.5C11.5 36.8 13 35.5 15 35.5H30C32 35.5 33.5 36.8 33.5 38.5V41H11.5V38.5Z"
              fill={`url(#${rimId})`}
              stroke={primaryStops.stroke}
              strokeWidth="1.5"
            />
            <path d="M16 20.5H29M16 32H29" stroke={accentStroke} strokeWidth="1.2" opacity="0.75" />
          </g>
        );
      case 'b':
        return (
          <g>
            <circle cx="22.5" cy="8.5" r="2.3" fill={`url(#${rimId})`} stroke={primaryStops.stroke} strokeWidth="1.3" />
            <path
              d="M22.5 11C17 14.5 14 20.5 16 27.5L14 33.5H31L29 27.5C31 20.5 28 14.5 22.5 11Z"
              fill={`url(#${gradId})`}
              stroke={primaryStops.stroke}
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <path d="M19.5 18.5L25.5 24.5M25.5 18.5L19.5 24.5" stroke={accentStroke} strokeWidth="1.6" strokeLinecap="round" />
            <path
              d="M12.5 37C12.5 35 14.2 33.5 16.5 33.5H28.5C30.8 33.5 32.5 35 32.5 37V40.5H12.5V37Z"
              fill={`url(#${rimId})`}
              stroke={primaryStops.stroke}
              strokeWidth="1.5"
            />
          </g>
        );
      case 'n':
        return (
          <g>
            <path
              d="M14.5 35.5H31.5C32 27.5 31 19 25.5 13L24 9.5L20 12.5C15.5 14 12.5 18 11.5 22.5C11 24.5 13 26.2 15.2 25.5L19 23.8C19.5 26.5 16.5 30 14.5 35.5Z"
              fill={`url(#${gradId})`}
              stroke={primaryStops.stroke}
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <circle cx="17.2" cy="18.2" r="1.3" fill={accentStroke} />
            <path
              d="M12.5 38.5C12.5 36.8 14 35.5 16 35.5H30C32 35.5 33.5 36.8 33.5 38.5V41H12.5V38.5Z"
              fill={`url(#${rimId})`}
              stroke={primaryStops.stroke}
              strokeWidth="1.5"
            />
          </g>
        );
      case 'p':
        return (
          <g>
            <circle cx="22.5" cy="15.5" r="5.3" fill={`url(#${gradId})`} stroke={primaryStops.stroke} strokeWidth="1.6" />
            <path
              d="M17.5 22C17.5 20.8 19.5 20 22.5 20C25.5 20 27.5 20.8 27.5 22C27.5 24 26 25.5 26 27.5C26 30 28.5 32.5 30 35H15C16.5 32.5 19 30 19 27.5C19 25.5 17.5 24 17.5 22Z"
              fill={`url(#${gradId})`}
              stroke={primaryStops.stroke}
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <path
              d="M13 38.5C13 36.6 14.6 35 16.8 35H28.2C30.4 35 32 36.6 32 38.5V41H13V38.5Z"
              fill={`url(#${rimId})`}
              stroke={primaryStops.stroke}
              strokeWidth="1.5"
            />
          </g>
        );
    }
  };

  return (
    <svg
      viewBox="0 0 45 45"
      className={`${className} select-none drop-shadow-[0_6px_8px_rgba(3,2,14,0.65)]`}
      aria-label={`${isWhite ? 'White' : 'Black'} ${type}`}
    >
      <defs>
        <linearGradient id={gradId} x1="15%" y1="5%" x2="85%" y2="95%">
          <stop offset="0%" stopColor={primaryStops.top} />
          <stop offset="52%" stopColor={primaryStops.mid} />
          <stop offset="100%" stopColor={primaryStops.bot} />
        </linearGradient>
        <linearGradient id={rimId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={primaryStops.top} />
          <stop offset="100%" stopColor={primaryStops.bot} />
        </linearGradient>
      </defs>
      {renderGlyph()}
    </svg>
  );
};
