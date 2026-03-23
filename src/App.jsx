import { useEffect, useMemo, useState } from 'react'
import './App.css'

const MOCK_TRANSACTIONS = [
  { id: 1, customerId: 'c-100', customerName: 'Alice Johnson', amount: 120, date: '2026-01-05' },
  { id: 2, customerId: 'c-100', customerName: 'Alice Johnson', amount: 89.5, date: '2026-01-19' },
  { id: 3, customerId: 'c-100', customerName: 'Alice Johnson', amount: 140, date: '2026-02-10' },
  { id: 4, customerId: 'c-100', customerName: 'Alice Johnson', amount: 45, date: '2026-03-02' },
  { id: 5, customerId: 'c-200', customerName: 'Brian Smith', amount: 75, date: '2026-01-08' },
  { id: 6, customerId: 'c-200', customerName: 'Brian Smith', amount: 110, date: '2026-02-03' },
  { id: 7, customerId: 'c-200', customerName: 'Brian Smith', amount: 180, date: '2026-03-18' },
  { id: 8, customerId: 'c-300', customerName: 'Carla Rivera', amount: 49.99, date: '2026-01-03' },
  { id: 9, customerId: 'c-300', customerName: 'Carla Rivera', amount: 102, date: '2026-02-14' },
  { id: 10, customerId: 'c-300', customerName: 'Carla Rivera', amount: 200, date: '2026-03-20' },
]

function fetchTransactions() {
  return new Promise((resolve) => {
    setTimeout(() => resolve(MOCK_TRANSACTIONS), 800)
  })
}

function calculatePoints(amount) {
  const wholeDollars = Math.floor(amount)

  if (wholeDollars <= 50) return 0
  if (wholeDollars <= 100) return wholeDollars - 50

  return (wholeDollars - 100) * 2 + 50
}

function monthLabel(monthKey) {
  const date = new Date(`${monthKey}-01T00:00:00`)
  return new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric' }).format(date)
}

function buildRewardsSummary(transactions) {
  const months = [...new Set(transactions.map((tx) => tx.date.slice(0, 7)))].sort()
  const customerMap = new Map()

  for (const tx of transactions) {
    const month = tx.date.slice(0, 7)
    const points = calculatePoints(tx.amount)

    if (!customerMap.has(tx.customerId)) {
      const monthly = {}
      for (const monthKey of months) {
        monthly[monthKey] = 0
      }

      customerMap.set(tx.customerId, {
        customerId: tx.customerId,
        customerName: tx.customerName,
        monthlyPoints: monthly,
        totalPoints: 0,
      })
    }

    const customer = customerMap.get(tx.customerId)
    customer.monthlyPoints[month] += points
    customer.totalPoints += points
  }

  const customers = [...customerMap.values()].sort((a, b) =>
    a.customerName.localeCompare(b.customerName),
  )

  const enrichedTransactions = [...transactions]
    .map((tx) => ({
      ...tx,
      month: tx.date.slice(0, 7),
      points: calculatePoints(tx.amount),
    }))
    .sort((a, b) => new Date(a.date) - new Date(b.date))

  return { customers, months, transactions: enrichedTransactions }
}

function App() {
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let isMounted = true

    async function loadTransactions() {
      try {
        const data = await fetchTransactions()
        if (isMounted) {
          setTransactions(data)
        }
      } catch {
        if (isMounted) {
          setError('Failed to load transactions.')
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    loadTransactions()

    return () => {
      isMounted = false
    }
  }, [])

  const summary = useMemo(
    () => buildRewardsSummary(transactions),
    [transactions],
  )

  return (
    <main className="rewards-page">
      <header className="page-header">
        <h1>Customer Rewards Dashboard</h1>
        <p>
          Rule: 2 points per dollar over $100 and 1 point per dollar between $50 and $100
          per transaction.
        </p>
        <p className="example">Example: $120 purchase = 90 points.</p>
      </header>

      {loading && <p className="status">Loading transactions...</p>}
      {error && <p className="status error">{error}</p>}

      {!loading && !error && (
        <>
          <section className="card">
            <h2>Rewards by Customer (Per Month + Total)</h2>
            <table>
              <thead>
                <tr>
                  <th>Customer</th>
                  {summary.months.map((month) => (
                    <th key={month}>{monthLabel(month)}</th>
                  ))}
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {summary.customers.map((customer) => (
                  <tr key={customer.customerId}>
                    <td>{customer.customerName}</td>
                    {summary.months.map((month) => (
                      <td key={`${customer.customerId}-${month}`}>
                        {customer.monthlyPoints[month]}
                      </td>
                    ))}
                    <td className="total-cell">{customer.totalPoints}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="card">
            <h2>Mock Transactions (Async API Data)</h2>
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Customer</th>
                  <th>Amount</th>
                  <th>Points</th>
                </tr>
              </thead>
              <tbody>
                {summary.transactions.map((tx) => (
                  <tr key={tx.id}>
                    <td>{tx.date}</td>
                    <td>{tx.customerName}</td>
                    <td>${tx.amount.toFixed(2)}</td>
                    <td>{tx.points}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </>
      )}
    </main>
  )
}

export default App
