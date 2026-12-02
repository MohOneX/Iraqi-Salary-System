"use client"

import { useRef } from "react"
import { Tabs as TabsPrimitive } from "@base-ui/react/tabs"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

const MOVE_THRESHOLD_PX = 12

function Tabs({
  className,
  orientation = "horizontal",
  ...props
}: TabsPrimitive.Root.Props) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      data-orientation={orientation}
      className={cn(
        "group/tabs flex gap-2 data-horizontal:flex-col",
        className
      )}
      {...props}
    />
  )
}

const tabsListVariants = cva(
  "group/tabs-list inline-flex h-auto w-fit items-center justify-center rounded-lg p-[3px] text-muted-foreground group-data-vertical/tabs:h-fit group-data-vertical/tabs:flex-col data-[variant=line]:rounded-none",
  {
    variants: {
      variant: {
        default: "bg-muted",
        line: "gap-1 bg-transparent",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function TabsList({
  className,
  variant = "default",
  ...props
}: TabsPrimitive.List.Props & VariantProps<typeof tabsListVariants>) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      data-variant={variant}
      className={cn(tabsListVariants({ variant }), className)}
      {...props}
    />
  )
}

function TabsTrigger({
  className,
  onClick,
  onPointerDown,
  onPointerMove,
  onPointerCancel,
  ...props
}: TabsPrimitive.Tab.Props) {
  const origin = useRef<{ x: number; y: number } | null>(null)
  const cancelled = useRef(false)

  return (
    <TabsPrimitive.Tab
      data-slot="tabs-trigger"
      className={cn(
        "relative inline-flex h-auto min-h-10 flex-1 touch-manipulation items-center justify-center gap-1.5 rounded-md border border-transparent px-1.5 py-2 text-sm font-medium whitespace-normal text-foreground/60 transition-all group-data-vertical/tabs:w-full group-data-vertical/tabs:justify-start hover:text-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-1 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 has-data-[icon=inline-end]:pr-1 has-data-[icon=inline-start]:pl-1 aria-disabled:pointer-events-none aria-disabled:opacity-50 dark:text-muted-foreground dark:hover:text-foreground group-data-[variant=default]/tabs-list:data-active:shadow-sm group-data-[variant=line]/tabs-list:data-active:shadow-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        "group-data-[variant=line]/tabs-list:bg-transparent group-data-[variant=line]/tabs-list:data-active:bg-transparent dark:group-data-[variant=line]/tabs-list:data-active:border-transparent dark:group-data-[variant=line]/tabs-list:data-active:bg-transparent",
        "data-active:bg-background data-active:text-foreground dark:data-active:border-input dark:data-active:bg-input/30 dark:data-active:text-foreground",
        className
      )}
      onPointerDown={(event) => {
        if (event.pointerType === "mouse" && event.button !== 0) return
        origin.current = { x: event.clientX, y: event.clientY }
        cancelled.current = false
        onPointerDown?.(event)
      }}
      onPointerMove={(event) => {
        if (origin.current && !cancelled.current) {
          const dx = Math.abs(event.clientX - origin.current.x)
          const dy = Math.abs(event.clientY - origin.current.y)
          if (dx > MOVE_THRESHOLD_PX || dy > MOVE_THRESHOLD_PX) {
            cancelled.current = true
          }
        }
        onPointerMove?.(event)
      }}
      onPointerCancel={(event) => {
        cancelled.current = true
        origin.current = null
        onPointerCancel?.(event)
      }}
      onClick={(event) => {
        if (cancelled.current) {
          event.preventDefault()
          event.stopPropagation()
          cancelled.current = false
          origin.current = null
          return
        }
        origin.current = null
        onClick?.(event)
      }}
      {...props}
    />
  )
}

function TabsContent({ className, ...props }: TabsPrimitive.Panel.Props) {
  return (
    <TabsPrimitive.Panel
      data-slot="tabs-content"
      className={cn(
        "relative z-0 flex-1 text-sm outline-none data-hidden:hidden",
        className
      )}
      {...props}
    />
  )
}

export { Tabs, TabsList, TabsTrigger, TabsContent, tabsListVariants }
