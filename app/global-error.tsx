"use client";

import { useEffect } from "react";
import * as Sentry from "@sentry/nextjs";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
    console.error(JSON.stringify({
      level: "error",
      scope: "web-global",
      message: error.message,
      digest: error.digest,
    }));
  }, [error]);

  return (
    <html lang='en'>
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#f1f5f9",
          color: "#0f172a",
          fontFamily:
            "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif",
          padding: 24,
        }}
      >
        <div style={{ maxWidth: 480, textAlign: "center" }}>
          <p
            style={{
              fontSize: 12,
              fontWeight: 700,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              color: "#b45309",
            }}
          >
            Musafir-Go
          </p>
          <h1 style={{ margin: "8px 0 0", fontSize: 28 }}>
            The app hit an unexpected error
          </h1>
          <p style={{ margin: "10px 0 0", color: "#475569", lineHeight: 1.6 }}>
            Reload the page to try again. If the problem continues, report the
            reference below.
          </p>
          {error.digest && (
            <p
              style={{
                margin: "14px 0 0",
                fontFamily: "monospace",
                fontSize: 12,
                color: "#64748b",
              }}
            >
              Reference: {error.digest}
            </p>
          )}
          <button
            type='button'
            onClick={reset}
            style={{
              marginTop: 20,
              border: 0,
              borderRadius: 10,
              background: "#2563eb",
              color: "#ffffff",
              padding: "10px 18px",
              fontSize: 14,
              fontWeight: 600,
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
