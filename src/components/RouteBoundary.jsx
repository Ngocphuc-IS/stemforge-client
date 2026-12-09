import { Component } from "react";

// A failed lazy chunk must leave the shell and navigation usable. Reload also
// recovers from an old deployment's chunk URLs being removed by the host.
export default class RouteBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <section role="alert" className="mx-auto my-10 max-w-lg rounded-2xl border border-line bg-paper p-6 text-center">
        <h1 className="text-xl font-semibold">This page could not be opened</h1>
        <p className="mt-3 text-sm text-graphite">Check your connection and reload to get the latest version.</p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={() => window.location.reload()} className="min-h-11 rounded-xl bg-ink px-4 py-2 text-sm font-medium text-paper">Reload page</button>
          <a href="#/" className="inline-flex min-h-11 items-center rounded-xl border border-line px-4 py-2 text-sm font-medium">Back to Explore</a>
        </div>
      </section>
    );
  }
}
