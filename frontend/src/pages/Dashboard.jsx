import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Boxes, ClipboardList, PiggyBank, Receipt, Search, TrendingUp, Wallet } from 'lucide-react'
import { getDashboard } from '../api/dashboard'
import { money } from '../lib/format'
import { Button, Card, EmptyState, ErrorNotice, PageHeader, Skeleton, StatTile } from '../components/ui'

const tone = (value) => (Number(value) > 0 ? 'profit' : Number(value) < 0 ? 'loss' : 'neutral')

export default function Dashboard() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    getDashboard().then(setData).catch(() => setError('Could not load your dashboard. Try again.'))
  }, [])

  const isEmpty = data && data.items_sold === 0 && data.items_in_stock === 0 && data.research_count === 0

  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle="How your resale business is doing."
        actions={
          <Link to="/market">
            <Button>
              <Search className="size-4" aria-hidden="true" />
              Search a product
            </Button>
          </Link>
        }
      />
      {error && <ErrorNotice>{error}</ErrorNotice>}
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
        </>
      )}
    </>
  )
}
