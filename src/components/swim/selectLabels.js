// Base UI Select mostra o value cru no trigger se não receber `items` com rótulos.

export function toSelectItems(options) {
  return options.map((option) =>
    typeof option === "string"
      ? { value: option, label: option }
      : { value: option.value, label: option.label },
  );
}

export function levelLabel(level) {
  if (!level) return "";
  if (typeof level === "string") return level;
  return level.name ? `${level.code} · ${level.name}` : level.code;
}

export function levelSelectItems(levels, { includeAll = false, allValue = "ALL", allLabel = "Todas as turmas (exemplo)" } = {}) {
  const items = levels.map((level) => ({
    value: level.code,
    label: levelLabel(level),
  }));
  if (includeAll) {
    items.unshift({ value: allValue, label: allLabel });
  }
  return items;
}

export function defaultLevelCode(levels, preferred) {
  if (preferred && preferred !== "ALL" && levels.some((level) => level.code === preferred)) {
    return preferred;
  }
  return levels[0]?.code || "";
}
