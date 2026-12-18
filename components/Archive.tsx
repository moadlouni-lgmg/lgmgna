"use client";
import { useState } from "react";
import { Stories, type Story } from "./Stories";

export function Archive({ posts }: { posts: Story[] }) {
  const [query, setQuery] = useState("");
  const filtered = posts.filter((p) =>
    [p.title, p.author, p.date]
      .join(" ")
      .toLowerCase()
      .includes(query.toLowerCase().trim()),
  );
  return (
    <>
      <label className="story-search">
        Search articles{" "}
        <span role="status">
          {filtered.length} of {posts.length}
        </span>
        <input
          type="search"
          placeholder="Title, author or date"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      {filtered.length ? (
        <Stories posts={filtered} />
      ) : (
        <p className="empty">
          No matching articles.{" "}
          <button onClick={() => setQuery("")}>Show all articles</button>
        </p>
      )}
    </>
  );
}
