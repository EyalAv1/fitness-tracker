import { ReactNode } from "react";
import { BrandMark } from "./Icons";
import { ProgressRings } from "./ui";

export default function AuthLayout({
  headline,
  intro,
  wide,
  children,
}: {
  headline: string;
  intro: string;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="auth-page">
      <section className="auth-hero">
        <div className="brand">
          <BrandMark className="brand-mark" />
          Fitness Tracker
        </div>
        <ProgressRings
          className="auth-hero-rings"
          rings={[
            { value: 78, goal: 100, color: "var(--cal)" },
            { value: 64, goal: 100, color: "var(--pro)" },
          ]}
        />
        <div>
          <h1>{headline}</h1>
          <p>{intro}</p>
        </div>
      </section>
      <main className="auth-main">
        <div className={`auth-card${wide ? " wide-card" : ""}`}>{children}</div>
      </main>
    </div>
  );
}
