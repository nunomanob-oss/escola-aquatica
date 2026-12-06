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
              className={`px-5 py-3 rounded-xl text-sm font-semibold whitespace-nowrap transition-all duration-200 active:scale-95 ${
                isActive
                  ? "bg-[#9fd8ff] text-[#071c2b] shadow-lg shadow-[#9fd8ff]/30"
                  : "bg-[#0f2a3d] text-[#d6ecf8] hover:bg-[#1a4560]"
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