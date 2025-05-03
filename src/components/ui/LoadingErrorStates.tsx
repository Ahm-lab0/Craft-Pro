tsx
import React, { ReactNode } from 'react';

interface StateWrapperProps {
  loading?: boolean;
  error?: string | null;
  empty?: boolean;
  children: ReactNode;
}

const StateWrapper: React.FC<StateWrapperProps> = ({
  loading,
  error,
  empty,
  children,
}) => {
  if (loading) {
    return <div>Loading...</div>;
  }

  if (error) {
    return <div>Error: {error}</div>;
  }

  if (empty) {
    return <div>No data available.</div>;
  }

  return <>{children}</>;
};

export default StateWrapper;