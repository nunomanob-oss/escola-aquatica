import React from "react";

export default function LevelTabs({ levels, activeCode, onSelect }) {
  return (
    <div className="px-4 sm:px-8 overflow-x-auto">
      <div className="flex gap-2 min-w-max pb-2">
        {levels.map((level) => {
          const isActive = level.code === activeCode;
          return (
            <button
              key={level.code}
              onClick={() => onSelect(level.code)}
              className={`px-5 py-3 rounded-full text-sm font-semibold whitespace-nowrap transition-all duration-200 active:scale-95 ${
                isActive
                  ? "glass-chip-on"
                  : "glass-chip"
              }`}
            >
              {level.code}
            </button>
          );
        })}
      </div>
    </div>
  );
}