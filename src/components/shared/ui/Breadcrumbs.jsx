/**
 * Breadcrumb Navigation Component
 */

import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronRight, Home } from 'lucide-react';
import { createPageUrl } from '@/utils';

export const Breadcrumbs = ({ items = [] }) => {
  const location = useLocation();

  // Auto-generate breadcrumbs from location if no items provided
  const breadcrumbItems = items.length > 0 ? items : generateBreadcrumbs(location);

  return (
    <nav className="flex items-center gap-2 text-sm text-gray-600 mb-4 overflow-x-auto whitespace-nowrap">
      <Link 
        to={createPageUrl('Dashboard')} 
        className="hover:text-gray-900 transition-colors flex items-center gap-1"
      >
        <Home className="w-4 h-4" />
        <span className="hidden sm:inline">Home</span>
      </Link>
      
      {breadcrumbItems.map((item, index) => (
        <React.Fragment key={index}>
          <ChevronRight className="w-4 h-4 text-gray-400 flex-shrink-0" />
          {index === breadcrumbItems.length - 1 ? (
            <span className="font-medium text-gray-900">{item.label}</span>
          ) : (
            <Link 
              to={item.path} 
              className="hover:text-gray-900 transition-colors"
            >
              {item.label}
            </Link>
          )}
        </React.Fragment>
      ))}
    </nav>
  );
};

const generateBreadcrumbs = (location) => {
  const pathParts = location.pathname.split('/').filter(Boolean);
  const breadcrumbs = [];

  pathParts.forEach((part, index) => {
    const path = '/' + pathParts.slice(0, index + 1).join('/');
    const label = part.charAt(0).toUpperCase() + part.slice(1);
    breadcrumbs.push({ label, path });
  });

  return breadcrumbs;
};