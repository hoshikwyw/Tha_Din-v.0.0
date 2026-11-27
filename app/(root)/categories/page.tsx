import type { Metadata } from "next";
import { redirect } from "next/navigation";
import React from "react";
import { Tags } from "lucide-react";
import CategoryForm from "@/components/categories/CategoryForm";
import EmptyState from "@/components/shared/EmptyState";
import { requireAdmin } from "@/lib/admin";
import { client } from "@/sanity/lib/client";
import { CATEGORIES_QUERY } from "@/sanity/lib/queries";

// Admin-only screen: keep it out of search results entirely.
export const metadata: Metadata = {
  title: "Manage Categories",
  robots: { index: false, follow: false },
};

const CategoriesPage = async () => {
  // Managing categories is admin-only; `createCategory` enforces the same gate.
  const session = await requireAdmin();
  if (!session) redirect("/");

  // Admin screen: must reflect a category created moments ago, so it skips both
  // the Sanity CDN and the Next data cache.
  const categories = await client
    .withConfig({ useCdn: false })
    .fetch(CATEGORIES_QUERY, {}, { cache: "no-store" });

  return (
    <>
      <section className="page-header page-header--compact">
        <p className="tag">Admin</p>
        <h1 className="heading">Manage categories</h1>
        <p className="sub-heading">
          Categories group stories and power the filters on the home page.
        </p>
      </section>
      <section className="section_container">
        {/* Side by side from `lg` up, so a new category appears in the list
            next to the form instead of below the fold. */}
        <div className="max-w-5xl mx-auto grid gap-10 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] lg:gap-14">
          <div>
            <h2 className="text-26-semibold mb-5">Add a category</h2>
            <CategoryForm />
          </div>
          <div>
            <h2 className="text-26-semibold mb-5">
              Existing categories
              {categories.length > 0 && (
                <span className="ml-2 text-base font-medium text-black-100">
                  {categories.length}
                </span>
              )}
            </h2>
            {categories.length === 0 ? (
              <EmptyState
                icon={<Tags className="size-6" />}
                title="No categories yet"
                description="Add your first category with the form to start organising stories."
              />
            ) : (
              <ul className="grid gap-3">
                {categories.map((c: { _id: string; title: string | null; description?: string | null }) => (
                  <li
                    key={c._id}
                    className="rounded-lg border border-border p-4 bg-white"
                  >
                    <p className="text-[15px] font-semibold text-black">
                      {c.title}
                    </p>
                    {c.description && (
                      <p className="text-sm leading-relaxed text-black-100 mt-1">
                        {c.description}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>
    </>
  );
};

export default CategoriesPage;
