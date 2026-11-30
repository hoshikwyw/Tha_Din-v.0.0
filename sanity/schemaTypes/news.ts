import { defineField, defineType } from "sanity";

export const news = defineType({
    name: "news",
    title: "News",
    type: "document",
    fields: [
        // The document type is still called "news" so existing posts keep
        // working; `kind` is what tells a vlog from a project.
        defineField({
            name: 'kind',
            title: 'Kind',
            type: 'string',
            options: {
                list: [
                    { title: 'Vlog', value: 'vlog' },
                    { title: 'Project', value: 'project' },
                ],
                layout: 'radio',
            },
            initialValue: 'project',
        }),
        defineField({
            name: 'title',
            type: 'string',
        }),
        defineField({
            name: 'slug',
            type: 'slug',
            options: {
                source: 'title'
            }
        }),
        defineField({
            name: 'author',
            type: 'reference',
            to: [{ type: 'author' }]
        }),
        defineField({
            name: 'views',
            type: 'number',
        }),
        defineField({
            name: 'description',
            type: 'text',
        }),
        defineField({
            name: 'category',
            type: 'reference',
            to: [{ type: 'category' }],
            validation: (Rule) => Rule.required().error("Please select a category"),
        }),
        defineField({
            name: 'image',
            type: 'image',
            options: { hotspot: true },
            // A vlog can use its YouTube thumbnail instead.
            validation: (Rule) =>
                Rule.custom((value, context) =>
                    value || (context.document as { kind?: string } | undefined)?.kind === 'vlog'
                        ? true
                        : 'A project needs a cover image',
                ),
        }),
        defineField({
            name: 'youtubeUrl',
            title: 'YouTube link (vlogs)',
            type: 'url',
        }),
        defineField({
            name: 'techStack',
            title: 'Tech stack (projects)',
            type: 'array',
            of: [{ type: 'string' }],
            options: { layout: 'tags' },
        }),
        defineField({
            name: 'demoUrl',
            title: 'Live demo link (projects)',
            type: 'url',
        }),
        defineField({
            name: 'repoUrl',
            title: 'Source code link (projects)',
            type: 'url',
        }),
        defineField({
            name: "facebookLink",
            type: "url",
        }),
        defineField({
            name: "tiktokLink",
            type: "url",
        }),
        defineField({
            name: "instagramLink",
            type: "url",
        }),
        defineField({
            name: 'pitch',
            type: 'markdown',
        }),
        
    ],
})