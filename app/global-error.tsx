"use client";

// Last-resort boundary: catches errors in the root layout itself. It replaces the whole
// document, so it must render its own <html> and <body> (and can't rely on globals.css).
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body
        style={{
          fontFamily: "system-ui, sans-serif",
          display: "grid",
          placeItems: "center",
          minHeight: "100vh",
          margin: 0,
        }}
      >
        <div style={{ textAlign: "center" }}>
          <h1 style={{ fontSize: 24 }}>Something went badly wrong</h1>
          <p style={{ color: "#71717a" }}>Please try again. If it keeps happening, come back in a few minutes.</p>
          <button
            onClick={() => retry()}
            style={{
              marginTop: 16,
              padding: "8px 16px",
              borderRadius: 8,
              border: "1px solid #d4d4d8",
              cursor: "pointer",
            }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
