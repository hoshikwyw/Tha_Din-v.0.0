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
            title: 'Other website',
            type: 'url',
        }),
    ],
    preview: {
        select: {
            title: 'name',
        }
    }
})