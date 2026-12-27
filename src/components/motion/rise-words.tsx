/** A headline whose words come up from behind their own line, one after another. */
export function RiseWords({ children }: { children: string }) {
  return children.split(" ").map((word, i) => (
    <span key={i}>
      {i > 0 && " "}
      <span className="rise-word">
        <span style={{ ["--i" as string]: i }}>{word}</span>
      </span>
    </span>
  ));
}
