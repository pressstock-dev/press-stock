import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class AppErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
  };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("PressStock application error:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="flex min-h-svh flex-col items-center justify-center gap-4 p-6">
          <h1 className="text-xl font-semibold">
            Une erreur est survenue.
          </h1>

          <button
            onClick={() => window.location.reload()}
            className="underline"
          >
            Recharger l'application
          </button>
        </main>
      );
    }

    return this.props.children;
  }
}
