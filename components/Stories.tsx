import { page, photo } from "./paths";
import type { articles } from "./data";
export type Story = Pick<
  (typeof articles)[number],
  "slug" | "title" | "image" | "blog" | "date" | "author"
>;
export function Stories({ posts }: { posts: Story[] }) {
  return (
    <div className="stories">
      {posts.map((a) => (
        <a key={a.slug} href={page(a.slug)}>
          <div
            className={
              "story-img " + (Number(a.image.split("-")[1]) >= 17 ? "fit" : "")
            }
          >
            <img src={photo(a.image, true)} alt="" loading="lazy" />
          </div>
          <small>
            {a.blog ? "Blog" : "Press"}
            <span />
            {a.date}
          </small>
          <h3>{a.title}</h3>
        </a>
      ))}
    </div>
  );
}
