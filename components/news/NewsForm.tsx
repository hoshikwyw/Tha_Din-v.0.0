"use client"

import React, { startTransition, useActionState, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import MDEditor from "@uiw/react-md-editor"
import { FolderGit2, Save, Send, Video, X } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { z } from 'zod'
import FormField, { fieldA11y } from '@/components/shared/FormField'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import { Spinner } from '@/components/ui/spinner'
import { Textarea } from '@/components/ui/textarea'
import { useFormFeedback } from '@/hooks/use-form-feedback'
import { createNews, updateNews, type ActionResponse } from '@/lib/actions'
import { postHref } from '@/lib/posts'
import {
    blankToUndefined,
    DEFAULT_POST_KIND,
    DESCRIPTION_MAX,
    firstFieldErrors,
    imageSchema,
    newsEditSchema,
    newsFormSchema,
    pickedFile,
    POST_KINDS,
    TECH_STACK_MAX,
    TITLE_MAX,
    type PostKind,
} from '@/lib/validation'

type CategoryOption = { _id: string; title: string | null }

type SelectedImage = { name: string; size: number; url: string }

/** An existing story to edit. Leave it out and the form creates a new one. */
export type EditableStory = {
    _id: string
    title: string
    description: string
    pitch: string
    categoryId: string
    /** The cover image the story has now, shown until another is chosen. */
    imageUrl: string | null
    kind: PostKind
    youtubeUrl: string
    /** Comma-separated, the way it is typed in the form. */
    techStack: string
    demoUrl: string
    repoUrl: string
}

const INITIAL_STATE: ActionResponse = { error: "", status: "INITIAL" }

/** Visual order of the fields — used to focus the first one that failed. */
const FIELD_ORDER = [
    "title", "description", "category", "youtubeUrl", "techStack", "demoUrl", "repoUrl", "image", "pitch",
] as const

const HINTS = {
    description: "One or two sentences. Shown on cards and in search results.",
    image: "JPG, PNG, GIF or WebP, up to 5 MB. A 16:9 photo works best.",
    youtubeUrl: "Paste the link from YouTube's Share button or the address bar.",
    techStack: "Separate with commas, e.g. Next.js, Tailwind, Sanity.",
    pitch: "Markdown is supported. Images need an https:// address.",
}

const formatBytes = (bytes: number) =>
    bytes < 1024 * 1024
        ? `${Math.max(1, Math.round(bytes / 1024))} KB`
        : `${(bytes / (1024 * 1024)).toFixed(1)} MB`

const NewsForm = ({
    categories,
    story,
}: {
    categories: CategoryOption[]
    story?: EditableStory
}) => {
    const isEdit = Boolean(story)
    const [errors, setErrors] = useState<Record<string, string>>({})
    const [title, setTitle] = useState(story?.title ?? "")
    const [description, setDescription] = useState(story?.description ?? "")
    const [pitch, setPitch] = useState(story?.pitch ?? "")
    const [category, setCategory] = useState(story?.categoryId ?? "")
    const [kind, setKind] = useState<PostKind>(story?.kind ?? DEFAULT_POST_KIND)
    const [youtubeUrl, setYoutubeUrl] = useState(story?.youtubeUrl ?? "")
    const [techStack, setTechStack] = useState(story?.techStack ?? "")
    const [demoUrl, setDemoUrl] = useState(story?.demoUrl ?? "")
    const [repoUrl, setRepoUrl] = useState(story?.repoUrl ?? "")
    const [image, setImage] = useState<SelectedImage | null>(null)
    const fileInputRef = useRef<HTMLInputElement>(null)
    const { notifyPending, notifySuccess, notifyError } = useFormFeedback()
    const router = useRouter()

    const clearError = (field: string) =>
        setErrors((current) => {
            if (!current[field]) return current
            const next = { ...current }
            delete next[field]
            return next
        })

    // The editor was pinned to `data-color-mode="dark"`, so it rendered as a
    // dark island in the middle of the light form. Track the document theme
    // instead — MutationObserver catches the toggle flipping the class.
    const [colorMode, setColorMode] = useState<'light' | 'dark'>('light')
    useEffect(() => {
        const root = document.documentElement
        const sync = () =>
            setColorMode(root.classList.contains('dark') ? 'dark' : 'light')
        sync()
        const observer = new MutationObserver(sync)
        observer.observe(root, { attributes: true, attributeFilter: ['class'] })
        return () => observer.disconnect()
    }, [])

    // Object URLs stay allocated until explicitly revoked; without this the
    // previous preview leaks every time a different file is chosen.
    const imageUrl = image?.url
    useEffect(() => {
        return () => {
            if (imageUrl) URL.revokeObjectURL(imageUrl)
        }
    }, [imageUrl])

    // Closing the tab mid-draft used to lose everything silently.
    // When editing, "dirty" means different from what was loaded — otherwise
    // simply opening the edit page would trigger the leave-page warning.
    const isDirty = story
        ? title !== story.title ||
          description !== story.description ||
          pitch !== story.pitch ||
          category !== story.categoryId ||
          kind !== story.kind ||
          youtubeUrl !== story.youtubeUrl ||
          techStack !== story.techStack ||
          demoUrl !== story.demoUrl ||
          repoUrl !== story.repoUrl ||
          Boolean(image)
        : Boolean(title || description || pitch || image || youtubeUrl || techStack || demoUrl || repoUrl)
    useEffect(() => {
        if (!isDirty) return
        const warn = (event: BeforeUnloadEvent) => event.preventDefault()
        window.addEventListener('beforeunload', warn)
        return () => window.removeEventListener('beforeunload', warn)
    }, [isDirty])

    const removeImage = () => {
        if (fileInputRef.current) fileInputRef.current.value = ""
        setImage(null)
    }

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) {
            setImage(null)
            return
        }

        // Check size and type the moment a file is picked, rather than after
        // the whole form has been filled in and submitted.
        const check = imageSchema.safeParse(file)
        if (!check.success) {
            setErrors((current) => ({
                ...current,
                image: check.error.issues[0]?.message ?? "Please upload an image",
            }))
            removeImage()
            return
        }

        clearError("image")
        setImage({ name: file.name, size: file.size, url: URL.createObjectURL(file) })
    }

    const handleFormSubmit = async (
        prevState: ActionResponse,
        formData: FormData,
    ): Promise<ActionResponse> => {
        try {
            const values = {
                kind: formData.get("kind"),
                title: formData.get("title"),
                description: formData.get("description"),
                category: formData.get("category"),
                image: pickedFile(formData.get("image")),
                pitch,
                youtubeUrl: blankToUndefined(formData.get("youtubeUrl")),
                techStack: blankToUndefined(formData.get("techStack")),
                demoUrl: blankToUndefined(formData.get("demoUrl")),
                repoUrl: blankToUndefined(formData.get("repoUrl")),
            }
            await (story ? newsEditSchema : newsFormSchema).parseAsync(values)

            setErrors({})

            // Uploading the image makes this the slowest action on the site,
            // so it gets a spinner toast that turns into the result.
            const failTitle = story ? "Could not save your changes" : "Could not publish this post"
            const pendingId = notifyPending(story ? "Saving changes…" : "Publishing…")
            let result: ActionResponse
            try {
                result = story
                    ? await updateNews(prevState, formData, pitch, story._id)
                    : await createNews(prevState, formData, pitch)
            } catch {
                notifyError(failTitle, "Check your connection and try again.", pendingId)
                return { ...prevState, error: "Request failed", status: "ERROR" }
            }

            if (result.status === "SUCCESS") {
                notifySuccess(story ? "Changes saved" : "Published", pendingId)
                // The kind chosen in the form decides the address.
                router.push(postHref({ _id: result._id as string, kind }))
                // The article page may be cached in the browser from before the edit.
                if (story) router.refresh()
            } else {
                // Previously only SUCCESS was handled, so a server-side
                // rejection (not authorised, upload failed) left the form
                // sitting there with no feedback at all.
                notifyError(failTitle, result.error || undefined, pendingId)
            }

            return result
        } catch (error) {
            if (error instanceof z.ZodError) {
                const fieldErrors = firstFieldErrors(error)
                setErrors(fieldErrors)

                // Take the user straight to the first problem instead of
                // leaving them to hunt for red text further up the page.
                const firstInvalid = FIELD_ORDER.find((field) => fieldErrors[field])
                if (firstInvalid) {
                    requestAnimationFrame(() =>
                        document.getElementById(firstInvalid)?.focus(),
                    )
                }

                notifyError("Check the form", "Please fix the highlighted fields and try again.")

                return { ...prevState, error: "Validation failed", status: "ERROR" }
            }

            notifyError("Something went wrong", "An unexpected error occurred.")

            return {
                ...prevState,
                error: "An unexpected error occurred",
                status: "ERROR",
            }
        }
    }

    // `state` is unused: every outcome is surfaced through a toast or the
    // per-field `errors` map, so it is not destructured.
    const [, formAction, isPending] = useActionState(handleFormSubmit, INITIAL_STATE)

    // Submitted by hand rather than through `<form action>`: React resets an
    // action form's uncontrolled fields when the action settles, which wiped
    // the chosen image after every failed validation.
    const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        const formData = new FormData(event.currentTarget)
        startTransition(() => formAction(formData))
    }

    const hasCategories = categories.length > 0

    return (
        // noValidate: validation messages come from the schema, so every field
        // reports problems the same way instead of mixing in browser bubbles.
        <form onSubmit={handleSubmit} noValidate className='news-form'>
            {/* First, because it decides which fields appear below. */}
            <fieldset>
                <legend className='form-label'>What are you posting?</legend>
                <input type="hidden" name="kind" value={kind} />
                <div className='kind-switch' role='radiogroup' aria-label='Kind of post'>
                    {POST_KINDS.map((option) => {
                        const Icon = option.value === "vlog" ? Video : FolderGit2
                        const selected = kind === option.value
                        return (
                            <button
                                key={option.value}
                                type='button'
                                role='radio'
                                aria-checked={selected}
                                className='kind-switch_option'
                                onClick={() => {
                                    setKind(option.value)
                                    // Errors for fields that are about to disappear.
                                    setErrors({})
                                }}
                            >
                                <Icon className='size-5' aria-hidden='true' />
                                <span>
                                    <span className='block font-semibold text-black'>{option.label}</span>
                                    <span className='block text-[13px] text-black-100'>
                                        {option.value === "vlog"
                                            ? "A YouTube video with notes"
                                            : "A write-up of something you built"}
                                    </span>
                                </span>
                            </button>
                        )
                    })}
                </div>
            </fieldset>

            <FormField
                id="title"
                label="Title"
                error={errors.title}
                count={{ value: title.length, max: TITLE_MAX }}
            >
                <Input
                    id='title'
                    name='title'
                    required
                    maxLength={TITLE_MAX}
                    value={title}
                    onChange={(e) => {
                        setTitle(e.target.value)
                        clearError("title")
                    }}
                    placeholder={kind === "vlog" ? 'e.g. A week of building in public' : 'e.g. How I built my portfolio site'}
                    {...fieldA11y("title", errors.title)}
                />
            </FormField>

            <FormField
                id="description"
                label="Summary"
                hint={HINTS.description}
                error={errors.description}
                count={{ value: description.length, max: DESCRIPTION_MAX }}
            >
                <Textarea
                    id='description'
                    name='description'
                    required
                    maxLength={DESCRIPTION_MAX}
                    value={description}
                    onChange={(e) => {
                        setDescription(e.target.value)
                        clearError("description")
                    }}
                    {...fieldA11y("description", errors.description, HINTS.description)}
                />
            </FormField>

            <FormField id="category" label="Category" error={errors.category}>
                <input type="hidden" name="category" value={category} />
                <Select
                    value={category}
                    onValueChange={(value) => {
                        setCategory(value)
                        clearError("category")
                    }}
                    disabled={!hasCategories}
                >
                    {/* The id is what the <label> above points at; the old
                        label targeted an id that did not exist. */}
                    <SelectTrigger id="category" {...fieldA11y("category", errors.category)}>
                        <SelectValue
                            placeholder={hasCategories
                                ? "Select a category"
                                : "No categories yet — create one first"}
                        />
                    </SelectTrigger>
                    <SelectContent>
                        {categories.map((c) => (
                            <SelectItem key={c._id} value={c._id}>
                                {c.title}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </FormField>

            {kind === "vlog" ? (
                <FormField
                    id="youtubeUrl"
                    label="YouTube link"
                    hint={HINTS.youtubeUrl}
                    error={errors.youtubeUrl}
                >
                    <Input
                        id='youtubeUrl'
                        name='youtubeUrl'
                        type='url'
                        inputMode='url'
                        required
                        value={youtubeUrl}
                        onChange={(e) => {
                            setYoutubeUrl(e.target.value)
                            clearError("youtubeUrl")
                        }}
                        placeholder='https://www.youtube.com/watch?v=…'
                        {...fieldA11y("youtubeUrl", errors.youtubeUrl, HINTS.youtubeUrl)}
                    />
                </FormField>
            ) : (
                <>
                    <FormField
                        id="techStack"
                        label="Tech stack"
                        optional
                        hint={HINTS.techStack}
                        error={errors.techStack}
                    >
                        <Input
                            id='techStack'
                            name='techStack'
                            maxLength={TECH_STACK_MAX}
                            value={techStack}
                            onChange={(e) => {
                                setTechStack(e.target.value)
                                clearError("techStack")
                            }}
                            placeholder='Next.js, Tailwind, Sanity'
                            {...fieldA11y("techStack", errors.techStack, HINTS.techStack)}
                        />
                    </FormField>

                    <div className='grid gap-7 sm:grid-cols-2 sm:gap-5'>
                        <FormField id="demoUrl" label="Live demo link" optional error={errors.demoUrl}>
                            <Input
                                id='demoUrl'
                                name='demoUrl'
                                type='url'
                                inputMode='url'
                                value={demoUrl}
                                onChange={(e) => {
                                    setDemoUrl(e.target.value)
                                    clearError("demoUrl")
                                }}
                                placeholder='https://…'
                                {...fieldA11y("demoUrl", errors.demoUrl)}
                            />
                        </FormField>
                        <FormField id="repoUrl" label="Source code link" optional error={errors.repoUrl}>
                            <Input
                                id='repoUrl'
                                name='repoUrl'
                                type='url'
                                inputMode='url'
                                value={repoUrl}
                                onChange={(e) => {
                                    setRepoUrl(e.target.value)
                                    clearError("repoUrl")
                                }}
                                placeholder='https://github.com/…'
                                {...fieldA11y("repoUrl", errors.repoUrl)}
                            />
                        </FormField>
                    </div>
                </>
            )}

            <FormField
                id="image"
                label="Cover image"
                hint={
                    isEdit
                        ? `${HINTS.image} Leave empty to keep the current image.`
                        : kind === "vlog"
                            ? `${HINTS.image} Leave empty to use the video's thumbnail.`
                            : HINTS.image
                }
                error={errors.image}
                optional={isEdit || kind === "vlog"}
            >
                <input
                    ref={fileInputRef}
                    id='image'
                    name='image'
                    type='file'
                    accept='image/jpeg,image/png,image/gif,image/webp'
                    className='form-file'
                    required={!isEdit && kind === "project"}
                    onChange={handleImageChange}
                    {...fieldA11y("image", errors.image, HINTS.image)}
                />
                {!image && story?.imageUrl && (
                    <div className='form-file-preview'>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={story.imageUrl} alt='' className='form-file-preview_img' />
                        <p className='min-w-0 flex-1 text-sm font-semibold text-black'>
                            Current cover image
                        </p>
                    </div>
                )}
                {image && (
                    <div className='form-file-preview'>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={image.url} alt='' className='form-file-preview_img' />
                        <div className='min-w-0 flex-1'>
                            <p className='truncate text-sm font-semibold text-black'>
                                {image.name}
                            </p>
                            <p className='text-[13px] text-black-100'>
                                {formatBytes(image.size)}
                            </p>
                        </div>
                        <Button
                            type='button'
                            variant='ghost'
                            size='icon'
                            onClick={removeImage}
                            aria-label={`Remove ${image.name}`}
                        >
                            <X aria-hidden='true' />
                        </Button>
                    </div>
                )}
            </FormField>

            {/* The Sanity field is still named `pitch`. */}
            <FormField id="pitch" label={kind === "vlog" ? "Notes" : "Write-up"} hint={HINTS.pitch} error={errors.pitch}>
                <div data-color-mode={colorMode} data-invalid={errors.pitch ? "true" : undefined}>
                    <MDEditor
                        value={pitch}
                        onChange={(value) => {
                            setPitch(value ?? "")
                            clearError("pitch")
                        }}
                        preview='edit'
                        height={340}
                        textareaProps={{
                            id: "pitch",
                            placeholder: kind === "vlog"
                                ? "What the video covers, links you mention, a short transcript…"
                                : "What it is, why you built it, how it works and what you learned",
                            ...fieldA11y("pitch", errors.pitch, HINTS.pitch),
                        }}
                        previewOptions={{
                            disallowedElements: ["style"],
                        }}
                    />
                </div>
            </FormField>

            {/* Primary action last in reading order, with a way out beside it.
                aria-busy tells assistive tech the control is working; without
                it the only cue is the visual spinner. */}
            <div className='flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end'>
                <Button asChild variant='outline' size='lg'>
                    <Link href={story ? postHref(story) : '/'}>Cancel</Link>
                </Button>
                <Button
                    type='submit'
                    size='lg'
                    className='sm:min-w-44'
                    disabled={isPending}
                    aria-busy={isPending}
                >
                    {isPending ? (
                        <>
                            <Spinner />
                            {isEdit ? "Saving…" : "Publishing…"}
                        </>
                    ) : isEdit ? (
                        <>
                            Save changes
                            <Save aria-hidden="true" />
                        </>
                    ) : (
                        <>
                            Publish
                            <Send aria-hidden="true" />
                        </>
                    )}
                </Button>
            </div>
        </form>
    )
}

export default NewsForm
