"use client";

import { useAnalysis } from "@/context/AnalysisContext";
import { useEffect, useState } from "react";

export function useLocalStorage<T>(
  key: string,
  initialValue: T
): [T, (value: T | ((val: T) => T)) => void, () => void] {
  // Pass initial state function to useState so logic only runs once
  const [storedValue, setStoredValue] = useState<T>(() => {
    if (typeof window === "undefined") {
      return initialValue;
    }
    try {
      const item = window.localStorage.getItem(key);
      if (item === null) {
        return initialValue;
      }

      // Try parsing as JSON
      try {
        return JSON.parse(item);
      } catch {
        // If parsing fails but it's a string, return it as is (for string types)
        // This handles cases where raw strings were stored without JSON.stringify
        if (typeof initialValue === 'string') {
          return item as unknown as T;
        }
        // If it's not a string type but parsing failed, it might be corrupted
        console.warn(`Error parsing localStorage key "${key}":`, item);
        return initialValue;
      }
    } catch (error) {
      console.error(`Error reading localStorage key "${key}":`, error);
      return initialValue;
    }
  });

  // Return a wrapped version of useState's setter function that ...
  // ... persists the new value to localStorage.
  const setValue = (value: T | ((val: T) => T)) => {
    try {
      // Allow value to be a function so we have same API as useState
      const valueToStore =
        value instanceof Function ? value(storedValue) : value;

      // Save state
      setStoredValue(valueToStore);

      // Save to local storage
      if (typeof window !== "undefined") {
        if (typeof valueToStore === 'string') {
          // Check if we should store as raw string or JSON string
          // For consistency with other apps/libs, usually JSON.stringify is safer
          // but if we want to be compatible with raw strings:
          window.localStorage.setItem(key, valueToStore);
        } else {
          window.localStorage.setItem(key, JSON.stringify(valueToStore));
        }
      }
    } catch (error) {
      console.error(`Error setting localStorage key "${key}":`, error);
    }
  };

  const removeValue = () => {
    try {
      if (typeof window !== "undefined") {
        window.localStorage.removeItem(key);
      }
      setStoredValue(initialValue);
    } catch (error) {
      console.error(`Error removing localStorage key "${key}":`, error);
    }
  };

  return [storedValue, setValue, removeValue];
}

// Check for corrupted JSON but preserve raw strings
export function clearCorruptedLocalStorage() {
  if (typeof window === "undefined") return;

  const keysToCheck = [
    "registration-current-step",
    "registration-steps-progress",
    "tiebymin-analysis-data",
    "userToken",
    "accessToken",
    "userId",
    "user_id",
    "id",
    "userEmail",
    "firstName",
    "lastName",
    "analysisResultId",
    "paymentOrderId",
    "capturedImage",
    "uploadedImage",
    "uploadedFaceImage",
    "feedbackSubmitted",
    "feedbackDismissed",
  ];

  let clearedCount = 0;

  keysToCheck.forEach((key) => {
    const item = window.localStorage.getItem(key);
    if (!item) return;

    try {
      JSON.parse(item);
    } catch {
      // Parsing failed. Check if it looks like a valid raw string value we want to keep.
      // For example, tokens and IDs are often alphanumeric strings.
      // If it's a simple string and not empty, we assume it's valid raw data.
      if (typeof item === 'string' && item.trim().length > 0) {
        // Valid raw string, keep it.
        return;
      }

      // If we reach here, it's likely genuinely corrupted or empty garbage
      try {
        console.warn(`Removing corrupted localStorage item: ${key}`);
        window.localStorage.removeItem(key);
        clearedCount++;
      } catch (e) {
        console.error(`Failed to remove key ${key}`, e);
      }
    }
  });

  return clearedCount;
}

export function useRegistrationFlow() {
  const [currentStep, setCurrentStep, removeCurrentStep] = useLocalStorage<number>(
    "registration-current-step",
    1
  );

  const [userId, setUserId, removeUserId] = useLocalStorage<string>(
    "userId",
    ""
  );

  const { analysisData, setAnalysisData } = useAnalysis();

  const clearAll = () => {
    removeCurrentStep();
    removeUserId();
    // For analysisData, we might want to reset it via context or remove its generic key if implemented
  };

  return {
    currentStep,
    setCurrentStep,
    // Map context data to formData interface expected by components
    formData: analysisData,
    setFormData: setAnalysisData,
    userId,
    setUserId,
    analysisData,
    setAnalysisData,
    clearAll,
  };
}