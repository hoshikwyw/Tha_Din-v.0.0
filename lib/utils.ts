import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(date: string) {
  return new Date(date).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  })
}

export function parseServerActionResponse<T>(response: T): T {
  return JSON.parse(JSON.stringify(response))
}

const compactNumber = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1,
})

/** 1234 -> "1.2K". Keeps view counts from widening the card footer. */
export function formatCount(value: number) {
  return compactNumber.format(value)
}
