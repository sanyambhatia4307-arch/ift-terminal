import { flushSync } from "react-dom";
import { Icon } from "@/components/ui/icon";

/** On phones a row gets a fourth column, so its remove button stays in reach. */
export const ROW_WITH_X =
  "max-[821px]:gap-x-2 max-[821px]:[grid-template-columns:minmax(0,1fr)_auto_auto_auto] max-[821px]:[grid-template-areas:'n_s_p_x'_'n_s_c_x']";

export function RemoveCell({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <td className="max-[821px]:-mr-3 max-[821px]:block max-[821px]:[grid-area:x]">
      <button type="button" className="x" aria-label={label} onClick={onRemove}>
        <Icon name="close" size={18} />
      </button>
    </td>
  );
}

/** "Removed TCS. Undo". Takes the focus, because the button that had it is gone, and hands it back to the row on Undo. */
export function Removed({ name, onUndo }: { name: string; onUndo: () => void }) {
  const undo = () => {
    flushSync(onUndo);
    [...document.querySelectorAll<HTMLButtonElement>("button.x")].find((b) => b.ariaLabel?.includes(name))?.focus();
  };
  return (
    <span className="text-second">
      Removed {name}.{" "}
      <button type="button" autoFocus className="link min-h-11 px-1 text-ink" aria-label={`Undo removing ${name}`} onClick={undo}>
        Undo
      </button>
    </span>
  );
}

/** The same line in the place the row had. */
export function RemovedRow({ span, ...rest }: { span: number; name: string; onUndo: () => void }) {
  return (
    <tr>
      <td className="c-n" colSpan={span}>
        <Removed {...rest} />
      </td>
    </tr>
  );
}
