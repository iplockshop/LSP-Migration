import React from 'react';

const ZemGo = () => {
  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4 text-white">ZemGo Device Management</h1>
      <p className="text-gray-400">Remote access control and property management tools.</p>
      
      {/* This is where your device list will go */}
      <div className="mt-8 p-10 border-2 border-dashed border-gray-700 rounded-lg text-center">
        <p className="text-gray-500">No devices connected yet.</p>
      </div>
    </div>
  );
};

export default ZemGo;