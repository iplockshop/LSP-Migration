/**
 * Loading Screen Component
 * Shows during navigation or data loading
 */

import React from 'react';
import { Loader2 } from 'lucide-react';

export const LoadingScreen = ({ message = 'Loading...' }) => {
  return (
    <div className="fixed inset-0 bg-white bg-opacity-90 z-50 flex items-center justify-center">
      <div className="text-center">
        <Loader2 className="w-12 h-12 text-red-600 animate-spin mx-auto mb-4" />
        <p className="text-gray-600 font-medium">{message}</p>
      </div>
    </div>
  );
};

export const LoadingOverlay = ({ message = 'Loading...' }) => {
  return (
    <div className="absolute inset-0 bg-white bg-opacity-75 z-40 flex items-center justify-center rounded-lg">
      <div className="text-center">
        <Loader2 className="w-8 h-8 text-red-600 animate-spin mx-auto mb-2" />
        <p className="text-gray-600 text-sm font-medium">{message}</p>
      </div>
    </div>
  );
};