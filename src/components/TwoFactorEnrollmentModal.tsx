"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import {
  ShieldCheck,
  Copy,
  Check,
  AlertCircle,
  KeyRound,
  CheckCircle2,
  RefreshCw,
} from "lucide-react";
import { startTotpEnrollment, activateTotp, type ApiError } from "@/lib/api";

interface TwoFactorEnrollmentModalProps {
  forceOpen?: boolean;
  onClose?: () => void;
}

export default function TwoFactorEnrollmentModal({
  forceOpen = false,
  onClose,
}: TwoFactorEnrollmentModalProps) {
  const [isOpen, setIsOpen] = useState(() => {
    if (forceOpen) return true;
    if (typeof window !== "undefined") {
      return window.sessionStorage.getItem("totp_enrollment_required") === "true";
    }
    return false;
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isActivating, setIsActivating] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const [secret, setSecret] = useState("");
  const [otpauthUri, setOtpauthUri] = useState("");
  const [copied, setCopied] = useState(false);

  // 6-digit code state
  const [digits, setDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Listen for the custom 403 event dispatched by apiFetch
  useEffect(() => {
    const handleRequired = () => {
      setIsOpen(true);
    };

    window.addEventListener("totp-enrollment-required", handleRequired);
    return () => {
      window.removeEventListener("totp-enrollment-required", handleRequired);
    };
  }, []);

  // Fetch enrollment secret when modal opens
  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;

    const fetchKeys = async () => {
      await Promise.resolve();
      if (!isMounted) return;

      setIsLoading(true);
      setError("");

      try {
        const res = await startTotpEnrollment();
        if (!isMounted) return;
        if (res?.data) {
          setSecret(res.data.secret || "");
          setOtpauthUri(res.data.otpauthUri || "");
        }
      } catch (err: unknown) {
        if (!isMounted) return;
        const apiErr = err as ApiError;
        setError(apiErr?.message || "Failed to initiate two-factor enrollment.");
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void fetchKeys();

    return () => {
      isMounted = false;
    };
  }, [isOpen]);

  const handleCopySecret = async () => {
    if (!secret) return;
    try {
      await navigator.clipboard.writeText(secret);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleDigitChange = (index: number, val: string) => {
    const cleaned = val.replace(/\D/g, "");
    if (!cleaned) {
      const next = [...digits];
      next[index] = "";
      setDigits(next);
      return;
    }

    const next = [...digits];
    const chars = cleaned.split("");
    let target = index;

    for (let i = 0; i < chars.length && target < 6; i++) {
      next[target] = chars[i];
      target++;
    }
    setDigits(next);

    if (target < 6) {
      inputRefs.current[target]?.focus();
    } else {
      inputRefs.current[5]?.focus();
      if (next.every((d) => d !== "")) {
        handleActivate(next.join(""));
      }
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      if (digits[index]) {
        const next = [...digits];
        next[index] = "";
        setDigits(next);
      } else if (index > 0) {
        inputRefs.current[index - 1]?.focus();
      }
    } else if (e.key === "ArrowLeft" && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pasted) return;

    const next = [...digits];
    pasted.split("").forEach((c, i) => {
      if (i < 6) next[i] = c;
    });
    setDigits(next);

    if (pasted.length === 6) {
      inputRefs.current[5]?.focus();
      handleActivate(next.join(""));
    } else {
      inputRefs.current[Math.min(pasted.length, 5)]?.focus();
    }
  };

  const handleActivate = async (codeToSubmit?: string) => {
    const code = (codeToSubmit ?? digits.join("")).trim();
    setError("");

    if (code.length < 6) {
      setError("Please enter the full 6-digit code from your authenticator app.");
      return;
    }

    setIsActivating(true);
    try {
      await activateTotp(code);
      setSuccess(true);
      if (typeof window !== "undefined") {
        window.sessionStorage.removeItem("totp_enrollment_required");
      }

      // Auto-reload after 1.5 seconds so all dashboard data refetches with the newly activated 2FA!
      setTimeout(() => {
        setIsOpen(false);
        if (onClose) onClose();
        window.location.reload();
      }, 1500);
    } catch (err: unknown) {
      const apiErr = err as ApiError;
      setError(apiErr?.message || "Invalid authenticator code. Please check your app and try again.");
      inputRefs.current[0]?.focus();
    } finally {
      setIsActivating(false);
    }
  };

  if (!isOpen) return null;

  const qrImageUrl = otpauthUri
    ? `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(otpauthUri)}`
    : "";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/70 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-zinc-100 overflow-hidden">
        {/* Header Ribbon */}
        <div className="bg-[#B31046] px-6 py-5 text-white flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="text-lg font-bold">Two-Factor Authentication Required</h2>
            <p className="text-xs text-white/80">
              Super Administrator security enrollment
            </p>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 sm:p-8 space-y-6 max-h-[80vh] overflow-y-auto">
          {success ? (
            <div className="py-8 flex flex-col items-center text-center space-y-3">
              <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center border-4 border-emerald-100 text-emerald-600 animate-bounce">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <h3 className="text-xl font-extrabold text-zinc-900">
                Two-Factor Enrolled!
              </h3>
              <p className="text-sm text-zinc-500 max-w-xs">
                Your account is now secured with two-factor authentication. Unlocking your dashboard...
              </p>
            </div>
          ) : (
            <>
              {error && (
                <div className="flex items-center gap-2 p-3.5 text-sm font-medium text-red-600 bg-red-50 border border-red-200 rounded-2xl">
                  <AlertCircle className="w-5 h-5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {isLoading ? (
                <div className="py-12 flex flex-col items-center justify-center space-y-3 text-zinc-400">
                  <RefreshCw className="w-8 h-8 animate-spin text-[#B31046]" />
                  <p className="text-sm font-semibold">Generating security keys...</p>
                </div>
              ) : (
                <>
                  {/* Step 1: Scan QR */}
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-sm font-bold text-zinc-800">
                      <span className="w-6 h-6 rounded-full bg-[#B31046] text-white flex items-center justify-center text-xs">
                        1
                      </span>
                      <span>Scan with your Authenticator App</span>
                    </div>

                    <p className="text-xs text-zinc-500 pl-8">
                      Open Google Authenticator, Microsoft Authenticator, Authy, or 1Password and scan this QR code:
                    </p>

                    {qrImageUrl && (
                      <div className="flex justify-center py-2">
                        <div className="p-3 bg-white border-2 border-zinc-100 rounded-2xl shadow-sm">
                          <Image
                            src={qrImageUrl}
                            alt="TOTP Enrollment QR Code"
                            width={180}
                            height={180}
                            className="rounded-xl"
                            unoptimized
                          />
                        </div>
                      </div>
                    )}

                    {/* Manual Entry Key */}
                    {secret && (
                      <div className="pl-8 pt-1">
                        <p className="text-xs font-semibold text-zinc-400 mb-1">
                          Can&apos;t scan? Enter this key manually:
                        </p>
                        <div className="flex items-center gap-2 bg-[#FFF0F2] border border-[#B31046]/20 px-3 py-2 rounded-xl text-xs font-mono font-bold text-[#B31046]">
                          <KeyRound className="w-4 h-4 shrink-0 text-[#B31046]" />
                          <span className="truncate tracking-wider flex-1">{secret}</span>
                          <button
                            type="button"
                            onClick={handleCopySecret}
                            className="hover:opacity-75 transition-opacity cursor-pointer p-1"
                            title="Copy key"
                          >
                            {copied ? (
                              <Check className="w-4 h-4 text-emerald-600" />
                            ) : (
                              <Copy className="w-4 h-4 text-[#B31046]" />
                            )}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Step 2: Confirm 6-digit code */}
                  <div className="space-y-3 pt-3 border-t border-zinc-100">
                    <div className="flex items-center gap-2 text-sm font-bold text-zinc-800">
                      <span className="w-6 h-6 rounded-full bg-[#B31046] text-white flex items-center justify-center text-xs">
                        2
                      </span>
                      <span>Enter the 6-digit code from the app</span>
                    </div>

                    <div className="flex items-center justify-between gap-2 sm:gap-3 py-2">
                      {digits.map((digit, index) => (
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
                          onChange={(e) => handleDigitChange(index, e.target.value)}
                          onKeyDown={(e) => handleKeyDown(index, e)}
                          onPaste={handlePaste}
                          className="w-11 h-14 sm:w-12 sm:h-14 text-center text-2xl font-extrabold text-[#B31046] bg-[#FFF0F2] border-2 border-transparent rounded-2xl focus:bg-white focus:border-[#B31046] focus:ring-4 focus:ring-[#B31046]/10 focus:outline-none transition-all shadow-inner"
                          aria-label={`Authenticator digit ${index + 1}`}
                        />
                      ))}
                    </div>

                    {/* Activate Button */}
                    <button
                      type="button"
                      onClick={() => handleActivate()}
                      disabled={isActivating || digits.some((d) => !d)}
                      className="w-full flex items-center justify-center gap-2 py-3.5 px-6 rounded-full text-white bg-[#B31046] hover:bg-[#960d3a] active:scale-[0.98] focus:outline-none transition-all font-bold text-sm shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                    >
                      {isActivating ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          <span>Activating...</span>
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="w-4 h-4" />
                          <span>Activate &amp; Unlock Dashboard</span>
                        </>
                      )}
                    </button>
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
