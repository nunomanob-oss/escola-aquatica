import React from "react";

export default function FilterChipRow({ items, activeValue, onSelect }) {
  return (
    <div className="px-4 sm:px-8 overflow-x-auto">
      <div className="flex gap-2 min-w-max pb-2">
        {items.map((item) => {
          const isActive = item.value === activeValue;
          return (
            <button
              key={item.value}
              onClick={() => onSelect(item.value)}
              className={`px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap transition-all duration-200 active:scale-95 ${
                isActive
                  ? "bg-[#9fd8ff] text-[#071c2b]"
                  : "bg-[#0f2a3d] text-[#d6ecf8] hover:bg-[#1a4560]"
              }`}
            >
              {item.label}
              {typeof item.count === "number" && (
                <span className={`ml-2 text-[11px] ${isActive ? "text-[#071c2b]/70" : "text-[#8fb4cc]"}`}>
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}