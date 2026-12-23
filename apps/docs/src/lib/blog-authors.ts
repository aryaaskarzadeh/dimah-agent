import type { BlogAuthor } from "./blog";

/**
 * Blog authors, by the key a post lists in its `authors` frontmatter.
 */
export const blogAuthors: Record<string, BlogAuthor> = {
  dimah: {
    name: "dimah",
    title: "Creator of dimah-agent",
    url: "https://github.com/dimah-kz",
    image: "/dimah-avatar.png",
    x: "dimahkzx",
  },
};
