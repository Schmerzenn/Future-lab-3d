"use client";

import type {
  ChangeEvent,
  KeyboardEvent,
  ReactNode,
  SelectHTMLAttributes
} from "react";
import {
  Children,
  isValidElement,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState
} from "react";
import { cn } from "./cn";
import { SelectChevron, selectFieldClass, selectFieldState, selectMenuClass, selectOptionClass } from "./select-appearance";

type SelectOption = {
  disabled?: boolean;
  label: string;
  value: string;
};

const SELECT_OPEN_EVENT = "app-select-open";

type SelectProps = Omit<
  SelectHTMLAttributes<HTMLSelectElement>,
  "children" | "multiple" | "size"
> & {
  children: ReactNode;
  emptyText?: string;
  error?: string;
  helperText?: string;
  label?: string;
  placeholder?: string;
  searchable?: boolean;
};

function normalizeSearch(value: string) {
  return value.toLowerCase().replaceAll("ё", "е");
}

function getTextContent(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") {
    return String(node);
  }

  if (Array.isArray(node)) {
    return node.map(getTextContent).join("");
  }

  return "";
}

function extractOptions(children: ReactNode): SelectOption[] {
  return Children.toArray(children).flatMap((child) => {
    if (!isValidElement(child)) {
      return [];
    }

    const props = child.props as {
      children?: ReactNode;
      disabled?: boolean;
      value?: string | number;
    };

    return [
      {
        disabled: props.disabled,
        label: getTextContent(props.children),
        value: String(props.value ?? "")
      }
    ];
  });
}

function createSelectChangeEvent(
  name: string | undefined,
  value: string
): ChangeEvent<HTMLSelectElement> {
  return {
    target: {
      name,
      value
    }
  } as ChangeEvent<HTMLSelectElement>;
}

