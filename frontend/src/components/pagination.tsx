import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ChevronLeft, ChevronRight } from "lucide-react";
import React, { useMemo } from "react";

export interface PaginationProps {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  pageSizeOptions?: number[];
  isLoading?: boolean;
  className?: string;
  showPageSize?: boolean; // allow hide page size if not needed
  layout?: 'stacked' | 'inline'; // inline: tudo em uma barra embaixo
  labels?: {
    page?: string;
    of?: string;
    items?: string;
    perPage?: string;
    prev?: string;
    next?: string;
  };
}

// Always render, even if only 1 page (requirement)
export const Pagination: React.FC<PaginationProps> = ({
  page,
  pageSize,
  total,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [5, 10, 20, 50],
  isLoading = false,
  className = "",
  showPageSize = true,
  layout = 'stacked',
  labels = {}
}) => {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  const finalLabels = {
    page: 'Página',
    of: 'de',
    items: 'registro(s)',
    perPage: 'Itens por página',
    prev: 'Anterior',
    next: 'Próxima',
    ...labels
  };

  const buttons = useMemo(() => {
    const maxButtons = 7; // includes potential ellipsis slots
    const result: Array<{ key: string; page?: number; label: string; disabled?: boolean; current?: boolean } > = [];
    if (totalPages <= maxButtons) {
      for (let i = 1; i <= totalPages; i++) result.push({ key: `p-${i}`, page: i, label: String(i), current: i === page });
      return result;
    }
    const showStart = page <= 4;
    const showEnd = page >= totalPages - 3;
    if (showStart) {
      for (let i = 1; i <= 5; i++) result.push({ key: `p-${i}`, page: i, label: String(i), current: i === page });
      result.push({ key: 'ellipsis-end', label: '…', disabled: true });
      result.push({ key: `p-${totalPages}`, page: totalPages, label: String(totalPages), current: page === totalPages });
    } else if (showEnd) {
      result.push({ key: 'p-1', page: 1, label: '1', current: page === 1 });
      result.push({ key: 'p-2', page: 2, label: '2', current: page === 2 });
      const start = totalPages - 4;
      for (let i = start; i <= totalPages; i++) result.push({ key: `p-${i}`, page: i, label: String(i), current: i === page });
    } else {
      result.push({ key: 'p-1', page: 1, label: '1', current: page === 1 });
      const prev = page - 1;
      const next = page + 1;
      result.push({ key: `p-${prev}`, page: prev, label: String(prev), current: prev === page });
      result.push({ key: `p-${page}`, page: page, label: String(page), current: true });
      result.push({ key: `p-${next}`, page: next, label: String(next), current: next === page });
      result.push({ key: 'ellipsis-end', label: '…', disabled: true });
      result.push({ key: `p-${totalPages}`, page: totalPages, label: String(totalPages), current: page === totalPages });
    }
    return result;
  }, [page, totalPages]);

  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);

  const ButtonsBlock = (
    <div className="flex items-center justify-center gap-1 flex-wrap">
      <Button variant="outline" size="icon" disabled={page===1 || isLoading} onClick={()=> onPageChange(Math.max(1, page-1))} className="h-8 w-8" aria-label={finalLabels.prev}><ChevronLeft className="h-4 w-4" /></Button>
      {buttons.map(b => b.page ? (
        <Button key={b.key} variant={b.current? 'default':'outline'} size="sm" disabled={isLoading} className={`h-8 px-3 ${b.current? 'font-bold':''}`} onClick={()=> onPageChange(b.page!)}>
          {b.label}
        </Button>
      ) : (
        <Button key={b.key} variant="outline" size="sm" disabled className="h-8 px-3">{b.label}</Button>
      ))}
      <Button variant="outline" size="icon" disabled={page===totalPages || isLoading} onClick={()=> onPageChange(Math.min(totalPages, page+1))} className="h-8 w-8" aria-label={finalLabels.next}><ChevronRight className="h-4 w-4" /></Button>
    </div>
  );

  const PageSizeBlock = showPageSize && onPageSizeChange && (
    <div className="flex items-center gap-2">
      <span className="text-xs text-muted-foreground">{finalLabels.perPage}</span>
      <Select value={String(pageSize)} onValueChange={(v)=> { onPageSizeChange(Number(v)); onPageChange(1); }}>
        <SelectTrigger className="h-8 w-[90px] text-xs"><SelectValue /></SelectTrigger>
        <SelectContent>
          {pageSizeOptions.map(opt => <SelectItem key={opt} value={String(opt)}>{opt}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  );

  const SummaryBlock = (
    <div className="flex items-center gap-2 text-xs text-muted-foreground">
      <span>{finalLabels.page} {page} {finalLabels.of} {totalPages}</span>
      <span>•</span>
      <span>{total} {finalLabels.items}</span>
      <span className="hidden sm:inline">•</span>
      <span className="hidden sm:inline">{from}-{to}</span>
    </div>
  );

  if (layout === 'inline') {
    return (
      <div className={`w-full flex flex-wrap items-center justify-between gap-4 ${className}`}>
        {SummaryBlock}
        <div className="flex-1 flex justify-center min-w-[200px]">{ButtonsBlock}</div>
        {PageSizeBlock}
      </div>
    );
  }

  return (
    <div className={`flex flex-col gap-3 ${className}`}>      
      <div className="flex flex-wrap items-center justify-between gap-4">
        {SummaryBlock}
        {PageSizeBlock}
      </div>
      {ButtonsBlock}
    </div>
  );
};

export default Pagination;
