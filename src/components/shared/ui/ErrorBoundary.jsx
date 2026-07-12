/**
 * Error Boundary Component
 * Catches React errors and displays fallback UI
 */

import React from 'react';
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { logError } from '../utils/errorHandler';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    logError(error, 'ErrorBoundary', { errorInfo });
    this.setState({ error, errorInfo });
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
          <div className="max-w-md w-full">
            <Alert className="bg-red-50 border-red-200">
              <AlertTriangle className="w-5 h-5 text-red-600" />
              <AlertDescription className="text-red-800 mt-2">
                <h3 className="font-semibold text-lg mb-2">Something went wrong</h3>
                <p className="text-sm mb-4">
                  The app encountered an unexpected error. This has been logged for review.
                </p>
                {this.state.error && (
                  <details className="text-xs bg-white p-3 rounded border border-red-200 mb-4">
                    <summary className="cursor-pointer font-medium">Error Details</summary>
                    <pre className="mt-2 overflow-auto">
                      {this.state.error.toString()}
                    </pre>
                  </details>
                )}
                <Button
                  onClick={this.handleReset}
                  className="w-full bg-red-600 hover:bg-red-700"
                >
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Reload App
                </Button>
              </AlertDescription>
            </Alert>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}