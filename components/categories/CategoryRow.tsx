"use client";

import { ArrowRightLeft, Check, Pencil, Trash2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import React, { useRef, useState } from "react";

import ConfirmDialog from "@/components/shared/ConfirmDialog";
import FormField, { fieldA11y } from "@/components/shared/FormField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { useFormFeedback } from "@/hooks/use-form-feedback";
import { deleteCategory, moveCategoryStories, updateCategory } from "@/lib/actions";
import {
  CATEGORY_DESCRIPTION_MAX,
  CATEGORY_TITLE_MAX,
  categorySchema,
  firstFieldErrors,
} from "@/lib/validation";

export type AdminCategory = {
  _id: string;
  title: string | null;
  description: string | null;
  storyCount: number;
};

/**
 * One category in the admin list: shown as text, edited in place, or deleted.
 *
 * Editing happens in the row rather than on a separate page — a category is
 * two short fields, and staying in the list keeps the others in view.
 */
const CategoryRow = ({
  category,
  others,
}: {
  category: AdminCategory;
  /** Every other category — the possible destinations when moving stories. */
  others: { _id: string; title: string | null }[];
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [isMoving, setIsMoving] = useState(false);
  const [moveTarget, setMoveTarget] = useState("");
  const [title, setTitle] = useState(category.title ?? "");
  const [description, setDescription] = useState(category.description ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<"save" | "delete" | "move" | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { notifyPending, notifySuccess, notifyError } = useFormFeedback();
  const router = useRouter();

  const name = category.title ?? "Untitled";
  const inUse = category.storyCount > 0;
  // Ids must be unique on the page, and every row has the same fields.
  const titleId = `category-${category._id}-title`;
  const descriptionId = `category-${category._id}-description`;
  const moveId = `category-${category._id}-move`;
  const storyWord = category.storyCount === 1 ? "story" : "stories";

  const cancelEdit = () => {
    setTitle(category.title ?? "");
    setDescription(category.description ?? "");
    setErrors({});
    setIsEditing(false);
  };

  const handleSave = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const check = categorySchema.safeParse({
      title: title.trim(),
      description: description.trim() || undefined,
    });
    if (!check.success) {
      const fieldErrors = firstFieldErrors(check.error);
      setErrors(fieldErrors);
      document.getElementById(fieldErrors.title ? titleId : descriptionId)?.focus();
      return;
    }

    setBusy("save");
    const pendingId = notifyPending("Saving category…");
    try {
      const formData = new FormData();
      formData.set("title", title);
      formData.set("description", description);
      const result = await updateCategory({ error: "", status: "INITIAL" }, formData, category._id);

      if (result.status === "SUCCESS") {
        notifySuccess("Category saved", pendingId);
        setIsEditing(false);
        router.refresh();
      } else {
        notifyError("Could not save this category", result.error || undefined, pendingId);
      }
    } catch {
      notifyError("Could not save this category", "Check your connection and try again.", pendingId);
    }
    setBusy(null);
  };

  const handleMove = async () => {
    if (!moveTarget) return;
    const targetName = others.find((other) => other._id === moveTarget)?.title ?? "the other category";

    setBusy("move");
    const pendingId = notifyPending(`Moving ${category.storyCount} ${storyWord}…`);
    try {
      const result = await moveCategoryStories(category._id, moveTarget);

      if (result.status === "SUCCESS") {
        notifySuccess(`Moved to ${targetName}`, pendingId);
        setIsMoving(false);
        setMoveTarget("");
      } else {
        notifyError("Could not move the stories", result.error || undefined, pendingId);
      }
      // Refresh either way: a failure part-way through still changed counts.
      router.refresh();
    } catch {
      notifyError("Could not move the stories", "Check your connection and try again.", pendingId);
    }
    setBusy(null);
  };

  const handleDelete = async () => {
    setBusy("delete");
    const pendingId = notifyPending("Deleting category…");
    try {
      const result = await deleteCategory(category._id);

      if (result.status === "SUCCESS") {
        notifySuccess("Category deleted", pendingId);
        dialogRef.current?.close();
        router.refresh();
        return;
      }
      notifyError("Could not delete this category", result.error || undefined, pendingId);
      dialogRef.current?.close();
    } catch {
      notifyError("Could not delete this category", "Check your connection and try again.", pendingId);
    }
    setBusy(null);
  };

  if (isEditing) {
    return (
      <li className="category-row">
        <form onSubmit={handleSave} noValidate className="grid w-full gap-4">
          <FormField
            id={titleId}
            label="Title"
            error={errors.title}
            count={{ value: title.length, max: CATEGORY_TITLE_MAX }}
          >
            <Input
              id={titleId}
              required
              autoFocus
              maxLength={CATEGORY_TITLE_MAX}
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setErrors((current) => ({ ...current, title: "" }));
              }}
              {...fieldA11y(titleId, errors.title)}
            />
          </FormField>
          <FormField
            id={descriptionId}
            label="Description"
            optional
            error={errors.description}
            count={{ value: description.length, max: CATEGORY_DESCRIPTION_MAX }}
          >
            <Textarea
              id={descriptionId}
              maxLength={CATEGORY_DESCRIPTION_MAX}
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                setErrors((current) => ({ ...current, description: "" }));
              }}
              {...fieldA11y(descriptionId, errors.description)}
            />
          </FormField>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" size="sm" disabled={busy !== null} onClick={cancelEdit}>
              <X aria-hidden="true" />
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={busy !== null} aria-busy={busy === "save"}>
              {busy === "save" ? <Spinner /> : <Check aria-hidden="true" />}
              {busy === "save" ? "Saving…" : "Save"}
            </Button>
          </div>
        </form>
      </li>
    );
  }

  return (
    <li className="category-row">
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-semibold text-black">{name}</p>
        {category.description && (
          <p className="mt-1 text-sm leading-relaxed text-black-100">
            {category.description}
          </p>
        )}
        <p className="mt-2 text-[13px] text-black-100">
          {category.storyCount} {storyWord}
          {/* Says why there is no delete button, rather than showing a
              disabled one with no explanation. */}
          {inUse && " · move them out to delete this category"}
        </p>

        {isMoving && (
          <div className="mt-3 grid gap-2">
            <label htmlFor={moveId} className="text-[13px] font-semibold text-black">
              Move {category.storyCount} {storyWord} to
            </label>
            <Select value={moveTarget} onValueChange={setMoveTarget} disabled={busy !== null}>
              <SelectTrigger id={moveId}>
                <SelectValue placeholder="Choose a category" />
              </SelectTrigger>
              <SelectContent>
                {others.map((other) => (
                  <SelectItem key={other._id} value={other._id}>
                    {other.title ?? "Untitled"}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={busy !== null}
                onClick={() => {
                  setIsMoving(false);
                  setMoveTarget("");
                }}
              >
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={!moveTarget || busy !== null}
                aria-busy={busy === "move"}
                onClick={handleMove}
              >
                {busy === "move" ? <Spinner /> : <ArrowRightLeft aria-hidden="true" />}
                {busy === "move" ? "Moving…" : "Move stories"}
              </Button>
            </div>
          </div>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`Edit ${name}`}
          title="Edit"
          onClick={() => setIsEditing(true)}
        >
          <Pencil aria-hidden="true" />
        </Button>
        {/* Only when there is something to move and somewhere to move it. */}
        {inUse && others.length > 0 && !isMoving && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Move stories out of ${name}`}
          title="Move stories to another category"
            onClick={() => setIsMoving(true)}
          >
            <ArrowRightLeft aria-hidden="true" />
          </Button>
        )}
        {!inUse && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="text-destructive hover:text-destructive"
            aria-label={`Delete ${name}`}
          title="Delete"
            onClick={() => dialogRef.current?.showModal()}
          >
            <Trash2 aria-hidden="true" />
          </Button>
        )}
      </div>

      <ConfirmDialog
        dialogRef={dialogRef}
        id={`delete-category-${category._id}`}
        title="Delete this category?"
        confirmLabel="Delete category"
        busyLabel="Deleting…"
        busy={busy === "delete"}
        onConfirm={handleDelete}
      >
        <strong className="font-semibold text-black">{name}</strong> will be removed
        from the filters. No stories use it. This cannot be undone.
      </ConfirmDialog>
    </li>
  );
};

export default CategoryRow;