export function Select({
  children,
  className,
  defaultValue,
  disabled,
  emptyText = "Ничего не найдено",
  error,
  helperText,
  id,
  label,
  name,
  onChange,
  placeholder,
  searchable = false,
  value,
  ...props
}: SelectProps) {
  const generatedId = useId();
  const selectId = id ?? name ?? generatedId;
  const listboxId = useId();
  const instanceId = useId();
  const wrapperRef = useRef<HTMLLabelElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [internalValue, setInternalValue] = useState(
    String(value ?? defaultValue ?? "")
  );
  const options = useMemo(() => extractOptions(children), [children]);
  const currentValue = String(value ?? internalValue);
  const selectedOption = options.find((option) => option.value === currentValue);
  const normalizedQuery = normalizeSearch(query.trim());
  const visibleOptions =
    searchable && normalizedQuery
      ? options.filter((option) =>
          normalizeSearch(option.label).includes(normalizedQuery)
        )
      : options;
  const enabledOptions = visibleOptions.filter((option) => !option.disabled);
  const activeOption = enabledOptions[activeIndex];

  function openList(nextQuery = "") {
    if (disabled) {
      return;
    }

    window.dispatchEvent(
      new CustomEvent(SELECT_OPEN_EVENT, {
        detail: {
          id: instanceId
        }
      })
    );
    setQuery(nextQuery);
    setIsOpen(true);
    setActiveIndex(
      Math.max(
        enabledOptions.findIndex((option) => option.value === currentValue),
        0
      )
    );
  }

  function closeList() {
    setIsOpen(false);
    setQuery("");
  }

  function selectOption(option: SelectOption) {
    if (option.disabled) {
      return;
    }

    setInternalValue(option.value);
    onChange?.(createSelectChangeEvent(name, option.value));
    closeList();
  }

  function moveActiveIndex(direction: 1 | -1) {
    setActiveIndex((currentIndex) => {
      const lastIndex = Math.max(enabledOptions.length - 1, 0);
      const nextIndex = currentIndex + direction;

      if (nextIndex < 0) {
        return lastIndex;
      }

      if (nextIndex > lastIndex) {
        return 0;
      }

      return nextIndex;
    });
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement | HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();

      if (!isOpen) {
        openList();
        return;
      }

      moveActiveIndex(1);
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();

      if (!isOpen) {
        openList();
        return;
      }

      moveActiveIndex(-1);
      return;
    }

    if (event.key === "Enter" && isOpen) {
      event.preventDefault();

      if (activeOption) {
        selectOption(activeOption);
      }
      return;
    }

    if (event.key === "Escape") {
      event.preventDefault();
      closeList();
      return;
    }

    if (event.key === "Tab") {
      closeList();
    }
  }

  useEffect(() => {
    setInternalValue(String(value ?? defaultValue ?? ""));
  }, [defaultValue, value]);

  useEffect(() => {
    function handleSelectOpen(event: Event) {
      const detail = (event as CustomEvent<{ id?: string }>).detail;

      if (detail?.id !== instanceId) {
        closeList();
      }
    }

    window.addEventListener(SELECT_OPEN_EVENT, handleSelectOpen);

    return () => {
      window.removeEventListener(SELECT_OPEN_EVENT, handleSelectOpen);
    };
  }, [instanceId]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    function handlePointerDown(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !wrapperRef.current?.contains(event.target)
      ) {
        closeList();
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [isOpen]);

  return (
    <label
      className={cn(
        "relative block space-y-2",
        isOpen ? "z-[100]" : "z-auto"
      )}
      htmlFor={selectId}
      ref={wrapperRef}
    >
      {label ? (
        <span className="text-sm font-semibold text-foreground">{label}</span>
      ) : null}
      <input name={name} type="hidden" value={currentValue} />
      <div className="relative">
        {searchable && isOpen ? (
          <input
            aria-activedescendant={
              activeOption ? `${listboxId}-${activeIndex}` : undefined
            }
            aria-autocomplete="list"
            aria-controls={listboxId}
            aria-expanded={isOpen}
            aria-invalid={Boolean(error)}
            className={cn(
              selectFieldClass,
              selectFieldState(isOpen, Boolean(error)),
              className
            )}
            disabled={disabled}
            id={selectId}
            onChange={(event) => {
              setQuery(event.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder={placeholder ?? selectedOption?.label}
            role="combobox"
            type="text"
            value={query}
          />
        ) : (
          <button
            aria-controls={listboxId}
            aria-expanded={isOpen}
            aria-haspopup="listbox"
            className={cn(
              selectFieldClass,
              selectFieldState(isOpen, Boolean(error)),
              "flex items-center justify-between gap-3",
              className
            )}
            disabled={disabled}
            id={selectId}
            onClick={() => (isOpen ? closeList() : openList())}
            onKeyDown={handleKeyDown}
            type="button"
          >
            <span
              className={cn(
                "min-w-0 truncate",
                !selectedOption && "text-muted"
              )}
            >
              {selectedOption?.label ?? placeholder ?? "Выберите значение"}
            </span>
          </button>
        )}

        <SelectChevron open={isOpen} />

        {isOpen ? (
          <div
            className={selectMenuClass}
            id={listboxId}
            role="listbox"
          >
            <div className="max-h-72 overflow-y-auto py-2">
              {visibleOptions.map((option) => {
                const optionIndex = enabledOptions.findIndex(
                  (enabledOption) => enabledOption.value === option.value
                );
                const isActive = optionIndex === activeIndex;
                const isSelected = option.value === currentValue;

                return (
                  <button
                    aria-selected={isSelected}
                    className={cn(
                      selectOptionClass,
                      isActive && !option.disabled && "bg-accentSoft text-accentDark",
                      isSelected && "bg-accentSoft text-accentDark"
                    )}
                    disabled={option.disabled}
                    id={
                      optionIndex >= 0 ? `${listboxId}-${optionIndex}` : undefined
                    }
                    key={`${option.value}-${option.label}`}
                    onMouseEnter={() => {
                      if (optionIndex >= 0) {
                        setActiveIndex(optionIndex);
                      }
                    }}
                    onMouseDown={(event) => {
                      event.preventDefault();
                      selectOption(option);
                    }}
                    role="option"
                    type="button"
                  >
                    <span>{option.label}</span>
                    {isSelected ? <span aria-hidden="true">✓</span> : null}
                  </button>
                );
              })}
              {visibleOptions.length === 0 ? (
                <p className="px-4 py-2.5 text-sm font-medium text-muted">
                  {emptyText}
                </p>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
      {error ? (
        <span className="text-sm font-medium text-red-600">{error}</span>
      ) : helperText ? (
        <span className="text-sm text-muted">{helperText}</span>
      ) : null}
      {props.required ? (
        <input
          aria-hidden="true"
          className="sr-only"
          required
          tabIndex={-1}
          value={currentValue}
          onChange={() => undefined}
        />
      ) : null}
    </label>
  );
}
