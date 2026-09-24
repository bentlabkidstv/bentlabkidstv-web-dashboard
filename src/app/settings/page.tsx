"use client";

import React, { useState, useEffect } from "react";
import {
  Store,
  Banknote,
  Truck,
  MapPin,
  Globe,
  Plane,
  X,
  Plus,
  Image as ImageIcon,
  Check,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import { ToastContainer, ToastItem } from "@/components/Toast";
import { StoreSettings, getStoredSettings, saveStoredSettings } from "@/lib/settings-data";
import { getStoreSettings, updateStoreSettings, StoreSettingsApiData } from "@/lib/api";
import MediaSelectModal, { MediaFile } from "@/components/MediaSelectModal";

function mapApiToSettings(api: StoreSettingsApiData, local: StoreSettings): StoreSettings {
  let returnWindow = "30 Days";
  if (api.returnWindowDays === 14) returnWindow = "14 Days";
  else if (api.returnWindowDays === 60) returnWindow = "60 Days";

  let returnProcessingTime = "3-5 Days";
  if (api.processingDaysMin === 1 && api.processingDaysMax === 2) returnProcessingTime = "1-2 Days";
  else if (api.processingDaysMin === 7 && api.processingDaysMax === 10) returnProcessingTime = "7-10 Days";

  let defaultOrderStatus = "Pending";
  if (api.defaultOrderStatus === "PROCESSING") defaultOrderStatus = "Processing";
  else if (api.defaultOrderStatus === "DELIVERED") defaultOrderStatus = "Delivered";

  return {
    ...local,
    storeName: api.name || "",
    contactEmail: api.email || "",
    phone: api.phone || "",
    website: api.website || "",
    physicalAddress: api.address || "",
    defaultCurrency: api.defaultCurrency || "USD",
    autoDetectLocation: api.autoDetectLocationAndCurrency,
    allowManualCurrency: api.allowManualCurrencySwitching,
    logoUrl: api.logoUrl || "/logo-placeholder.png",
    baseDeliveryFee: api.baseDeliveryFee,
    enableFreeDelivery: api.freeDeliveryEnabled,
    freeDeliveryThreshold: api.freeDeliveryThreshold,
    returnPolicySummary: api.refundPolicy || "",
    returnWindow,
    returnProcessingTime,
    defaultOrderStatus,
    autoUpdateInventory: api.autoUpdateInventory,
  };
}

function mapSettingsToApi(settings: StoreSettings): Partial<Omit<StoreSettingsApiData, "id" | "createdAt" | "updatedAt" | "lastUpdatedBy">> {
  let returnWindowDays = 30;
  if (settings.returnWindow === "14 Days") returnWindowDays = 14;
  else if (settings.returnWindow === "60 Days") returnWindowDays = 60;

  let processingDaysMin = 3;
  let processingDaysMax = 5;
  if (settings.returnProcessingTime === "1-2 Days") {
    processingDaysMin = 1;
    processingDaysMax = 2;
  } else if (settings.returnProcessingTime === "7-10 Days") {
    processingDaysMin = 7;
    processingDaysMax = 10;
  }

  const defaultOrderStatus = settings.defaultOrderStatus.toUpperCase();

  return {
    name: settings.storeName,
    email: settings.contactEmail,
    phone: settings.phone,
    website: settings.website,
    address: settings.physicalAddress,
    defaultCurrency: settings.defaultCurrency,
    autoDetectLocationAndCurrency: settings.autoDetectLocation,
    allowManualCurrencySwitching: settings.allowManualCurrency,
    logoUrl: settings.logoUrl,
    baseDeliveryFee: settings.baseDeliveryFee,
    freeDeliveryEnabled: settings.enableFreeDelivery,
    freeDeliveryThreshold: settings.freeDeliveryThreshold,
    refundPolicy: settings.returnPolicySummary,
    returnWindowDays,
    processingDaysMin,
    processingDaysMax,
    defaultOrderStatus,
    autoUpdateInventory: settings.autoUpdateInventory,
  };
}

// Helper to format currency
const formatNaira = (amount: number) => {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount).replace("NGN", "₦");
};

