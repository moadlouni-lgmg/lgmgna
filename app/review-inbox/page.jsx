import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { localInbox } from "@/server/runtime";
import { workflows } from "@/components/workflows";
import { Icon } from "@/components/icons";
export const dynamic = "force-dynamic";
export const metadata = { title: "Local test inbox" };

export default async function Inbox() {
  const db = localInbox((await headers()).get("host"));
  if (!db) notFound();
  const { results } = await db
    .prepare(
      "SELECT id,received,workflow,payload FROM requests ORDER BY received DESC LIMIT 50",
    )
    .all();
  return (
    <section className="shell block legal-page">
      <div className="kicker">Local staging</div>
      <h1>Test inbox</h1>
      <p>
        Latest 50 fictional requests on this computer. No email, CRM updates,
        orders or registrations are sent.
      </p>
      {!results.length && <p>No test requests yet.</p>}
      {results.map((row) => {
        const workflow = workflows[row.workflow],
          values = JSON.parse(row.payload);
        return (
          <details key={row.id}>
            <summary>
              {workflow.title} · {row.id.slice(0, 8)} <Icon name="plus" />
            </summary>
            <p>{row.received}</p>
            <dl>
              {workflow.fields
                .filter((f) => values[f.id])
                .map((f) => (
                  <div key={f.id}>
                    <dt>{f.label}</dt>
                    <dd>{values[f.id]}</dd>
                  </div>
                ))}
            </dl>
          </details>
        );
      })}
    </section>
  );
}
