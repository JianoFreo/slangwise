import { useEffect, useRef, useState } from "react";

// Minimal typing for Google Identity Services (https://developers.google.com/identity/gsi/web/reference/js-reference)
interface GsiButtonOptions {
  theme?: "outline" | "filled_blue" | "filled_black";
  size?: "large" | "medium" | "small";
  text?: "signin_with" | "signup_with" | "continue_with";
  shape?: "rectangular" | "pill";
  width?: number;
  logo_alignment?: "left" | "center";
}
declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize(o: { client_id: string; callback: (r: { credential: string }) => void; ux_mode?: "popup"; use_fedcm_for_button?: boolean }): void;
          renderButton(el: HTMLElement, o: GsiButtonOptions): void;
        };
      };
    };
  }
}

export const GOOGLE_CLIENT_ID: string = import.meta.env.VITE_GOOGLE_CLIENT_ID ?? "";

let gsiScript: Promise<void> | null = null;
function loadGsi() {
  gsiScript ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => { gsiScript = null; reject(new Error("gsi")); };
    document.head.appendChild(s);
  });
  return gsiScript;
}

/**
 * Google's own "Sign in with Google" button. Renders nothing when VITE_GOOGLE_CLIENT_ID is unset,
 * so the app still works with password accounts only.
 */
export default function GoogleButton({ text, onCredential, onError }: {
  text: "signin_with" | "signup_with";
  onCredential: (credential: string) => void;
  onError: (message: string) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const cb = useRef(onCredential);
  cb.current = onCredential;
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;
    let cancelled = false;
    loadGsi().then(() => {
      const el = ref.current;
      if (cancelled || !el || !window.google) return;
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: (r) => cb.current(r.credential),
        ux_mode: "popup",
        use_fedcm_for_button: true,
      });
      // Google's button takes a fixed pixel width (max 400)
      window.google.accounts.id.renderButton(el, {
        theme: "outline", size: "large", shape: "pill", text, logo_alignment: "center",
        width: Math.min(400, Math.max(200, Math.round(el.getBoundingClientRect().width))),
      });
    }).catch(() => {
      if (cancelled) return;
      setFailed(true);
      onError("Couldn't load Google sign-in. Check your connection, or use your email instead.");
    });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  if (!GOOGLE_CLIENT_ID || failed) return null;
  return <div ref={ref} className="flex min-h-11 w-full justify-center" />;
}
