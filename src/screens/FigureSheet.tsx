import { Figure } from '../figures/Figure';
import { FIGURES } from '../figures/poses';

/** Dev view of every move diagram: #/figures */
export function FigureSheet() {
  return (
    <div className="figure-sheet">
      {Object.keys(FIGURES).map((id) => (
        <div key={id} className="figure-cell">
          <Figure id={id} still />
          <div className="label">{id}</div>
        </div>
      ))}
    </div>
  );
}
