/**
* This configuration file lets you run `$ sanity [command]` in this folder
* Go to https://www.sanity.io/docs/cli to learn more.
**/
import { defineCliConfig } from 'sanity/cli'

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET

export default defineCliConfig({
  api: { projectId, dataset },
  // Type generation. This used to live in sanity-typegen.json, which pointed
  // at a `src/` folder that does not exist — so no GROQ query ever got a
  // result type. Every query is defined in sanity/lib/queries.ts.
  typegen: {
    path: './sanity/lib/queries.ts',
    schema: './sanity/extract.json',
    generates: './sanity/types.ts',
  },
})
