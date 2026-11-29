import type { ExplanationBlock, ExplanationCell } from "@yalda/shared/content";
import { ReadingText } from "./ReadingText";

function Cell({ cell }: { cell: ExplanationCell }) {
  return cell.kind === "text" ? cell.text.es : (
    <>
      <ReadingText sentence={cell.sentence} details />
      <small className="explanation-translation">{cell.sentence.translation.es}</small>
    </>
  );
}

/** Shared by preparation cards and the explanation consulted after a review answer. */
export function GrammarExplanation({ block }: { block: ExplanationBlock }) {
  if (block.kind === "table") return (
    <div className="explanation-table" role="region" aria-label={block.title.es} tabIndex={0}
      onPointerDown={event => event.stopPropagation()}>
      <table className={block.columns.length === 2 ? "explanation-pair" : undefined}>
        <caption>{block.title.es}</caption>
        <thead><tr>{block.columns.map((column, i) => <th key={i} scope="col">{column.es}</th>)}</tr></thead>
        <tbody>{block.rows.map((row, i) => (
          <tr key={i}>{row.map((cell, j) => j === 0
            ? <th key={j} scope="row"><Cell cell={cell} /></th>
            : <td key={j}><Cell cell={cell} /></td>)}</tr>
        ))}</tbody>
      </table>
    </div>
  );
  return (
    <section className="explanation-block">
      <h3>{block.title.es}</h3>
      {block.kind === "paragraph" ? <p>{block.text.es}</p>
        : <ul>{block.items.map((item, i) => <li key={i}>{item.es}</li>)}</ul>}
    </section>
  );
}
