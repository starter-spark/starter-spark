'use client'

import { ArrowDown, ArrowUp, Palette, Plus, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import {
  type FilamentColorEntry,
  MAX_COLOR_NAME_LENGTH,
  MAX_FILAMENT_COLORS,
  MAX_SWATCH_STOPS,
  swatchBackground,
} from '@/lib/filament-colors'
import { cn } from '@/lib/utils'

interface FilamentColorEditorProps {
  value: FilamentColorEntry[]
  onChange: (next: FilamentColorEntry[]) => void
}

const NEW_COLOR: FilamentColorEntry = {
  name: '',
  colors: ['#1f2f6b'],
  inStock: true,
}

/**
 * Admin editor for a kit's filament colours: each row has a custom name,
 * one colour (solid dot) or up to four (gradient dot), and an in-stock switch.
 */
export function FilamentColorEditor({
  value,
  onChange,
}: FilamentColorEditorProps) {
  const update = (index: number, patch: Partial<FilamentColorEntry>) => {
    onChange(value.map((row, i) => (i === index ? { ...row, ...patch } : row)))
  }

  const move = (index: number, by: -1 | 1) => {
    const target = index + by
    if (target < 0 || target >= value.length) return
    const next = [...value]
    ;[next[index], next[target]] = [next[target], next[index]]
    onChange(next)
  }

  const names = value.map((row) => row.name.trim().toLowerCase())

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Palette className="h-5 w-5 text-slate-600" aria-hidden="true" />
            <div>
              <CardTitle>Filament Colors</CardTitle>
              <CardDescription>
                Colours buyers pick from. Give each one a name and a colour,
                or add more colours to make a gradient. Leave empty for kits
                without a colour choice.
              </CardDescription>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={value.length >= MAX_FILAMENT_COLORS}
            onClick={() => {
              onChange([...value, { ...NEW_COLOR, colors: [...NEW_COLOR.colors] }])
            }}
          >
            <Plus className="mr-2 h-4 w-4" />
            Add Color
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {value.length === 0 ? (
          <p className="text-sm text-slate-500">No colours added yet.</p>
        ) : (
          <div className="space-y-3">
            {value.map((row, index) => {
              const trimmed = row.name.trim().toLowerCase()
              const duplicate =
                trimmed !== '' && names.indexOf(trimmed) !== index
              const missingName = trimmed === ''
              return (
                <div
                  key={index}
                  className="flex flex-wrap items-center gap-3 rounded border border-slate-200 p-3"
                >
                  {/* Live preview, as buyers see it */}
                  <span
                    aria-hidden="true"
                    className={cn(
                      'relative block h-9 w-9 shrink-0 overflow-hidden rounded-full border border-slate-300',
                      !row.inStock && 'opacity-60',
                    )}
                    style={{ background: swatchBackground(row.colors) }}
                  >
                    {!row.inStock && (
                      <span className="absolute left-1/2 top-1/2 h-0.5 w-[130%] -translate-x-1/2 -translate-y-1/2 -rotate-45 bg-red-600" />
                    )}
                  </span>

                  <div className="min-w-40 flex-1">
                    <Input
                      placeholder="Name, e.g. Midnight"
                      aria-label={`Colour ${index + 1} name`}
                      maxLength={MAX_COLOR_NAME_LENGTH}
                      value={row.name}
                      aria-invalid={duplicate || missingName}
                      onChange={(e) => {
                        update(index, { name: e.target.value })
                      }}
                    />
                    {duplicate && (
                      <p className="mt-1 text-xs text-red-600">
                        Another colour already has this name.
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    {row.colors.map((hex, stop) => (
                      <div key={stop} className="relative">
                        <input
                          type="color"
                          aria-label={`Colour ${index + 1}, shade ${stop + 1}`}
                          value={hex}
                          onChange={(e) => {
                            const colors = [...row.colors]
                            colors[stop] = e.target.value
                            update(index, { colors })
                          }}
                          className="h-9 w-9 cursor-pointer rounded border border-slate-200 bg-white p-0.5"
                        />
                        {row.colors.length > 1 && (
                          <button
                            type="button"
                            aria-label={`Remove shade ${stop + 1}`}
                            onClick={() => {
                              update(index, {
                                colors: row.colors.filter((_, i) => i !== stop),
                              })
                            }}
                            className="absolute -right-1.5 -top-1.5 flex h-4 w-4 cursor-pointer items-center justify-center rounded-full bg-slate-700 text-white"
                          >
                            <X className="h-3 w-3" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    ))}
                    {row.colors.length < MAX_SWATCH_STOPS && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        title="Add a shade to make a gradient"
                        onClick={() => {
                          update(index, {
                            colors: [...row.colors, row.colors.at(-1) ?? '#ffffff'],
                          })
                        }}
                      >
                        <Plus className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                        Shade
                      </Button>
                    )}
                  </div>

                  <label className="flex items-center gap-2 text-sm text-slate-700">
                    <Switch
                      checked={row.inStock}
                      onCheckedChange={(checked) => {
                        update(index, { inStock: checked })
                      }}
                    />
                    In stock
                  </label>

                  <div className="ml-auto flex items-center">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label="Move up"
                      disabled={index === 0}
                      onClick={() => {
                        move(index, -1)
                      }}
                    >
                      <ArrowUp className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label="Move down"
                      disabled={index === value.length - 1}
                      onClick={() => {
                        move(index, 1)
                      }}
                    >
                      <ArrowDown className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label="Remove colour"
                      onClick={() => {
                        onChange(value.filter((_, i) => i !== index))
                      }}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )
            })}
            <p className="text-xs text-slate-500">
              The first in-stock colour is picked by default. Rows without a
              name are not saved.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
