"use client";

import React, { startTransition, useActionState, useState } from "react";
import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import FormField, { fieldA11y } from "@/components/shared/FormField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { useFormFeedback } from "@/hooks/use-form-feedback";
import { createCategory, type ActionResponse } from "@/lib/actions";
import {
  CATEGORY_DESCRIPTION_MAX,
  CATEGORY_TITLE_MAX,
  categorySchema,
  firstFieldErrors,
} from "@/lib/validation";

const INITIAL_STATE: ActionResponse = { error: "", status: "INITIAL" };

const DESCRIPTION_HINT = "A short line explaining what belongs in this category.";

const CategoryForm = () => {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const { notifyPending, notifySuccess, notifyError } = useFormFeedback();
  const router = useRouter();

  const handleFormSubmit = async (
    prevState: ActionResponse,
    formData: FormData,
  ): Promise<ActionResponse> => {
    try {
      await categorySchema.parseAsync({
        title: formData.get("title"),
        description: (formData.get("description") as string) || undefined,
      });

      setErrors({});

      const pendingId = notifyPending("Creating category…");
      let result: ActionResponse;
      try {
        result = await createCategory(prevState, formData);
      } catch {
        notifyError("Could not create the category", "Check your connection and try again.", pendingId);
        return { ...prevState, error: "Request failed", status: "ERROR" };
      }

      if (result.status === "SUCCESS") {
        notifySuccess("Category created", pendingId);
        // Clear for the next entry and put the cursor back in the first
        // field — adding several categories in a row is the common case.
        setTitle("");
        setDescription("");
        document.getElementById("category-title")?.focus();
        router.refresh();
      } else {
        notifyError("Could not create the category", result.error || undefined, pendingId);
      }

      return result;
    } catch (error) {
      if (error instanceof z.ZodError) {
        const fieldErrors = firstFieldErrors(error);
        setErrors(fieldErrors);
        requestAnimationFrame(() =>
          document
            .getElementById(fieldErrors.title ? "category-title" : "category-description")
            ?.focus(),
        );
        notifyError("Check the form", "Please fix the highlighted fields and try again.");
        return { ...prevState, error: "Validation failed", status: "ERROR" };
      }
      notifyError("Something went wrong", "An unexpected error occurred.");
      return {
        ...prevState,
        error: "An unexpected error occurred",
        status: "ERROR",
      };
    }
  };

  // `state` is unused: outcomes surface via toasts and the `errors` map.
  const [, formAction, isPending] = useActionState(
    handleFormSubmit,
    INITIAL_STATE,
  );

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-6">
      <FormField
        id="category-title"
        label="Title"
        error={errors.title}
        count={{ value: title.length, max: CATEGORY_TITLE_MAX }}
      >
        <Input
          id="category-title"
          name="title"
          required
          maxLength={CATEGORY_TITLE_MAX}
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            setErrors((current) => ({ ...current, title: "" }));
          }}
          placeholder="e.g. Technology"
          {...fieldA11y("category-title", errors.title)}
        />
      </FormField>

      <FormField
        id="category-description"
        label="Description"
        optional
        hint={DESCRIPTION_HINT}
        error={errors.description}
        count={{ value: description.length, max: CATEGORY_DESCRIPTION_MAX }}
      >
        <Textarea
          id="category-description"
          name="description"
          maxLength={CATEGORY_DESCRIPTION_MAX}
          value={description}
          onChange={(e) => {
            setDescription(e.target.value);
            setErrors((current) => ({ ...current, description: "" }));
          }}
          {...fieldA11y("category-description", errors.description, DESCRIPTION_HINT)}
        />
      </FormField>

      <Button
        type="submit"
        size="lg"
        className="w-full"
        disabled={isPending}
        aria-busy={isPending}
      >
        {isPending ? (
          <>
            <Spinner />
            Saving…
          </>
        ) : (
          <>
            <Plus aria-hidden="true" />
            Add category
          </>
        )}
      </Button>
    </form>
  );
};

export default CategoryForm;
