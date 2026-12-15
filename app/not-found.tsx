import { page } from "@/components/paths";
export default function Missing() {
  return (
    <div className="shell block">
      <h1>Page not found</h1>
      <p>Check the address or browse our equipment.</p>
      <a className="btn" href={page()}>
        Back to home
      </a>
    </div>
  );
}
