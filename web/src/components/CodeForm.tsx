"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/** "Have a code?" — opens the project's timeline on the web. */
export function CodeForm() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");

  return (
    <form
      className="code-form"
      onSubmit={(e) => {
        e.preventDefault();
        const clean = code.toUpperCase().replace(/[^A-Z0-9]/g, "");
        if (clean.length !== 6) {
          setError("Project codes have 6 letters and numbers, like K4P-29X.");
          return;
        }
        setError("");
        router.push(`/p/${clean}`);
      }}
    >
      <label htmlFor="code">Have a code?</label>
      <input id="code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="K4P-29X" maxLength={8} autoComplete="off" />
      <button className="btn btn-outline" type="submit">View project</button>
      {error && <span className="error" role="alert">{error}</span>}
    </form>
  );
}
