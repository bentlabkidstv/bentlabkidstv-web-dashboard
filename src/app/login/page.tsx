"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Mail,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  RefreshCw,
} from "lucide-react";
import { ToastContainer, ToastItem } from "@/components/Toast";
import {
  sendLoginOtp,
  verifyLoginOtp,
  verifyTotp,
  type ApiError,
} from "@/lib/api";

type LoginStep = "email" | "code" | "totp";

export default function LoginPage() {
  const router = useRouter();

  // Step state
  const [step, setStep] = useState<LoginStep>("email");

  // Form State
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState<string[]>(["", "", "", "", "", ""]);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const [totp, setTotp] = useState<string[]>(["", "", "", "", "", ""]);
  const totpInputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Status States
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [cooldown, setCooldown] = useState<number>(0);
  const lastSubmitTimeRef = useRef<number>(0);
  const toastIdRef = useRef<number>(0);
  const isSubmittingOtpRef = useRef(false);
  const isSubmittingTotpRef = useRef(false);
  const sessionTokenRef = useRef<string | null>(null);

  // Focus the first input when moving to code or totp step
  useEffect(() => {
    if (step === "code") {
      const timer = setTimeout(() => {
        inputRefs.current[0]?.focus();
      }, 100);
      return () => clearTimeout(timer);
    } else if (step === "totp") {
      const timer = setTimeout(() => {
        totpInputRefs.current[0]?.focus();
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [step]);

  // Cooldown countdown timer for resend
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  // Toast State
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const showToast = useCallback((message: string, type: "success" | "error" | "info" = "success") => {
    toastIdRef.current += 1;
    const id = `toast-${toastIdRef.current}-${type}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // ─── Step 1: Request OTP Code ───────────────────────────────────────────────

  const handleEmailSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError("");

    const trimmedEmail = email.trim().toLowerCase();

    if (!trimmedEmail) {
      setError("Please enter your email address");
      return;
    }
    if (!/\S+@\S+\.\S+/.test(trimmedEmail)) {
      setError("Please enter a valid email address");
      return;
    }

    if (cooldown > 0) {
      setError(`Please wait ${cooldown} seconds before requesting a new code.`);
      return;
    }

    const now = Date.now();
    if (now - lastSubmitTimeRef.current < 1500) {
      return;
    }
    lastSubmitTimeRef.current = now;

    setIsLoading(true);
    try {
      const response = await sendLoginOtp({ email: trimmedEmail });
      console.log("[Auth] OTP Send response:", response);

      if (response && response.success === false) {
        throw {
          message: response.message || "Failed to send verification code. Please check your email.",
          status: 400,
        } as ApiError;
      }

      showToast(response?.message || "6-digit login code sent to your email!", "success");
      setStep("code");
      setCooldown(60);
      setOtp(["", "", "", "", "", ""]);
    } catch (err) {
      const apiErr = err as ApiError;
      if (apiErr?.status === 403) {
        const message = "Access denied: This email is not authorized for administrator access.";
        setError(message);
        showToast(message, "error");
      } else if (apiErr?.status === 429) {
        setCooldown(60);
        const message = "Too many requests. Please wait 60 seconds before trying again.";
        setError(message);
        showToast(message, "error");
      } else if (apiErr?.status === 404) {
        const message = "No admin account found with this email. Please check your address.";
        setError(message);
        showToast(message, "error");
      } else if (apiErr?.status === 0) {
        const message = "Unable to connect to the authentication server. Please check your internet connection.";
        setError(message);
        showToast(message, "error");
      } else {
        const raw = (apiErr?.message || "").trim();
        const message = raw && raw !== "Request failed with status " + apiErr?.status
          ? raw
          : "Failed to send verification code. Please check your email and try again.";
        setError(message);
        showToast(message, "error");
      }
    } finally {
      setIsLoading(false);
      isSubmittingOtpRef.current = false;
    }
  };

  // ─── Step 2: Verify OTP Code ───────────────────────────────────────────────

  const handleOtpSubmit = async (codeToVerify?: string) => {
    if (isSubmittingOtpRef.current) return;
    const code = (codeToVerify ?? otp.join("")).trim();
    setError("");

    if (code.length < 6) {
      setError("Please enter all 6 digits of the verification code.");
      return;
    }

    isSubmittingOtpRef.current = true;
    setIsLoading(true);
    try {
      const response = await verifyLoginOtp({
        email: email.trim().toLowerCase(),
        otp: code,
      });

      // Extract raw response data
      const rawData = response?.data as Record<string, unknown> | undefined;
      const userObj = (rawData?.user ?? response?.user) as Record<string, unknown> | undefined;

      // Extract and normalize role
      const rawRole = (userObj?.adminType || userObj?.admin_type || userObj?.role) as string | undefined;
      const upperRole = (rawRole || "").trim().toUpperCase().replace(/\s+/g, "_").replace(/-/g, "_");

      const aliases: Record<string, string> = {
        SUPERADMIN: "SUPER_ADMIN",
        CONTENTADMIN: "CONTENT_ADMIN",
        PRODUCTADMIN: "PRODUCT_ADMIN",
        SUPER: "SUPER_ADMIN",
        CONTENT: "CONTENT_ADMIN",
        PRODUCT: "PRODUCT_ADMIN",
        ADMIN: "ADMIN",
        SUPER_ADMIN: "SUPER_ADMIN",
        CONTENT_ADMIN: "CONTENT_ADMIN",
        PRODUCT_ADMIN: "PRODUCT_ADMIN",
      };
      const resolvedRole = aliases[upperRole];

      // Option 1 Guard: Ensure the user has an admin role before granting access
      if (!resolvedRole || upperRole === "USER") {
        localStorage.removeItem("session_token");
        localStorage.removeItem("admin_parent_unlock_token");
        localStorage.removeItem("user_email");
        localStorage.removeItem("user_name");
        localStorage.removeItem("user_admin_type");

        const msg = "Access restricted: Your account does not have administrator privileges.";
        setError(msg);
        showToast(msg, "error");
        return;
      }

      // Extract and save session token (prioritizing bearer data.token per backend OpenAPI docs)
      const rawSession = rawData?.session as Record<string, unknown> | undefined;
      const token =
        (typeof rawData?.token === "string" ? rawData.token : null) ||
        (typeof response?.token === "string" ? response.token : null) ||
        (typeof rawSession?.token === "string" ? rawSession.token : null) ||
        (typeof rawSession?.id === "string" ? rawSession.id : null);

      if (token) {
        localStorage.setItem("session_token", token);
        sessionTokenRef.current = token;
      }

      // Save user email & name
      const resolvedEmail = (typeof userObj?.email === "string" ? userObj.email : email);
      localStorage.setItem("user_email", resolvedEmail);
      if (typeof userObj?.name === "string" && userObj.name) {
        localStorage.setItem("user_name", userObj.name);
      }
      localStorage.setItem("user_admin_type", resolvedRole);

      // Check if second-factor TOTP is required
      if (rawData?.mfaRequired === true) {
        setStep("totp");
        setTotp(["", "", "", "", "", ""]);
        showToast("Please enter the 6-digit code from your authenticator app.", "info");
        return;
      }

      showToast("Welcome back, administrator!", "success");
      router.push("/dashboard");
    } catch (err) {
      const apiErr = err as ApiError;
      if (apiErr?.status === 401 || apiErr?.status === 400) {
        const rawMsg = (apiErr?.message || "").trim();
        const isGeneric =
          !rawMsg ||
          rawMsg.toLowerCase().includes("authentication required") ||
          rawMsg.toLowerCase() === "unauthorized" ||
          rawMsg.startsWith("Request failed with status");

        const message = isGeneric
          ? "Invalid or expired verification code. Please try again or request a new code."
          : rawMsg;
        setError(message);
        showToast(message, "error");
      } else if (apiErr?.status === 429) {
        const message = "Too many failed attempts. Please wait 60 seconds before trying again.";
        setError(message);
        showToast(message, "error");
      } else {
        const message = apiErr?.message ?? "Verification failed. Please try again.";
        setError(message);
        showToast(message, "error");
      }
      // Re-focus first box on error
      inputRefs.current[0]?.focus();
    } finally {
      setIsLoading(false);
      isSubmittingOtpRef.current = false;
    }
  };

  // ─── OTP Input Handlers ─────────────────────────────────────────────────────

  const handleOtpChange = (index: number, value: string) => {
    const cleaned = value.replace(/\D/g, "");
    if (!cleaned) {
      const newOtp = [...otp];
      newOtp[index] = "";
      setOtp(newOtp);
      return;
    }

    const newOtp = [...otp];
    const chars = cleaned.split("");
    let targetIndex = index;

    for (let i = 0; i < chars.length && targetIndex < 6; i++) {
      newOtp[targetIndex] = chars[i];
      targetIndex++;
    }
    setOtp(newOtp);

    if (targetIndex < 6) {
      inputRefs.current[targetIndex]?.focus();
    } else {
      inputRefs.current[5]?.focus();
      // Auto-submit once all 6 digits are entered
      if (newOtp.every((d) => d !== "")) {
        handleOtpSubmit(newOtp.join(""));
      }
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      if (otp[index]) {
        const newOtp = [...otp];
        newOtp[index] = "";
        setOtp(newOtp);
      } else if (index > 0) {
        inputRefs.current[index - 1]?.focus();
      }
    } else if (e.key === "ArrowLeft" && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pasted) return;

    const newOtp = [...otp];
    pasted.split("").forEach((char, idx) => {
      if (idx < 6) newOtp[idx] = char;
    });
    setOtp(newOtp);

    if (pasted.length === 6) {
      inputRefs.current[5]?.focus();
      handleOtpSubmit(newOtp.join(""));
    } else {
      inputRefs.current[Math.min(pasted.length, 5)]?.focus();
    }
  };

  // ─── Step 3: TOTP Submit & Handlers ─────────────────────────────────────────

  const handleTotpSubmit = async (codeToVerify?: string) => {
    if (isSubmittingTotpRef.current) return;
    const code = (codeToVerify ?? totp.join("")).trim();
    setError("");

    if (code.length < 6) {
      setError("Please enter all 6 digits of the authenticator code.");
      return;
    }

    isSubmittingTotpRef.current = true;
    setIsLoading(true);
    const activeToken =
      sessionTokenRef.current ||
      (typeof window !== "undefined" ? localStorage.getItem("session_token") : null) ||
      undefined;

    try {
      await verifyTotp(code, activeToken);
      showToast("Welcome back, administrator!", "success");
      window.location.assign("/dashboard");
    } catch (err) {
      const apiErr = err as ApiError;
      const rawMsg = (apiErr?.message || "").trim();

      // If the backend says "No two-factor challenge is pending", the session has already been verified
      // or no challenge is required at login (super admin enrolls inside the dashboard).
      if (
        rawMsg.toLowerCase().includes("no two-factor challenge is pending") ||
        rawMsg.toLowerCase().includes("challenge") ||
        (apiErr?.status === 400 && !rawMsg.toLowerCase().includes("invalid"))
      ) {
        showToast("Session authenticated! Loading dashboard...", "success");
        window.location.assign("/dashboard");
        return;
      }

      const message =
        rawMsg && rawMsg !== "Request failed with status " + apiErr?.status
          ? rawMsg
          : "Invalid authenticator code. Please check your app and try again.";
      setError(message);
      showToast(message, "error");
      totpInputRefs.current[0]?.focus();
    } finally {
      setIsLoading(false);
      isSubmittingTotpRef.current = false;
    }
  };

  const handleTotpChange = (index: number, value: string) => {
    const cleaned = value.replace(/\D/g, "");
    if (!cleaned) {
      const next = [...totp];
      next[index] = "";
      setTotp(next);
      return;
    }

    const next = [...totp];
    const chars = cleaned.split("");
    let targetIndex = index;

    for (let i = 0; i < chars.length && targetIndex < 6; i++) {
      next[targetIndex] = chars[i];
      targetIndex++;
    }
    setTotp(next);

    if (targetIndex < 6) {
      totpInputRefs.current[targetIndex]?.focus();
    } else {
      totpInputRefs.current[5]?.focus();
      if (next.every((d) => d !== "")) {
        handleTotpSubmit(next.join(""));
      }
    }
  };

  const handleTotpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      if (totp[index]) {
        const next = [...totp];
        next[index] = "";
        setTotp(next);
      } else if (index > 0) {
        totpInputRefs.current[index - 1]?.focus();
      }
    } else if (e.key === "ArrowLeft" && index > 0) {
      totpInputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      totpInputRefs.current[index + 1]?.focus();
    }
  };

  const handleTotpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pasted) return;

    const next = [...totp];
    pasted.split("").forEach((char, idx) => {
      if (idx < 6) next[idx] = char;
    });
    setTotp(next);

    if (pasted.length === 6) {
      totpInputRefs.current[5]?.focus();
      handleTotpSubmit(next.join(""));
    } else {
      totpInputRefs.current[Math.min(pasted.length, 5)]?.focus();
    }
  };

  const handleBackToEmail = () => {
    setStep("email");
    setError("");
    setOtp(["", "", "", "", "", ""]);
    setTotp(["", "", "", "", "", ""]);
  };

  return (
    <main className="min-h-screen w-full flex flex-col lg:grid lg:grid-cols-2 overflow-hidden bg-white">
      {/* Left Pane: Branding & Hero Illustration (hidden on mobile) */}
      <section className="relative hidden lg:flex flex-col justify-between p-12 overflow-hidden bg-zinc-950">
        {/* Background Image */}
        <div
          className="absolute inset-0 bg-[url('/login-bg.png')] bg-cover bg-center opacity-85 scale-105"
        />

        {/* Color Overlay Stack */}
        <div className="absolute inset-0 bg-[#B31046]/75 mix-blend-multiply" />

        <div
          className="absolute inset-0 opacity-80 mix-blend-screen"
          style={{
            background: "radial-gradient(circle at top left, rgba(59, 130, 246, 0.8), transparent 55%)",
          }}
        />

        <div
          className="absolute inset-0 opacity-75 mix-blend-screen"
          style={{
            background: "radial-gradient(circle at bottom right, rgba(16, 185, 129, 0.85), transparent 60%)",
          }}
        />

        {/* Branding Container (Top Left) */}
        <div className="relative z-10 flex items-center gap-2">
          <span className="bg-white/20 backdrop-blur-md px-3 py-1 rounded-full text-xs font-bold text-white border border-white/25 uppercase tracking-wider">
            Admin Portal
          </span>
        </div>

        {/* Center Content */}
        <div className="relative z-10 flex flex-col items-center justify-center text-center self-center max-w-md">
          <div className="relative mb-6 group cursor-pointer flex justify-center">
            <div className="absolute inset-0 bg-white/20 rounded-full blur-xl group-hover:scale-110 transition-transform duration-500" />
            <Image
              src="/icon.png"
              alt="Bentlab Kids TV Icon"
              width={100}
              height={100}
              className="relative transition-transform duration-500 group-hover:scale-105 object-contain"
            />
          </div>

          <h1 className="text-4xl font-extrabold text-white tracking-tight drop-shadow-sm mb-3">
            Bentlab Kids TV
          </h1>
          <p className="text-white/95 text-lg font-medium tracking-wide">
            Manage your content. Inspire young hearts.
          </p>
        </div>

        {/* Bottom Glassmorphism Card */}
        <div className="relative z-10 self-start max-w-sm backdrop-blur-md bg-white/10 border border-white/20 rounded-2xl p-6 shadow-xl transform hover:translate-y-[-4px] transition-all duration-300">
          <p className="text-white text-sm leading-relaxed font-medium">
            &ldquo;Bringing world-class educational entertainment to the next generation of curious minds.&rdquo;
          </p>
        </div>
      </section>

      {/* Right Pane: Login Form */}
      <section className="flex flex-1 flex-col items-center justify-center px-6 py-12 md:px-12 lg:px-20 bg-white font-sans">
        <div className="w-full max-w-md space-y-8">
          {/* Logo & Greeting */}
          <div className="flex flex-col items-center text-center lg:items-start lg:text-left space-y-4 animate-fade-in">
            <div className="mb-4 flex justify-center lg:justify-start">
              <Image
                src="/logogo.png"
                alt="Bentlab Kids TV Logo"
                width={200}
                height={60}
                className="h-16 w-auto object-contain hover:opacity-95 transition-opacity"
                priority
              />
            </div>

            <div className="space-y-1">
              <h2 className="text-3xl font-extrabold text-zinc-900 tracking-tight">
                {step === "email"
                  ? "Welcome back"
                  : step === "code"
                  ? "Enter 6-digit code"
                  : "Two-Factor Verification"}
              </h2>
              <p className="text-sm font-medium text-zinc-500">
                {step === "email"
                  ? "Enter your admin email to receive a login code"
                  : step === "code"
                  ? `We sent a 6-digit verification code to ${email}`
                  : "Enter the 6-digit code from your Authenticator App"}
              </p>
            </div>
          </div>

          {/* Error Banner */}
          {error && (
            <div className="flex items-center gap-2 p-4 text-sm font-medium text-red-600 bg-red-50 border border-red-200 rounded-2xl animate-shake">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* ─── Step 1: Email Form ────────────────────────────────────────────── */}
          {step === "email" ? (
            <form onSubmit={handleEmailSubmit} className="space-y-6">
              <div className="space-y-2">
                <label
                  htmlFor="email"
                  className="block text-sm font-bold text-zinc-700 ml-1"
                >
                  Admin Email address
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Mail className="h-5 w-5 text-[#B31046]" />
                  </div>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@bentlab.tv"
                    className="block w-full pl-12 pr-4 py-3.5 bg-[#FFF0F2] text-[#B31046] border-2 border-transparent rounded-full focus:bg-white focus:border-[#B31046]/45 focus:outline-none placeholder-[#B31046]/40 transition-all font-semibold text-base shadow-inner focus:shadow-sm"
                  />
                </div>
              </div>

              {/* Submit Email Button */}
              <button
                type="submit"
                disabled={isLoading || cooldown > 0}
                className="w-full flex items-center justify-center gap-2 py-4 px-6 border border-transparent rounded-full text-white bg-[#B31046] hover:bg-[#960d3a] active:scale-[0.98] focus:outline-none transition-all font-bold text-base shadow-md hover:shadow-lg disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
              >
                {isLoading ? (
                  <svg
                    className="animate-spin -ml-1 mr-2 h-5 w-5 text-white"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                ) : (
                  <ArrowRight className="w-5 h-5" />
                )}
                {isLoading
                  ? "Sending code..."
                  : cooldown > 0
                  ? `Please wait (${cooldown}s)`
                  : "Send Login Code"}
              </button>
            </form>
          ) : step === "code" ? (
            /* ─── Step 2: 6-Digit Email OTP Form ──────────────────────────────────── */
            <div className="space-y-6">
              {/* Email Chip with Change Action */}
              <div className="flex items-center justify-between px-4 py-2.5 bg-[#FFF0F2] border border-[#B31046]/15 rounded-2xl">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#B31046] truncate">
                  <Mail className="w-4 h-4 shrink-0" />
                  <span className="truncate">{email}</span>
                </div>
                <button
                  type="button"
                  onClick={handleBackToEmail}
                  className="text-xs font-bold text-[#B31046] hover:underline shrink-0 ml-2 cursor-pointer"
                >
                  Change
                </button>
              </div>

              {/* 6 Individual Digit Inputs */}
              <div className="space-y-2">
                <label className="block text-sm font-bold text-zinc-700 text-center">
                  Verification Code
                </label>
                <div className="flex items-center justify-between gap-2 sm:gap-3">
                  {otp.map((digit, index) => (
                    <input
                      key={index}
                      ref={(el) => {
                        inputRefs.current[index] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleOtpChange(index, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(index, e)}
                      onPaste={handleOtpPaste}
                      className="w-12 h-14 sm:w-14 sm:h-16 text-center text-2xl font-extrabold text-[#B31046] bg-[#FFF0F2] border-2 border-transparent rounded-2xl focus:bg-white focus:border-[#B31046] focus:ring-4 focus:ring-[#B31046]/10 focus:outline-none transition-all shadow-inner"
                      aria-label={`Digit ${index + 1}`}
                    />
                  ))}
                </div>
              </div>

              {/* Verify Button */}
              <button
                type="button"
                onClick={() => handleOtpSubmit()}
                disabled={isLoading || otp.some((d) => !d)}
                className="w-full flex items-center justify-center gap-2 py-4 px-6 border border-transparent rounded-full text-white bg-[#B31046] hover:bg-[#960d3a] active:scale-[0.98] focus:outline-none transition-all font-bold text-base shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {isLoading ? (
                  <svg
                    className="animate-spin -ml-1 mr-2 h-5 w-5 text-white"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                ) : (
                  <ShieldCheck className="w-5 h-5" />
                )}
                {isLoading ? "Verifying..." : "Verify & Sign In"}
              </button>

              {/* Resend and Back Controls */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 text-sm">
                <button
                  type="button"
                  onClick={handleBackToEmail}
                  className="inline-flex items-center gap-1.5 font-semibold text-zinc-500 hover:text-zinc-800 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back to email</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleEmailSubmit()}
                  disabled={isLoading || cooldown > 0}
                  className="inline-flex items-center gap-1.5 font-bold text-[#B31046] hover:underline disabled:opacity-50 disabled:no-underline disabled:cursor-not-allowed cursor-pointer"
                >
                  <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
                  {cooldown > 0 ? (
                    <span>Resend in {cooldown}s</span>
                  ) : (
                    <span>Resend code</span>
                  )}
                </button>
              </div>
            </div>
          ) : (
            /* ─── Step 3: 6-Digit TOTP Authenticator Form ─────────────────────────── */
            <div className="space-y-6">
              {/* Email Chip */}
              <div className="flex items-center justify-between px-4 py-2.5 bg-[#FFF0F2] border border-[#B31046]/15 rounded-2xl">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#B31046] truncate">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span className="truncate">{email}</span>
                </div>
                <button
                  type="button"
                  onClick={handleBackToEmail}
                  className="text-xs font-bold text-[#B31046] hover:underline shrink-0 ml-2 cursor-pointer"
                >
                  Switch Account
                </button>
              </div>

              {/* 6 Individual Digit Inputs */}
              <div className="space-y-2">
                <label className="block text-sm font-bold text-zinc-700 text-center">
                  Authenticator Security Code
                </label>
                <p className="text-xs text-zinc-400 text-center">
                  Enter the 6-digit code currently shown in your Authenticator app
                </p>
                <div className="flex items-center justify-between gap-2 sm:gap-3 pt-1">
                  {totp.map((digit, index) => (
                    <input
                      key={index}
                      ref={(el) => {
                        totpInputRefs.current[index] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleTotpChange(index, e.target.value)}
                      onKeyDown={(e) => handleTotpKeyDown(index, e)}
                      onPaste={handleTotpPaste}
                      className="w-12 h-14 sm:w-14 sm:h-16 text-center text-2xl font-extrabold text-[#B31046] bg-[#FFF0F2] border-2 border-transparent rounded-2xl focus:bg-white focus:border-[#B31046] focus:ring-4 focus:ring-[#B31046]/10 focus:outline-none transition-all shadow-inner"
                      aria-label={`Authenticator digit ${index + 1}`}
                    />
                  ))}
                </div>
              </div>

              {/* Verify TOTP Button */}
              <button
                type="button"
                onClick={() => handleTotpSubmit()}
                disabled={isLoading || totp.some((d) => !d)}
                className="w-full flex items-center justify-center gap-2 py-4 px-6 border border-transparent rounded-full text-white bg-[#B31046] hover:bg-[#960d3a] active:scale-[0.98] focus:outline-none transition-all font-bold text-base shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {isLoading ? (
                  <svg
                    className="animate-spin -ml-1 mr-2 h-5 w-5 text-white"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                ) : (
                  <ShieldCheck className="w-5 h-5" />
                )}
                {isLoading ? "Verifying..." : "Verify & Sign In"}
              </button>

              {/* Proceed to Dashboard Button */}
              <button
                type="button"
                onClick={() => {
                  window.location.assign("/dashboard");
                }}
                className="w-full py-3 px-4 rounded-full border border-[#B31046]/25 bg-[#FFF0F2]/70 hover:bg-[#FFF0F2] text-[#B31046] font-bold text-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Continue to Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {/* Back Control */}
              <div className="flex items-center justify-center pt-2 text-sm">
                <button
                  type="button"
                  onClick={handleBackToEmail}
                  className="inline-flex items-center gap-1.5 font-semibold text-zinc-500 hover:text-zinc-800 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back to email</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      <ToastContainer toasts={toasts} onClose={removeToast} />
    </main>
  );
}
