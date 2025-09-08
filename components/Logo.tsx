import React from 'react';

export const Logo: React.FC = () => (
  <svg
    width="48"
    height="48"
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-label="Application Logo"
  >
    <path
      d="M4 4H14C15.1046 4 16 4.89543 16 6V18C16 19.1046 15.1046 20 14 20H4C2.89543 20 2 19.1046 2 18V6C2 4.89543 2.89543 4 4 4Z"
      className="stroke-sky-600 dark:stroke-sky-500"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    <path
      d="M18 7H20C21.1046 7 22 7.89543 22 9V15C22 16.1046 21.1046 17 20 17H18V7Z"
      className="stroke-sky-500 dark:stroke-sky-400"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
  </svg>
);