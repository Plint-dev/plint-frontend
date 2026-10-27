import { cn } from '@/lib/cn';

interface TabItem {
  value: string;
  label: string;
}

interface TabsProps {
  items: TabItem[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
}

const Tabs = ({ items, value, onChange, className }: TabsProps) => {
  return (
    <div role="tablist" className={cn('flex gap-6', className)}>
      {items.map((item) => {
        const isActive = item.value === value;

        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(item.value)}
            className={cn(
              'flex cursor-pointer flex-col gap-2 text-sm leading-normal whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
              isActive ? 'font-semibold text-fg' : 'text-fg-sub',
            )}
          >
            {item.label}
            <span
              aria-hidden="true"
              className={cn('h-0.5 w-full', isActive && 'bg-fg')}
            />
          </button>
        );
      })}
    </div>
  );
};

export default Tabs;
