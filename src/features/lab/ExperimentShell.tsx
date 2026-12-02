"use client";

import { Component, type ErrorInfo, type ReactNode, useState } from "react";

import { Button } from "@/components/ui/Button";
import { StatusIndicator } from "@/components/ui/StatusIndicator";
import { Text } from "@/components/ui/Typography";

interface BoundaryProps {
  name: string;
  onRestart: () => void;
  children: ReactNode;
}

class ExperimentBoundary extends Component<BoundaryProps, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(`[lab] ${this.props.name} crashed`, error, info.componentStack);
  }

  override render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" className="flex flex-col items-start gap-4 border border-status-danger p-6">
        <StatusIndicator tone="danger" label="Experiment stopped" />
        <Text size="body-s" tone="muted">
          {this.props.name} hit an error and was stopped. The rest of the page is unaffected.
        </Text>
        <Button variant="secondary" plain onClick={this.props.onRestart}>
          Restart experiment
        </Button>
      </div>
    );
  }
}

/**
 * Containment for a Lab experiment (ADR 0010): an error boundary, and a
 * restart that remounts the experiment with fresh state. Nothing inside is
 * shared with the rest of the application.
 */
export function ExperimentShell({ name, children }: { name: string; children: ReactNode }) {
  const [generation, setGeneration] = useState(0);
  return (
    <ExperimentBoundary key={generation} name={name} onRestart={() => setGeneration((g) => g + 1)}>
      {children}
    </ExperimentBoundary>
  );
}
