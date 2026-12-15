const paths = {
  right: "M3 12h17m-7-7 7 7-7 7",
  left: "M21 12H4m7-7-7 7 7 7",
  external: "M5 19 19 5M6 5h13v13",
  down: "m6 9 6 6 6-6",
  close: "M5 5l14 14M19 5 5 19",
  menu: "M2 5h20M2 12h20M2 19h20",
  search: "M17.5 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0zM16 16l6 6",
  file: "M6 2h8l5 5v15H5V2h1m8 0v6h5m-10 5h6m-6 4h4",
  download: "M12 2v13m-5-5 5 5 5-5M3 16v5h18v-5",
  check: "m3 12 6 6L21 5",
  plus: "M3 12h18M12 3v18",
  phone:
    "M5 3h4l2 5-3 2a15 15 0 0 0 6 6l2-3 5 2v4a2 2 0 0 1-2 2C11 21 3 13 3 5a2 2 0 0 1 2-2Z",
  mail: "M2 5h20v14H2ZM2 5l10 8L22 5",
};
export function Icon({
  name = "right",
  size = 22,
}: {
  name?: keyof typeof paths;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}
