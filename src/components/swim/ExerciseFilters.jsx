import React, { useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ATHLETE_LEVEL_OPTIONS,
  CATEGORY_OPTIONS,
  EQUIPMENT_OPTIONS,
  STYLE_OPTIONS,
} from "./exerciseMeta";
import { hasActiveFilters, SOURCE_OPTIONS } from "./libraryQuery";

const ALL = "__all";
const fieldStyles = "bg-[#062b16] border-[#186a35] text-white placeholder:text-[#9bd0a8]";
const menuStyles = "bg-[#0d3f22] border-[#186a35] text-white";

function advancedFilterCount(filters) {
  return ["source", "style", "category", "equipment", "level"].filter((key) => Boolean(filters[key]))
    .length;
}

function FilterSelect({ value, onChange, placeholder, options }) {
  // Sem `items`, o Select mostra o valor interno ("__all") em vez do rótulo.
  const items = [{ value: ALL, label: placeholder }, ...options.map((option) => ({ value: option, label: option }))];
  return (
    <Select items={items} value={value || ALL} onValueChange={(next) => onChange(next === ALL ? "" : next)}>
      <SelectTrigger className={`${fieldStyles} w-full`}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent className={menuStyles}>
        <SelectItem value={ALL}>{placeholder}</SelectItem>
        {options.map((option) => (
          <SelectItem key={option} value={option}>
            {option}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export default function ExerciseFilters({ filters, onChange, onClear }) {
  const [open, setOpen] = useState(false);
  const set = (key) => (value) => onChange({ ...filters, [key]: value });
  const activeCount = advancedFilterCount(filters);

  const clearAdvanced = () => {
    onChange({
      ...filters,
      source: "",
      style: "",
      category: "",
      equipment: "",
      level: "",
    });
  };

  return (
    <>
      <div className="flex min-w-0 flex-1 items-center gap-2 sm:max-w-md lg:max-w-lg">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#9bd0a8]" />
          <Input
            value={filters.q}
            onChange={(e) => set("q")(e.target.value)}
            placeholder="Pesquisar…"
            className={`${fieldStyles} h-8 rounded-lg pl-9`}
          />
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={() => setOpen(true)}
          aria-label="Abrir filtros"
          className={`relative h-8 shrink-0 gap-1.5 rounded-lg border-[#186a35] bg-[#0d3f22] px-2.5 text-[#d8f0da] hover:bg-[#186a35] hover:text-white ${
            activeCount ? "border-[#2fe06b]/50" : ""
          }`}
        >
          <SlidersHorizontal className="size-4" />
          <span className="hidden sm:inline">Filtros</span>
          {activeCount > 0 ? (
            <span className="absolute -right-1.5 -top-1.5 flex size-5 items-center justify-center rounded-full bg-[#2fe06b] text-[11px] font-bold text-[#062b16]">
              {activeCount}
            </span>
          ) : null}
        </Button>

        {hasActiveFilters(filters) ? (
          <Button
            type="button"
            variant="ghost"
            onClick={onClear}
            aria-label="Limpar pesquisa e filtros"
            className="hidden h-8 shrink-0 px-2 text-[#9bd0a8] hover:bg-[#186a35] hover:text-white sm:inline-flex"
          >
            <X className="size-4" />
          </Button>
        ) : null}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="border-[#186a35] bg-[#0d3f22] text-white sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-white">Filtros</DialogTitle>
            <DialogDescription className="text-[#9bd0a8]">
              Afina a biblioteca por origem, estilo, categoria, equipamento ou nível.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-3">
            <FilterSelect
              value={filters.source}
              onChange={set("source")}
              placeholder="Origem"
              options={SOURCE_OPTIONS}
            />
            <FilterSelect
              value={filters.style}
              onChange={set("style")}
              placeholder="Estilo"
              options={STYLE_OPTIONS}
            />
            <FilterSelect
              value={filters.category}
              onChange={set("category")}
              placeholder="Categoria"
              options={CATEGORY_OPTIONS}
            />
            <FilterSelect
              value={filters.equipment}
              onChange={set("equipment")}
              placeholder="Equipamento"
              options={EQUIPMENT_OPTIONS}
            />
            <FilterSelect
              value={filters.level}
              onChange={set("level")}
              placeholder="Nível do atleta"
              options={ATHLETE_LEVEL_OPTIONS}
            />
          </div>

          <div className="flex gap-2 pt-1">
            <Button
              type="button"
              variant="ghost"
              onClick={clearAdvanced}
              disabled={activeCount === 0}
              className="flex-1 text-[#d8f0da] hover:bg-[#186a35] hover:text-white disabled:opacity-40"
            >
              Limpar filtros
            </Button>
            <Button
              type="button"
              onClick={() => setOpen(false)}
              className="flex-1 bg-[#2fe06b] font-semibold text-[#062b16] hover:bg-[#2fe06b]/90"
            >
              Ver resultados
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
