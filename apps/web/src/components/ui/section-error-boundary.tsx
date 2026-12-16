"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";

import { RouteErrorPanel } from "@/components/ui/route-error-panel";

type Props = {
  children: ReactNode;
  sectionTitle?: string;
};

type State = {
  error: Error | null;
};

/** Catches client-side render errors in a subtree so the rest of the page can stay up. */
export class SectionErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(`[SectionErrorBoundary${this.props.sectionTitle ? `: ${this.props.sectionTitle}` : ""}]`, error, info.componentStack);
  }

  private retry = () => {
    this.setState({ error: null });
  };

  render() {
    if (this.state.error) {
      const title = this.props.sectionTitle ? `${this.props.sectionTitle} unavailable` : "This section unavailable";
      return (
        <div className="my-4">
          <RouteErrorPanel title={title} message={this.state.error.message || "An unexpected error occurred in this section."} onRetry={this.retry} />
        </div>
      );
    }
    return this.props.children;
  }
}
