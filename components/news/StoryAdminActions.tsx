import Link from "next/link";
import { Pencil } from "lucide-react";

import { Button } from "@/components/ui/button";
import { getSessionWithRole } from "@/lib/admin";
import { editPostHref } from "@/lib/posts";
import DeleteStoryButton from "./DeleteStoryButton";

/**
 * Edit and delete controls on an article. Renders nothing unless the visitor
 * is an admin; the server actions behind both buttons check again, so hiding
 * them here is a convenience, not the protection.
 */
const StoryAdminActions = async ({ id, title }: { id: string; title: string }) => {
  const { isAdmin } = await getSessionWithRole();
  if (!isAdmin) return null;

  return (
    <div className="story-admin" role="group" aria-label="Manage this post">
      <Button asChild variant="outline" size="sm">
        <Link href={editPostHref(id)}>
          <Pencil aria-hidden="true" />
          Edit
        </Link>
      </Button>
      <DeleteStoryButton id={id} title={title} />
    </div>
  );
};

export default StoryAdminActions;
