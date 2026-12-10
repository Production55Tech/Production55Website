import { ChevronDown } from "lucide-react";
import { useState, useEffect } from "react";

export default function DropDown({ options, placeholderText, value, disabled, onChange, name }) {
  const [isOpen, setIsOpen] = useState(false);
  const [hasSelected, setHasSelected] = useState(false);
  const [selectedValue, setSelectedValue] = useState("");

  // Sync with controlled value from parent
  useEffect(() => {
    if (value !== undefined) {
      setSelectedValue(value);
      setHasSelected(!!value);
    }
  }, [value]);

  const handleSelect = (cat) => {
    setSelectedValue(cat);
    setHasSelected(true);
    setIsOpen(false);
    onChange?.({ target: { name, value: cat } });
  };

  return (
    <div
      onClick={() => !disabled && setIsOpen(!isOpen)}
      disabled={disabled}
      className="relative border-2 select-none cursor-pointer w-full border-white/40 rounded-lg h-[3.5vh] font-prodFont p-2 bg-white/5 text-gray-500 focus:outline-none focus:ring-2 focus:ring-prod-pink focus:border-transparent transition-colors duration-100 disabled:opacity-50"
    >
      {!hasSelected ? (
        <div className="flex justify-between items-center h-full">
          {placeholderText}
          <ChevronDown />
        </div>
      ) : (
        <div className="flex justify-between items-center h-full text-white capitalize">
          {selectedValue.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase())}
          <ChevronDown />
        </div>
      )}
      {isOpen && !disabled && (
        <div className="absolute top-full left-0 mt-1 w-full rounded-lg bg-black border border-white/20 z-10">
          {options.map((cat) => (
            <div
              key={cat}
              onClick={() => handleSelect(cat)}
              className="text-white font-prodFont p-1 px-3 w-full hover:text-prod-pink hover:bg-white/10"
            >
              {cat.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase())}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
