import type { ReactNode } from "react";

export default function ErrorBox({ message, children }: { message: string; children?: ReactNode }) {
  return (
    <div className="card error-box" role="alert">
      <p className="error-text">{message}</p>
      {children}
    </div>
  );
}
