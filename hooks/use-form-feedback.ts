"use client"

import { useCallback } from "react"

import { useToast } from "@/hooks/use-toast"

/**
 * Success / error toasts for form submissions.
 *
 * NewsForm and CategoryForm each repeated the same four `toast({...})` calls
 * with identical class strings. Keeping the presentation here means the two
 * forms cannot drift apart, and a restyle is a one-line change.
 */
export function useFormFeedback() {
  const { toast } = useToast()

  const notifySuccess = useCallback(
    (description: string) =>
      toast({
        title: "Success",
        description,
        className: "bg-success text-success-foreground border-border",
      }),
    [toast],
  )

  const notifyError = useCallback(
    (description: string) =>
      toast({
        title: "Error",
        description,
        variant: "destructive",
        className: "bg-destructive text-destructive-foreground border-border",
      }),
    [toast],
  )

  return { notifySuccess, notifyError }
}
