import type { APIRoute } from "astro";

export const GET: APIRoute = async () => {
  const markdownContent = `# Asim (@Asim)

AI-powered tools from Swift roots to web frontiers. Every commit lands on GitHub for you to fork & remix.

## Navigation

- [About](/about.md)
- [Recent Posts](/posts.md)
- [Archives](/archives.md)
- [RSS Feed](/rss.xml)

## Links

- X: [@Asimdevv](https://x.com/Asimdevv)
- GitHub: [@Zarl0Prog](https://github.com/Zarl0Prog)
- LinkedIn: [asimwork](https://linkedin.com/in/asimwork)
- BlueSky: [asimdev.bsky.social](https://bsky.app/profile/asimdev.bsky.social)
- Email: asimworks.dev@gmail.com

---

*This is the markdown-only version of asim.dev. Visit [asim.dev](https://asim.dev) for the full experience.*`;

  return new Response(markdownContent, {
    status: 200,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
};
