import React from 'react'
import Form from 'next/form'
import SearchFormReset from './SearchFormReset'
import { Search } from 'lucide-react'
import { DEFAULT_SORT, MAX_QUERY_LENGTH, type KindValue, type SortValue } from '@/lib/news-filters'

const SearchForm = ({
  query,
  category,
  kind,
  sort = DEFAULT_SORT,
}: {
  query: string
  category?: string
  kind?: KindValue
  sort?: SortValue
}) => {
  return (
    <Form action="/" scroll={false} className="search-form">
      <label htmlFor="search-query" className="sr-only">
        Search posts
      </label>

      {/*
        A GET form submits only its own fields, so without these the active
        category and sort would be dropped the moment you searched — while the
        filter links preserve the search term. These keep it symmetric.
      */}
      {kind && <input type="hidden" name="kind" value={kind} />}
      {category && <input type="hidden" name="category" value={category} />}
      {sort !== DEFAULT_SORT && <input type="hidden" name="sort" value={sort} />}

      <input
        id="search-query"
        name="query"
        type="search"
        enterKeyHint="search"
        autoComplete="off"
        maxLength={MAX_QUERY_LENGTH}
        // Was hardcoded to "", so after searching the box looked empty and you
        // could not see or refine the term you had just searched for.
        //
        // `key` forces a remount when the query changes: `defaultValue` is only
        // read on mount, so during client-side navigation React would otherwise
        // reuse the existing input node and the value would never update.
        key={query}
        defaultValue={query}
        className="search-input"
        placeholder="Search vlogs and projects"
      />
      <div className="flex gap-2 shrink-0">
        {query && <SearchFormReset />}
        <button type="submit" className="search-btn text-white" aria-label="Search">
          <Search className="size-5" aria-hidden="true" />
        </button>
      </div>
    </Form>
  )
}

export default SearchForm
