import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import crypto from "crypto";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatMoney(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatNumber(n: number): string {
  return new Intl.NumberFormat("en-US").format(n);
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function generatePlayerCode(seq?: number): string {
  if (typeof seq === "number") {
    return `CST-${String(seq).padStart(6, "0")}`;
  }
  const n = crypto.randomInt(100000, 999999);
  return `CST-${n}`;
}

export function generateShortCode(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
}

export function getPeriodKey(type: "DAILY" | "WEEKLY" | "MONTHLY" | "ALL", date = new Date()): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  if (type === "DAILY") return `${y}-${m}-${d}`;
  if (type === "MONTHLY") return `${y}-${m}`;
  if (type === "WEEKLY") {
    const start = new Date(Date.UTC(y, 0, 1));
    const diff = Math.floor((date.getTime() - start.getTime()) / 86400000);
    const week = String(Math.ceil((diff + start.getUTCDay() + 1) / 7)).padStart(2, "0");
    return `${y}-W${week}`;
  }
  return "ALL";
}

export function difficultyLabel(diff: string): string {
  switch (diff) {
    case "EASY":
      return "Easy";
    case "MEDIUM":
      return "Medium";
    case "HARD":
      return "Hard";
    case "EXPERT":
      return "Expert";
    default:
      return diff;
  }
}

export function timeAgo(dateInput: Date | string): string {
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 45) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function normalizeOutput(raw: string): string {
  return raw
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.replace(/[ \t]+$/g, ""))
    .join("\n")
    .trim();
}
