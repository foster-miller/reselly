import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Boxes, ClipboardList, PiggyBank, Plus, Receipt, Search, TrendingUp, Wallet } from 'lucide-react'
import { getDashboard } from '../api/dashboard'
import { money } from '../lib/format'
import { Badge, Button, Card, EmptyState, ErrorNotice, PageHeader, Skeleton, StatTile } from '../components/ui'

const tone = (value) => (Number(value) > 0 ? 'profit' : Number(value) < 0 ? 'loss' : 'neutral')

function QuickActions() {
  return (
    <nav aria-label="Quick actions" className="mb-6 flex flex-wrap gap-2">
      <Link to="/market">
        <Button>
          <Search className="size-4" aria-hidden="true" />
          Search a product
        </Button>
      </Link>
      <Link to="/research?new=1">
        <Button variant="secondary">
          <Plus className="size-4" aria-hidden="true" />
          Add research
        </Button>
      </Link>
      <Link to="/inventory?new=1">
        <Button variant="secondary">
          <Plus className="size-4" aria-hidden="true" />
          Add inventory item
        </Button>
      </Link>
    </nav>
  )
}

// A short list card with a "View all" link; `rows` are already limited by the API
function RecentList({ id, title, rows, to, empty, render }) {
  return (
    <Card aria-labelledby={id} className="min-w-0">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 id={id} className="text-sm font-medium text-muted">
          {title}
        </h2>
        <Link to={to} className="inline-flex min-h-11 items-center px-1 text-sm font-semibold text-primary hover:underline">
          View all<span className="sr-only"> {title.toLowerCase()}</span>
        </Link>
      </div>
      {rows.length ? (
        <ul className="divide-y divide-line">
          {rows.map((row) => (
            <li key={row.id} className="flex items-center justify-between gap-3 py-2.5">
              <div className="min-w-0">
                <p className="truncate font-semibold">
                  {row.product_name}
                  {row.quantity > 1 && <span className="ml-2 align-middle"><Badge>×{row.quantity}</Badge></span>}
                </p>
                {row.details && <p className="truncate text-sm text-muted">{row.details}</p>}
              </div>
              <div className="shrink-0 text-right text-sm">{render(row)}</div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted">{empty}</p>
      )}
    </Card>
  )
}

export default function Dashboard() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  const load = useCallback(() => {
    getDashboard().then(setData).catch(() => setError('Could not load your dashboard. Try again.'))
  }, [])
  const retry = () => {
    setError('')
    load()
  }

  useEffect(() => {
    load()
  }, [load])

  const isEmpty = data && data.items_sold === 0 && data.items_in_stock === 0 && data.research_count === 0

  return (
    <>
      <PageHeader title="Dashboard" subtitle="How your resale business is doing." />
      <QuickActions />
      {error && (
        <div className="space-y-3">
          <ErrorNotice>{error}</ErrorNotice>
          <Button variant="secondary" onClick={retry}>
            Try again
          </Button>
        </div>
      )}
      {!data && !error && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3" aria-busy="true">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
      )}
      {isEmpty && (
        <EmptyState icon={TrendingUp} title="Nothing here yet" action={<Link to="/market"><Button>Research your first item</Button></Link>}>
          Search a product to compare sold and active prices, then save it or add it to your inventory.
        </EmptyState>
      )}
      {data && !isEmpty && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
            <StatTile label="Realized profit" value={money(data.realized_profit)} tone={tone(data.realized_profit)} icon={TrendingUp} hint={`${data.items_sold} sold`} />
            <StatTile label="Revenue" value={money(data.revenue)} icon={Wallet} />
            <StatTile label="Total spent" value={money(data.total_spent)} icon={Receipt} />
            <StatTile label="In stock" value={data.items_in_stock} icon={Boxes} hint={`${money(data.stock_cost)} invested`} />
            <StatTile label="Avg profit / flip" value={money(data.average_profit)} tone={tone(data.average_profit)} icon={PiggyBank} />
            <StatTile label="Saved research" value={data.research_count} icon={ClipboardList} />
          </div>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <Card aria-labelledby="best-heading">
              <h2 id="best-heading" className="text-sm font-medium text-muted">Best flip</h2>
              {data.best_flip ? (
                <p className="mt-1 text-lg font-bold">
                  {data.best_flip.product_name} <span className="text-profit">{money(data.best_flip.profit)}</span>
                </p>
              ) : (
                <p className="mt-1 text-muted">Sell an item to see this.</p>
              )}
            </Card>
            <Card aria-labelledby="worst-heading">
              <h2 id="worst-heading" className="text-sm font-medium text-muted">Worst flip</h2>
              {data.worst_flip ? (
                <p className="mt-1 text-lg font-bold">
                  {data.worst_flip.product_name} <span className={tone(data.worst_flip.profit) === 'loss' ? 'text-loss' : 'text-profit'}>{money(data.worst_flip.profit)}</span>
                </p>
              ) : (
                <p className="mt-1 text-muted">Sell an item to see this.</p>
              )}
            </Card>
          </div>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <RecentList
              id="recent-research-heading"
              title="Recent research"
              rows={data.recent_research ?? []}
              to="/research"
              empty="Nothing saved yet. Search a product to start."
              render={(row) => (
                <>
                  <p className={`font-bold ${Number(row.estimated_profit) >= 0 ? 'text-profit' : 'text-loss'}`}>{money(row.estimated_profit)}</p>
                  <p className="text-xs text-muted">est. profit</p>
                </>
              )}
            />
            <RecentList
              id="in-stock-heading"
              title="In stock"
              rows={data.in_stock_items ?? []}
              to="/inventory"
              empty="Nothing in stock right now."
              render={(row) => (
                <>
                  <p className="font-bold">{money(row.purchase_price)}</p>
                  <p className="text-xs text-muted">paid each</p>
                </>
              )}
            />
          </div>
        </>
      )}
    </>
  )
}