export default function AccountSettingsPage() {
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  
  // Add Currency modal/popover state
  const [isAddCurrencyOpen, setIsAddCurrencyOpen] = useState(false);
  const [newCurrencyInput, setNewCurrencyInput] = useState("");

  // Media selection modal state
  const [isMediaModalOpen, setIsMediaModalOpen] = useState(false);

  // Load settings on mount
  useEffect(() => {
    async function loadSettings() {
      try {
        const localData = getStoredSettings();
        const apiRes = await getStoreSettings();
        if (apiRes && apiRes.success && apiRes.data) {
          const merged = mapApiToSettings(apiRes.data, localData);
          setSettings(merged);
        } else {
          setSettings(localData);
        }
      } catch (e) {
        console.error("Failed to load settings from API, falling back to local storage", e);
        setSettings(getStoredSettings());
      }
    }
    loadSettings();
  }, []);

  const addToast = (type: "success" | "error" | "info", message: string) => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Generic change handlers
  const handleInputChange = (field: keyof StoreSettings, value: any) => {
    if (!settings) return;
    setSettings({
      ...settings,
      [field]: value,
    });
  };

  const handleCheckboxToggle = (field: "availableMethods" | "returnEligibility", option: string) => {
    if (!settings) return;
    const currentList = settings[field] as string[];
    const updatedList = currentList.includes(option)
      ? currentList.filter((item) => item !== option)
      : [...currentList, option];
    
    setSettings({
      ...settings,
      [field]: updatedList,
    });
  };

  const handleAddCurrency = () => {
    if (!settings || !newCurrencyInput.trim()) return;
    const cleanCode = newCurrencyInput.trim().toUpperCase();
    
    if (settings.supportedCurrencies.includes(cleanCode)) {
      addToast("error", `${cleanCode} is already a supported currency`);
      return;
    }
    
    if (cleanCode.length !== 3) {
      addToast("error", "Currency code must be exactly 3 letters");
      return;
    }

    setSettings({
      ...settings,
      supportedCurrencies: [...settings.supportedCurrencies, cleanCode],
    });
    setNewCurrencyInput("");
    setIsAddCurrencyOpen(false);
    addToast("success", `Added currency ${cleanCode}`);
  };

  const handleRemoveCurrency = (code: string) => {
    if (!settings) return;
    if (settings.defaultCurrency === code) {
      addToast("error", `Cannot remove default currency (${code})`);
      return;
    }
    setSettings({
      ...settings,
      supportedCurrencies: settings.supportedCurrencies.filter((c) => c !== code),
    });
    addToast("info", `Removed currency ${code}`);
  };

  const handleSaveChanges = async () => {
    if (!settings) return;
    // Validate email
    if (settings.contactEmail && !settings.contactEmail.includes("@")) {
      addToast("error", "Please enter a valid store contact email");
      return;
    }

    try {
      const apiPayload = mapSettingsToApi(settings);
      const res = await updateStoreSettings(apiPayload);
      if (res.success) {
        saveStoredSettings(settings);
        addToast("success", "Settings changes saved successfully!");
      } else {
        addToast("error", "Failed to save settings to server.");
      }
    } catch (err: any) {
      console.error("Failed to update store settings:", JSON.stringify(err));
      const validationDetails = err?.errors && Array.isArray(err.errors)
        ? ": " + err.errors.map((e: any) => `${e.path || e.field || ""}: ${e.message || ""}`).join(", ")
        : "";
      addToast("error", (err?.message || "Failed to update store settings") + validationDetails);
    }
  };

  const handleCancel = async () => {
    try {
      const localData = getStoredSettings();
      const apiRes = await getStoreSettings();
      if (apiRes && apiRes.success && apiRes.data) {
        const merged = mapApiToSettings(apiRes.data, localData);
        setSettings(merged);
        addToast("info", "Settings reverted to last saved state");
      } else {
        setSettings(localData);
        addToast("info", "Settings reverted to last saved state");
      }
    } catch (e) {
      setSettings(getStoredSettings());
      addToast("info", "Settings reverted to last saved state");
    }
  };

  const handleReplaceLogo = () => {
    setIsMediaModalOpen(true);
  };

  const handleMediaConfirm = (media: MediaFile) => {
    if (media.url) {
      handleInputChange("logoUrl", media.url);
    }
    setIsMediaModalOpen(false);
  };

  if (!settings) {
    return (
      <div className="min-h-screen bg-[#F8F9FC] flex flex-col items-center justify-center p-6 text-center">
        <div className="w-8 h-8 rounded-full border-4 border-[#B31046] border-t-transparent animate-spin mb-4" />
        <h2 className="text-sm font-bold text-zinc-700">Loading configurations...</h2>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-[#F8F9FC] p-8 space-y-6 font-sans relative">
      <ToastContainer toasts={toasts} onClose={removeToast} />

      {/* ── Header ── */}
      <header className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-zinc-900 tracking-tight">Account Settings</h1>
          <p className="text-xs font-semibold text-zinc-500 mt-1 max-w-xl leading-relaxed">
            Settings module is currently disabled for future updates.
          </p>
        </div>
      </header>

      {/* Disabled Feature Banner */}
      <div className="bg-white rounded-3xl p-12 border border-zinc-100 shadow-sm text-center max-w-xl mx-auto my-12 space-y-3">
        <div className="w-12 h-12 rounded-2xl bg-zinc-100 flex items-center justify-center text-zinc-400 mx-auto">
          <Store className="w-6 h-6" />
        </div>
        <h2 className="text-base font-extrabold text-zinc-800">Settings Temporarily Disabled</h2>
        <p className="text-xs font-semibold text-zinc-400 leading-relaxed">
          The settings management module has been paused for upcoming releases. All configurations remain safely preserved.
        </p>
      </div>

      {/* SETTINGS PAGE TEMPORARILY DISABLED FOR FUTURE UPDATES
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white rounded-3xl p-6 border border-zinc-100 shadow-sm space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[#FFF0F2] flex items-center justify-center text-[#B31046] shrink-0">
                <Store className="w-5 h-5" />
              </div>
              <h2 className="text-base font-extrabold text-zinc-800 tracking-tight">Platform Information</h2>
            </div>
            ...
          </div>
        </div>
      </div>
      */}
    </div>
  );
}
