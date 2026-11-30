"use client"

import React, { startTransition, useActionState, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import MDEditor from "@uiw/react-md-editor"
import { Send, X } from 'lucide-react'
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
import { createNews, type ActionResponse } from '@/lib/actions'
import {
    DESCRIPTION_MAX,
    firstFieldErrors,
    newsFormSchema,
    TITLE_MAX,
} from '@/lib/validation'

type CategoryOption = { _id: string; title: string | null }

type SelectedImage = { name: string; size: number; url: string }

const INITIAL_STATE: ActionResponse = { error: "", status: "INITIAL" }

/** Visual order of the fields — used to focus the first one that failed. */
const FIELD_ORDER = ["title", "description", "category", "image", "pitch"] as const

const HINTS = {
    description: "One or two sentences. Shown on cards and in search results.",
    image: "JPG, PNG, GIF or WebP, up to 5 MB. A 16:9 photo works best.",
    pitch: "Markdown is supported.",
}

const formatBytes = (bytes: number) =>
    bytes < 1024 * 1024
        ? `${Math.max(1, Math.round(bytes / 1024))} KB`
        : `${(bytes / (1024 * 1024)).toFixed(1)} MB`

const NewsForm = ({ categories }: { categories: CategoryOption[] }) => {
    const [errors, setErrors] = useState<Record<string, string>>({})
    const [title, setTitle] = useState("")
    const [description, setDescription] = useState("")
    const [pitch, setPitch] = useState("")
    const [category, setCategory] = useState("")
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
    const isDirty = Boolean(title || description || pitch || image)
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
        const check = newsFormSchema.shape.image.safeParse(file)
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
            await newsFormSchema.parseAsync({
                title: formData.get("title"),
                description: formData.get("description"),
                category: formData.get("category"),
                image: formData.get("image"),
                pitch,
            })

            setErrors({})

            // Uploading the image makes this the slowest action on the site,
            // so it gets a spinner toast that turns into the result.
            const pendingId = notifyPending("Publishing your story…")
            let result: ActionResponse
            try {
                result = await createNews(prevState, formData, pitch)
            } catch {
                notifyError("Could not publish this story", "Check your connection and try again.", pendingId)
                return { ...prevState, error: "Request failed", status: "ERROR" }
            }

            if (result.status === "SUCCESS") {
                notifySuccess("Story published", pendingId)
                router.push(`/news/${result._id}`)
            } else {
                // Previously only SUCCESS was handled, so a server-side
                // rejection (not authorised, upload failed) left the form
                // sitting there with no feedback at all.
                notifyError("Could not publish this story", result.error || undefined, pendingId)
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
                    placeholder='e.g. City council approves new transit plan'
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

            <FormField
                id="image"
                label="Cover image"
                hint={HINTS.image}
                error={errors.image}
            >
                <input
                    ref={fileInputRef}
                    id='image'
                    name='image'
                    type='file'
                    accept='image/jpeg,image/png,image/gif,image/webp'
                    className='form-file'
                    required
                    onChange={handleImageChange}
                    {...fieldA11y("image", errors.image, HINTS.image)}
                />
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
            <FormField id="pitch" label="Story" hint={HINTS.pitch} error={errors.pitch}>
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
                            placeholder: "Write the full story here",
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
                    <Link href='/'>Cancel</Link>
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
                            Publishing…
                        </>
                    ) : (
                        <>
                            Publish story
                            <Send aria-hidden="true" />
                        </>
                    )}
                </Button>
            </div>
        </form>
    )
}

export default NewsForm
