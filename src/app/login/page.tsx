"use client";

import { useActionState } from "react";
import { signIn, type SignInState } from "./actions";
import { Field } from "@/components/ui/Field";

const initial: SignInState = { error: null };

export default function LoginPage() {
  const [state, action, pending] = useActionState(signIn, initial);

  return (
    <div className="mx-auto flex min-h-app w-full max-w-[400px] flex-col justify-center px-6 pb-20">
      <div className="rise">
        <span className="text-[17px] font-medium tracking-[-0.02em]">
          Sprout<span className="text-accent">Lab</span>
        </span>
        <p className="mt-3 text-[14px] text-faint">
          Grow records for a small indoor farm.
        </p>
      </div>

      <form
        action={action}
        className="rise mt-12 flex flex-col gap-6"
        style={{ animationDelay: "80ms" }}
      >
        <Field label="Email">
          <input
            name="email"
            type="email"
            autoComplete="username"
            required
            className="h-13 w-full rounded-xl border border-line-soft bg-surface-2 px-4 text-[16px] text-ink placeholder:text-faint focus:border-line focus:outline-none"
          />
        </Field>

        <Field label="Password">
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            required
            className="h-13 w-full rounded-xl border border-line-soft bg-surface-2 px-4 text-[16px] text-ink placeholder:text-faint focus:border-line focus:outline-none"
          />
        </Field>

        {state.error && (
          <p className="text-[13px] text-alert">{state.error}</p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="mt-2 h-[46px] rounded-xl bg-accent text-[14px] font-medium text-accent-ink transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {pending ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </div>
  );
}
