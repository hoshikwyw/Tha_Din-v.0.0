import type {StructureResolver} from 'sanity/structure'

// https://www.sanity.io/docs/structure-builder-cheat-sheet
export const structure: StructureResolver = (S) =>
  S.list()
    .title('Content')
    .items([
      S.documentTypeListItem("author").title("Authors"),
      S.documentTypeListItem("news").title("News"),
      // These two were missing, so neither could be opened in the Studio.
      // The article page's "More stories" block reads the playlist whose slug
      // is "hot-feed" — without this entry there was no way to create it.
      S.documentTypeListItem("category").title("Categories"),
      S.documentTypeListItem("playlist").title("Playlists"),
    ])

