import React from 'react';

export const MorphyCmykBackdrop: React.FC = () => {
  return (
    <div className="morphy-backdrop" aria-hidden="true">
      <div className="morphy-blob morphy-blob-cyan" />
      <div className="morphy-blob morphy-blob-magenta" />
      <div className="morphy-blob morphy-blob-yellow" />
    </div>
  );
};
