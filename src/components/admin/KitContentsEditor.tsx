'use client'

import { ArrowDown, ArrowUp, ListChecks, Plus, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  type IncludedItem,
  MAX_INCLUDED_ITEMS,
  MAX_LEARNING_OUTCOMES,
} from '@/lib/kit-contents'

interface KitContentsEditorProps {
  includedItems: IncludedItem[]
  onIncludedItemsChange: (next: IncludedItem[]) => void
  learningOutcomes: string[]
  onLearningOutcomesChange: (next: string[]) => void
}

function moveItem<T>(list: T[], index: number, by: -1 | 1): T[] {
  const target = index + by
  if (target < 0 || target >= list.length) return list
  const next = [...list]
  ;[next[index], next[target]] = [next[target], next[index]]
  return next
}

function RowControls({
  index,
  count,
  label,
  onMove,
  onRemove,
}: {
  index: number
  count: number
  label: string
  onMove: (by: -1 | 1) => void
  onRemove: () => void
}) {
  return (
    <div className="flex shrink-0 items-center">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        disabled={index === 0}
        aria-label={`Move ${label} up`}
        onClick={() => {
          onMove(-1)
        }}
      >
        <ArrowUp className="h-4 w-4" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        disabled={index === count - 1}
        aria-label={`Move ${label} down`}
        onClick={() => {
          onMove(1)
        }}
      >
        <ArrowDown className="h-4 w-4" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={`Remove ${label}`}
        onClick={onRemove}
      >
        <X className="h-4 w-4" />
      </Button>
    </div>
  )
}

/**
 * Admin editor for the shop page's "What's Included" table and the
 * "What You'll Learn" list on the Overview tab.
 */
export function KitContentsEditor({
  includedItems,
  onIncludedItemsChange,
  learningOutcomes,
  onLearningOutcomesChange,
}: KitContentsEditorProps) {
  const updateItem = (index: number, patch: Partial<IncludedItem>) => {
    onIncludedItemsChange(
      includedItems.map((row, i) => (i === index ? { ...row, ...patch } : row)),
    )
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <ListChecks className="h-5 w-5 text-slate-600" aria-hidden="true" />
          <div>
            <CardTitle>Kit Contents</CardTitle>
            <CardDescription>
              The &quot;What&apos;s Included&quot; tab and the &quot;What
              You&apos;ll Learn&quot; list on the shop page. Empty sections are
              hidden.
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-8">
        {/* What's Included */}
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-4">
            <h3 className="text-sm font-medium text-slate-900">
              What&apos;s Included
            </h3>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={includedItems.length >= MAX_INCLUDED_ITEMS}
              onClick={() => {
                onIncludedItemsChange([
                  ...includedItems,
                  { quantity: 1, name: '', description: '' },
                ])
              }}
            >
              <Plus className="mr-2 h-4 w-4" />
              Add Item
            </Button>
          </div>
          {includedItems.length === 0 ? (
            <p className="text-sm text-slate-500">No items added yet.</p>
          ) : (
            <div className="space-y-2">
              <div className="hidden gap-2 px-1 text-xs text-slate-500 sm:flex">
                <span className="w-20">Qty</span>
                <span className="flex-1">Component</span>
                <span className="flex-[1.5]">Description (optional)</span>
                <span className="w-[7.5rem]" />
              </div>
              {includedItems.map((item, index) => (
                <div
                  key={index}
                  className="flex flex-wrap items-center gap-2 sm:flex-nowrap"
                >
                  <Input
                    type="number"
                    min={1}
                    max={999}
                    aria-label="Quantity"
                    value={item.quantity}
                    onChange={(e) => {
                      updateItem(index, {
                        quantity: Number.parseInt(e.target.value, 10) || 1,
                      })
                    }}
                    className="w-20"
                  />
                  <Input
                    placeholder="Component"
                    aria-label="Component"
                    value={item.name}
                    onChange={(e) => {
                      updateItem(index, { name: e.target.value })
                    }}
                    className="min-w-40 flex-1"
                  />
                  <Input
                    placeholder="Description"
                    aria-label="Description"
                    value={item.description}
                    onChange={(e) => {
                      updateItem(index, { description: e.target.value })
                    }}
                    className="min-w-40 flex-[1.5]"
                  />
                  <RowControls
                    index={index}
                    count={includedItems.length}
                    label={item.name || 'item'}
                    onMove={(by) => {
                      onIncludedItemsChange(moveItem(includedItems, index, by))
                    }}
                    onRemove={() => {
                      onIncludedItemsChange(
                        includedItems.filter((_, i) => i !== index),
                      )
                    }}
                  />
                </div>
              ))}
            </div>
          )}
        </section>

        {/* What You'll Learn */}
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-4">
            <h3 className="text-sm font-medium text-slate-900">
              What You&apos;ll Learn
            </h3>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={learningOutcomes.length >= MAX_LEARNING_OUTCOMES}
              onClick={() => {
                onLearningOutcomesChange([...learningOutcomes, ''])
              }}
            >
              <Plus className="mr-2 h-4 w-4" />
              Add Line
            </Button>
          </div>
          {learningOutcomes.length === 0 ? (
            <p className="text-sm text-slate-500">No lines added yet.</p>
          ) : (
            <div className="space-y-2">
              {learningOutcomes.map((line, index) => (
                <div key={index} className="flex items-center gap-2">
                  <span className="w-6 shrink-0 text-center font-mono text-xs text-slate-500">
                    {index + 1}
                  </span>
                  <Input
                    placeholder="e.g. Wire and test a servo"
                    aria-label={`Learning outcome ${index + 1}`}
                    value={line}
                    onChange={(e) => {
                      onLearningOutcomesChange(
                        learningOutcomes.map((l, i) =>
                          i === index ? e.target.value : l,
                        ),
                      )
                    }}
                    className="flex-1"
                  />
                  <RowControls
                    index={index}
                    count={learningOutcomes.length}
                    label={`line ${index + 1}`}
                    onMove={(by) => {
                      onLearningOutcomesChange(
                        moveItem(learningOutcomes, index, by),
                      )
                    }}
                    onRemove={() => {
                      onLearningOutcomesChange(
                        learningOutcomes.filter((_, i) => i !== index),
                      )
                    }}
                  />
                </div>
              ))}
            </div>
          )}
        </section>
      </CardContent>
    </Card>
  )
}
