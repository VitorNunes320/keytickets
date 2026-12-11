import { useEffect, useMemo, useState } from "react";
import { Check, ChevronsUpDown, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import { ScrollArea } from "@/components/ui/scroll-area";

export interface CategoryOption { id: string; name: string }

interface CategoryAutocompleteProps {
  value?: string | undefined;
  onChange: (value: string | undefined) => void;
  allowNone?: boolean;
  placeholder?: string;
  disabled?: boolean;
  fetchOnOpen?: boolean; // se true só busca quando abre
  className?: string;
  forceRefreshKey?: number; // altera para forçar refetch externo
}

export function CategoryAutocomplete({
  value,
  onChange,
  allowNone = true,
  placeholder = "Selecione a categoria",
  disabled,
  fetchOnOpen = true,
  className,
  forceRefreshKey
}: CategoryAutocompleteProps) {
  const { accessToken } = useAuth();
  const [open, setOpen] = useState(false);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [didFetch, setDidFetch] = useState(false);

  const selected = useMemo(() => categories.find(c => c.id === value), [categories, value]);

  async function fetchCategories(q?: string) {
    if (!accessToken) return;
    setLoading(true); setError(null);
    try {
      const rawBase = (import.meta.env.VITE_API_URL as string | undefined) || "";
      const base = rawBase.replace(/\/$/, "");
      // Preferir endpoint de search se tiver query, senão listar todos
      const urlBase = /\/api$/i.test(base) ? base : `${base}/api`;
      const url = q && q.length > 0 ? `${urlBase}/TicketCategories/search?q=${encodeURIComponent(q)}&page=1&pageSize=20` : `${urlBase}/TicketCategories`;
      const res = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } });
      if (!res.ok) throw new Error("Erro ao buscar categorias");
      const json = await res.json();
      // Endpoint /search retorna plain array, /TicketCategories retorna envelope { success, data }
      let list: any[] = [];
      if (Array.isArray(json)) list = json; else if (json?.data && Array.isArray(json.data)) list = json.data;
      setCategories(list.map(c => ({ id: c.id, name: c.name })).sort((a,b)=>a.name.localeCompare(b.name)));
    } catch (e: any) {
      setError(e.message || "Falha ao carregar");
    } finally { setLoading(false); setDidFetch(true); }
  }

  // Fetch quando abre se configurado
  useEffect(() => {
    if (open && fetchOnOpen && !didFetch) fetchCategories();
  }, [open, fetchOnOpen, didFetch]);

  // Refetch on query debounce (pequeno atraso)
  useEffect(() => {
    const h = setTimeout(() => {
      if (open) fetchCategories(query.trim());
    }, 350);
    return () => clearTimeout(h);
  }, [query, open]);

  // Refetch quando signal externo muda
  useEffect(() => {
    if (forceRefreshKey !== undefined) {
      fetchCategories(query.trim());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [forceRefreshKey]);

  return (
    <Popover open={open} onOpenChange={o => { setOpen(o); if (!o) setQuery(""); }}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
            type="button"
          role="combobox"
          aria-expanded={open}
          disabled={disabled}
          className={cn("w-full justify-between", className)}
        >
          {selected ? selected.name : placeholder}
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
        <Command shouldFilter={false} className="">
          <CommandInput
            placeholder="Buscar categoria..."
            value={query}
            onValueChange={v => setQuery(v)}
          />
          <CommandList>
            {loading && <div className="py-3 text-center text-sm flex items-center justify-center gap-2"><Loader2 className="h-4 w-4 animate-spin"/>Carregando...</div>}
            {!loading && error && <div className="py-3 text-center text-sm text-destructive">{error}</div>}
            {!loading && !error && (
              <ScrollArea className="max-h-60">
                <CommandGroup>

                  {categories.length === 0 && (
                    <CommandEmpty>Nenhuma categoria encontrada</CommandEmpty>
                  )}
                  {categories.map(c => (
                    <CommandItem
                      key={c.id}
                      value={c.name}
                      onSelect={() => { onChange(c.id); setOpen(false); }}
                    >
                      <Check className={cn("mr-2 h-4 w-4", c.id === value ? "opacity-100" : "opacity-0")} />
                      {c.name}
                    </CommandItem>
                  ))}
                </CommandGroup>
              </ScrollArea>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
