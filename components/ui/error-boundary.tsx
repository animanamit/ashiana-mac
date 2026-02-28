"use client";

import React, { Component, ErrorInfo, ReactNode } from 'react';
import { ComponentError } from './loading-skeleton';

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
  componentName?: string;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    // Update state so the next render will show the fallback UI
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('[ErrorBoundary] Component error:', error, errorInfo);
    
    // Log error for monitoring
    if (this.props.onError) {
      this.props.onError(error, errorInfo);
    }
  }

  private handleRetry = () => {
    this.setState({ hasError: false, error: undefined });
  };

  render() {
    if (this.state.hasError) {
      // Custom fallback UI
      if (this.props.fallback !== undefined) {
        return this.props.fallback;
      }

      // Default error UI with retry
      return (
        <ComponentError
          error={this.state.error}
          retry={this.handleRetry}
          componentName={this.props.componentName}
        />
      );
    }

    return this.props.children;
  }
}

// Hook-based error boundary wrapper
interface ErrorBoundaryWrapperProps {
  children: ReactNode;
  componentName?: string;
  fallback?: ReactNode;
}

export function ErrorBoundaryWrapper({ 
  children, 
  componentName = "chart component",
  fallback 
}: ErrorBoundaryWrapperProps) {
  return (
    <ErrorBoundary 
      componentName={componentName}
      fallback={fallback}
      onError={(error, errorInfo) => {
        // Optional: Send to error tracking service
        console.error(`[${componentName}] Error:`, error.message);
        console.debug('Error Info:', errorInfo);
      }}
    >
      {children}
    </ErrorBoundary>
  );
}

// Higher-order component for wrapping dynamic imports
export function withErrorBoundary<T extends object>(
  Component: React.ComponentType<T>,
  componentName?: string
) {
  const WrappedComponent = (props: T) => (
    <ErrorBoundaryWrapper componentName={componentName}>
      <Component {...props} />
    </ErrorBoundaryWrapper>
  );

  WrappedComponent.displayName = `withErrorBoundary(${Component.displayName || Component.name})`;
  
  return WrappedComponent;
}