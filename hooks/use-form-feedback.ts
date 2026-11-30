"use client"

import { toast } from "@yusufceng1z/ding-react"

/** Key used to carry "a sign-in is in flight" across the GitHub redirect. */
export const SIGN_IN_FLAG = "thadin:signing-in"

/**
 * Errors stay on screen until dismissed by default in Ding. That suits a
 * failed payment, not "please fix the highlighted fields" — so they time out,
 * just more slowly than a success.
 */
const ERROR_DURATION_MS = 8000

/**
 * One place for every toast the app shows, built on Ding.
 *
 * The pattern for anything that talks to the server is: `notifyPending` when
 * it starts, then pass the id it returns to `notifySuccess` / `notifyError`.
 * The same toast then morphs from a spinner into the result instead of a
 * second toast stacking on top of the first.
 */
const feedback = {
  /** Spinner toast. Stays until it is resolved with the returned id. */
  notifyPending: (title: string) => toast.loading(title),

  notifySuccess: (title: string, pendingId?: string) => {
    if (pendingId) toast.update(pendingId, { type: "success", title, duration: 4000 })
    else toast.success(title)
  },

  notifyError: (title: string, description?: string, pendingId?: string) => {
    if (pendingId) {
      toast.update(pendingId, {
        type: "error",
        title,
        description,
        duration: ERROR_DURATION_MS,
      })
    } else {
      toast.error(title, { description, duration: ERROR_DURATION_MS })
    }
  },
}

/** Kept as a hook so call sites read the same as before the switch to Ding. */
export function useFormFeedback() {
  return feedback
}
