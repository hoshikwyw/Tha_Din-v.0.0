import { UserIcon } from "lucide-react";
import { defineField, defineType } from "sanity";

export const author = defineType({
    name: "author",
    title: "Author",
    type: "document",
    icon: UserIcon,
    fields: [
        defineField({
            name: 'id',
            type: 'number',
        }),
        defineField({
            name: 'name',
            type: 'string',
        }),
        defineField({
            name: 'username',
            type: 'string',
        }),
        defineField({
            name: 'email',
            type: 'string',
        }),
        defineField({
            name: 'image',
            type: 'url',
        }),
        defineField({
            name: 'bio',
            type: 'text',
            description: 'One line, shown under your name. Filled from GitHub when you first sign in.',
        }),
        defineField({
            name: 'about',
            title: 'About me',
            type: 'markdown',
            description: 'The longer text on the About page. Markdown is supported.',
        }),
        defineField({
            name: 'youtubeUrl',
            title: 'YouTube channel',
            type: 'url',
        }),
        defineField({
            name: 'websiteUrl',
            title: 'Portfolio website',
            type: 'url',
            description: 'Shown as a "Portfolio" link in the navbar, the footer and on the About page.',
        }),
        defineField({
            name: 'supportUrl',
            title: 'Support link',
            type: 'url',
            description:
                'Your Buy Me a Coffee, Ko-fi, GitHub Sponsors or similar page. Leave empty to show no support links at all.',
        }),
        defineField({
            name: 'supportNote',
            title: 'Support note',
            type: 'text',
            rows: 2,
            description:
                'One or two sentences shown beside the support button, e.g. what the money pays for. Optional.',
        }),
    ],
    preview: {
        select: {
            title: 'name',
        }
    }
})