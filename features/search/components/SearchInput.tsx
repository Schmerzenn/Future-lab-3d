import { Button } from "@/components/ui";
import { cn } from "@/components/ui/cn";
import { MAX_SEARCH_QUERY_LENGTH } from "@/features/search/search.validation";

type SearchInputProps = {
  className?: string;
  defaultValue?: string;
  inputId?: string;
  size?: "compact" | "default";
};

export function SearchInput({
  className,
  defaultValue = "",
  inputId = "site-search",
  size = "default"
}: SearchInputProps) {
  const isCompact = size === "compact";

  return (
    <form
      action="/search"
      className={cn(
        "flex w-full items-center",
        isCompact ? "max-w-xs" : "max-w-2xl",
        className
      )}
      method="get"
      role="search"
    >
      <label className="sr-only" htmlFor={inputId}>
        Поиск по товарам
      </label>
      {isCompact ? (
        <div className="relative w-full">
          <button
            aria-label="Найти"
            className="absolute left-3 top-1/2 grid size-5 -translate-y-1/2 place-items-center text-muted transition hover:text-foreground"
            type="submit"
          >
          <svg
            aria-hidden="true"
            className="size-5"
            fill="none"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="m21 21-4.3-4.3"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
            />
            <circle
              cx="11"
              cy="11"
              r="6.5"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
            />
          </svg>
          </button>
          <input
            className="h-10 w-full min-w-0 rounded-full border border-transparent bg-surfaceMuted pl-10 pr-4 text-sm font-medium text-foreground outline-none transition placeholder:text-muted focus:border-accent focus:bg-surface focus:ring-4 focus:ring-accentSoft"
            defaultValue={defaultValue}
            id={inputId}
            maxLength={MAX_SEARCH_QUERY_LENGTH}
            name="q"
            placeholder="Поиск по товарам"
            type="search"
          />
        </div>
      ) : (
        <>
          <input
            className="h-12 min-w-0 flex-1 rounded-full border border-transparent bg-surfaceMuted px-4 text-sm font-medium text-foreground outline-none transition placeholder:text-muted focus:border-accent focus:bg-surface focus:ring-4 focus:ring-accentSoft"
            defaultValue={defaultValue}
            id={inputId}
            maxLength={MAX_SEARCH_QUERY_LENGTH}
            name="q"
            placeholder="Поиск по товарам"
            type="search"
          />
          <Button className="ml-2 shrink-0" size="md" type="submit">
            Найти
          </Button>
        </>
      )}
    </form>
  );
}
