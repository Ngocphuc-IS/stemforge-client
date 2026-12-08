import { useState } from "react";
import { getFilterSuggestions } from "../lib/trackFilters";

export default function FilterCombobox({ id, value, onChange, options, describedBy, placeholder, className }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const matches = getFilterSuggestions(options, value);
  const expanded = open && options.length > 0;
  const activeOption = expanded && active >= 0 && active < matches.length ? active : -1;

  function choose(option) {
    onChange(option);
    setOpen(false);
    setActive(-1);
  }

  function keyDown(event) {
    if ((event.key === "ArrowDown" || event.key === "ArrowUp") && matches.length) {
      event.preventDefault();
      setOpen(true);
      setActive(event.key === "ArrowDown"
        ? (activeOption + 1) % matches.length : (activeOption <= 0 ? matches.length : activeOption) - 1);
    } else if (event.key === "Enter" && activeOption >= 0) {
      event.preventDefault();
      choose(matches[activeOption]);
    } else if (event.key === "Escape" || event.key === "Tab") {
      setOpen(false);
      setActive(-1);
    }
  }

  return (
    <div className="relative">
      <input
        id={id} role="combobox" aria-autocomplete="list" aria-expanded={expanded}
        aria-controls={expanded ? `${id}-options` : undefined} aria-describedby={describedBy}
        aria-activedescendant={activeOption < 0 ? undefined : `${id}-option-${activeOption}`}
        className={className} value={value} placeholder={placeholder} maxLength={100} autoComplete="off"
        onFocus={() => { setOpen(true); setActive(-1); }}
        onBlur={() => { setOpen(false); setActive(-1); }}
        onChange={event => { onChange(event.target.value); setOpen(true); setActive(-1); }}
        onKeyDown={keyDown}
      />
      {expanded && (
        <ul id={`${id}-options`} role="listbox" aria-label="Suggestions" className="absolute inset-x-0 top-full z-40 mt-1 max-h-52 overflow-y-auto rounded-sm border border-line bg-white py-1 text-sm text-ink shadow-lg">
          {matches.map((option, index) => (
            <li
              key={option} id={`${id}-option-${index}`} role="option" aria-selected={index === activeOption}
              className={`cursor-pointer break-words px-3 py-2 ${index === activeOption ? "bg-ink text-paper" : "hover:bg-paper"}`}
              onMouseDown={event => event.preventDefault()}
              onMouseEnter={() => setActive(index)} onClick={() => choose(option)}
            >{option}</li>
          ))}
          {!matches.length && <li role="option" aria-disabled="true" aria-selected="false" className="px-3 py-2 text-graphite">No suggestions. You can still type a full value.</li>}
        </ul>
      )}
    </div>
  );
}
