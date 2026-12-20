'use client'

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { FileDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ProductReviewsTab } from '@/features/reviews/components/ProductReviewsTab'
import type { ReviewListItem, UserReview } from '@/features/reviews/types'
import { useEffect, useState } from 'react'

const tabTriggerClassName =
  'cursor-pointer font-mono text-sm data-[state=active]:text-cyan-700 data-[state=active]:border-b-2 data-[state=active]:border-cyan-700 rounded-none px-6 py-3 data-[state=active]:shadow-none flex-none sm:flex-1 whitespace-normal sm:whitespace-nowrap text-center'

interface ProductTabsProps {
  description: string
  learningOutcomes: string[]
  includedItems: {
    quantity: number
    name: string
    description: string
  }[]
  specs: {
    label: string
    value: string
  }[]
  datasheetUrl?: string
  reviews?: {
    productId: string
    productSlug: string
    items: ReviewListItem[]
    isAuthenticated: boolean
    viewerUserId: string | null
    canReview: boolean
    userReview: UserReview | null
  }
}

export function ProductTabs({
  description,
  learningOutcomes,
  includedItems,
  specs,
  datasheetUrl,
  reviews,
}: ProductTabsProps) {
  // Quick stats come from the product's specs when set, else these defaults
  const specValue = (...labels: string[]) =>
    specs.find((row) =>
      labels.some((l) => row.label.toLowerCase() === l.toLowerCase()),
    )?.value
  const quickStats = [
    { label: 'Build Time', value: specValue('Build Time') ?? '~3 hours' },
    { label: 'Skill Level', value: specValue('Skill Level') ?? 'Beginner' },
    { label: 'Age Range', value: specValue('Age Range', 'Ages') ?? '10+' },
  ]

  const hasReviewsTab = Boolean(reviews)
  const [tab, setTab] = useState('overview')
  const reviewsCount = reviews?.items.length ?? 0

  useEffect(() => {
    if (!hasReviewsTab) return

    const syncFromHash = () => {
      if (globalThis.location.hash === '#reviews') {
        setTab('reviews')
      }
    }

    syncFromHash()
    globalThis.addEventListener('hashchange', syncFromHash)
    return () => {
      globalThis.removeEventListener('hashchange', syncFromHash)
    }
  }, [hasReviewsTab])

  const tabItems = [
    { value: 'overview', label: 'Overview' },
    ...(includedItems.length > 0
      ? [{ value: 'included', label: "What's Included" }]
      : []),
    { value: 'specs', label: 'Technical Specs' },
    ...(hasReviewsTab
      ? [
          {
            value: 'reviews',
            label: reviewsCount > 0 ? `Reviews (${reviewsCount})` : 'Reviews',
          },
        ]
      : []),
  ]

  return (
    <Tabs
      value={tab}
      onValueChange={(next) => {
        setTab(next)
        if (next === 'reviews') {
          globalThis.history.replaceState(null, '', '#reviews')
        }
      }}
      className="w-full"
    >
      <TabsList
        aria-label="Product details"
        className="w-full justify-start border-b border-slate-200 bg-transparent h-auto p-0 rounded-none flex-wrap gap-2"
      >
        {tabItems.map((tab) => (
          <TabsTrigger
            key={tab.value}
            value={tab.value}
            className={tabTriggerClassName}
          >
            {tab.label}
          </TabsTrigger>
        ))}
      </TabsList>

      {/* Overview Tab */}
      <TabsContent value="overview" className="pt-8">
        <div className="max-w-3xl">
          <div className="prose prose-slate max-w-none">
            <p className="text-lg text-slate-600 leading-relaxed">
              {description}
            </p>
          </div>

          {/* Learning Outcomes */}
          {learningOutcomes.length > 0 && (
            <div className="mt-8">
              <p className="font-mono text-lg font-semibold text-slate-900 mb-4">
                What You&apos;ll Learn
              </p>
              <ul className="space-y-3">
                {learningOutcomes.map((outcome, idx) => (
                  <li key={idx} className="flex items-start gap-3">
                    <div className="w-6 h-6 rounded bg-cyan-50 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <span className="text-cyan-700 font-mono text-xs">
                        {idx + 1}
                      </span>
                    </div>
                    <span className="text-slate-700">{outcome}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Quick Stats */}
          <div className="mt-8 grid grid-cols-3 gap-4">
            {quickStats.map((stat) => (
              <div
                key={stat.label}
                className="p-4 bg-slate-50 rounded border border-slate-200 text-center"
              >
                <p className="text-sm text-slate-700 mb-1">{stat.label}</p>
                <p className="font-mono text-slate-900">{stat.value}</p>
              </div>
            ))}
          </div>
        </div>
      </TabsContent>

      {/* What's Included Tab */}
      {includedItems.length > 0 && (
        <TabsContent value="included" className="pt-8">
          <div className="max-w-4xl">
            {/* Inventory Table */}
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="font-mono text-slate-700 w-20">
                    Qty
                  </TableHead>
                  <TableHead className="font-mono text-slate-700">
                    Component
                  </TableHead>
                  <TableHead className="font-mono text-slate-700">
                    Description
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {includedItems.map((item, idx) => (
                  <TableRow key={idx}>
                    <TableCell className="font-mono text-slate-900">
                      {item.quantity}×
                    </TableCell>
                    <TableCell className="font-medium text-slate-900">
                      {item.name}
                    </TableCell>
                    <TableCell className="text-slate-700">
                      {item.description}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </TabsContent>
      )}

      {/* Reviews Tab */}
      {reviews && (
        <TabsContent value="reviews" className="pt-8">
          <div className="max-w-4xl">
            <ProductReviewsTab
              productId={reviews.productId}
              productSlug={reviews.productSlug}
              reviews={reviews.items}
              isAuthenticated={reviews.isAuthenticated}
              viewerUserId={reviews.viewerUserId}
              canReview={reviews.canReview}
              userReview={reviews.userReview}
            />
          </div>
        </TabsContent>
      )}

      {/* Technical Specs Tab */}
      <TabsContent value="specs" className="pt-8">
        <div className="max-w-3xl">
          <dl className="divide-y divide-slate-100 rounded border border-slate-200 bg-white">
            {specs.map((spec) => (
              <div
                key={spec.label}
                className="grid gap-1 px-5 py-4 sm:grid-cols-[11rem_1fr] sm:gap-6"
              >
                <dt className="font-mono text-xs uppercase tracking-wide text-slate-500 sm:pt-0.5">
                  {spec.label}
                </dt>
                <dd className="text-slate-900 leading-relaxed">{spec.value}</dd>
              </div>
            ))}
          </dl>

          {/* Download Datasheet */}
          {datasheetUrl && (
            <Button
              variant="outline"
              className="mt-6 border-slate-200 text-slate-700 hover:text-cyan-700 hover:border-cyan-700 font-mono w-full sm:w-auto whitespace-normal break-words text-center leading-snug h-auto py-3 flex-wrap"
              asChild
            >
              <a
                href={datasheetUrl}
                target="_blank"
                rel="noopener noreferrer"
                download
              >
                <FileDown className="w-4 h-4 mr-2" aria-hidden="true" />
                Download Datasheet (PDF)
              </a>
            </Button>
          )}
        </div>
      </TabsContent>
    </Tabs>
  )
}
