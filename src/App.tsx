import { useState } from 'react'
import './App.css'
import { fiber } from './fiber'

type Member = {
  id: string
  name: string
  hasPaid: boolean
  isYou?: boolean
}

type Tx = {
  id: string
  type: 'contribute' | 'payout'
  amount: number
  member: string
  round: number
  time: string
  fiberRef?: string
}

type Circle = {
  id: string
  name: string
  contribution: number
  members: Member[]
  currentRound: number
  payoutOrder: string[]
  status: 'open' | 'active' | 'completed'
  pot: number
  txs: Tx[]
}

const initialCircles: Circle[] = [
  {
    id: '1',
    name: 'Oja Market Traders',
    contribution: 5000,
    members: [
      { id: 'm1', name: 'Chinedu', hasPaid: true, isYou: true },
      { id: 'm2', name: 'Amina', hasPaid: true },
      { id: 'm3', name: 'Bola', hasPaid: false },
      { id: 'm4', name: 'Emeka', hasPaid: false },
    ],
    currentRound: 2,
    payoutOrder: ['m1', 'm2', 'm3', 'm4'],
    status: 'active',
    pot: 10000,
    txs: [
      { id: 't1', type: 'contribute', amount: 5000, member: 'Chinedu', round: 2, time: 'Today 09:12' },
      { id: 't2', type: 'contribute', amount: 5000, member: 'Amina', round: 2, time: 'Today 09:45' },
    ],
  },
]

export default function App() {
  const [circles, setCircles] = useState<Circle[]>(initialCircles)
  const [view, setView] = useState<'home' | 'create' | 'circle'>('home')
  const [selected, setSelected] = useState<Circle | null>(null)
  const [newName, setNewName] = useState('')
  const [newAmount, setNewAmount] = useState(5000)
  const [fiberConnected, setFiberConnected] = useState(false)
  const [paying, setPaying] = useState(false)

  const formatNaira = (n: number) => `₦${n.toLocaleString()}`

  const connectFiber = async () => {
    const ok = await fiber.connect()
    setFiberConnected(ok)
    if (ok) alert('Fiber connected (RUSD mode)')
  }

  const createCircle = () => {
    if (!newName.trim()) return
    const youId = 'you-' + Date.now()
    const circle: Circle = {
      id: Date.now().toString(),
      name: newName.trim(),
      contribution: newAmount,
      members: [{ id: youId, name: 'You', hasPaid: false, isYou: true }],
      currentRound: 1,
      payoutOrder: [youId],
      status: 'open',
      pot: 0,
      txs: [],
    }
    setCircles([circle, ...circles])
    setSelected(circle)
    setView('circle')
    setNewName('')
  }

  const contribute = async (circle: Circle) => {
    if (!fiberConnected) {
      alert('Please connect Fiber first')
      return
    }
    setPaying(true)
    const invoice = await fiber.createRusdInvoice(circle.contribution, `Ajo contribution - ${circle.name}`)
    const result = await fiber.payInvoice(invoice)
    setPaying(false)

    if (!result.success) {
      alert(result.error || 'Payment failed')
      return
    }

    const updatedMembers = circle.members.map(m =>
      m.isYou ? { ...m, hasPaid: true } : m
    )
    const newTx: Tx = {
      id: 'tx-' + Date.now(),
      type: 'contribute',
      amount: circle.contribution,
      member: 'You',
      round: circle.currentRound,
      time: 'Just now',
      fiberRef: result.paymentHash,
    }
    const updated: Circle = {
      ...circle,
      members: updatedMembers,
      pot: circle.pot + circle.contribution,
      txs: [newTx, ...circle.txs],
    }
    setCircles(circles.map(c => c.id === circle.id ? updated : c))
    setSelected(updated)
    alert(`Contribution successful!\nFiber ref: ${result.paymentHash}`)
  }

  if (view === 'create') {
    return (
      <div className="app">
        <header>
          <button className="back" onClick={() => setView('home')}>← Back</button>
          <h1>Create Circle</h1>
        </header>
        <div className="form">
          <label>Circle name</label>
          <input value={newName} onChange={e => setNewName(e.target.value)} placeholder="e.g. Oja Market Traders" />
          <label>Contribution per round (₦)</label>
          <input type="number" value={newAmount} onChange={e => setNewAmount(Number(e.target.value))} />
          <button className="primary" onClick={createCircle} disabled={!newName.trim()}>Create Circle</button>
        </div>
      </div>
    )
  }

  if (view === 'circle' && selected) {
    const me = selected.members.find(m => m.isYou)
    const paidCount = selected.members.filter(m => m.hasPaid).length

    return (
      <div className="app">
        <header>
          <button className="back" onClick={() => setView('home')}>← Circles</button>
          <div>
            <h1>{selected.name}</h1>
            <span className={`badge ${selected.status}`}>{selected.status}</span>
          </div>
        </header>

        <div className="hero">
          <div className="pot">
            <span>Current pot</span>
            <strong>{formatNaira(selected.pot)}</strong>
          </div>
          <div className="round-info">
            <div>Round {selected.currentRound}</div>
            <div>{formatNaira(selected.contribution)} each</div>
          </div>
        </div>

        <div className="progress">
          <div className="progress-bar" style={{ width: `${(paidCount / selected.members.length) * 100}%` }} />
          <span>{paidCount} of {selected.members.length} paid this round</span>
        </div>

        <div className="actions">
          {!fiberConnected && (
            <button className="primary" onClick={connectFiber}>Connect Fiber (RUSD)</button>
          )}
          {fiberConnected && <p style={{ color: '#16a34a', textAlign: 'center' }}>Fiber connected</p>}

          {me && !me.hasPaid && selected.status !== 'completed' && (
            <button className="primary" onClick={() => contribute(selected)} disabled={paying || !fiberConnected}>
              {paying ? 'Paying via Fiber…' : `Contribute ${formatNaira(selected.contribution)} via Fiber`}
            </button>
          )}
        </div>

        <section>
          <h2>History</h2>
          {selected.txs.length === 0 ? (
            <p className="empty">No transactions yet</p>
          ) : (
            <ul className="history">
              {selected.txs.map(tx => (
                <li key={tx.id}>
                  <div>
                    <strong>{tx.type === 'contribute' ? 'Contribution' : 'Payout'}</strong>
                    <span>{tx.member} · Round {tx.round}</span>
                    {tx.fiberRef && <span style={{ fontSize: '0.75rem' }}>Fiber: {tx.fiberRef.slice(0, 10)}…</span>}
                  </div>
                  <div className={tx.type}>
                    {tx.type === 'contribute' ? '+' : '–'}{formatNaira(tx.amount)}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    )
  }

  return (
    <div className="app">
      <header className="home-header">
        <div>
          <h1>Ajo Fiber</h1>
          <p>Rotating savings for market traders</p>
        </div>
      </header>
      <button className="primary" onClick={() => setView('create')}>Create new circle</button>
      <h2>Your circles</h2>
      {circles.map(c => (
        <div key={c.id} className="card" onClick={() => { setSelected(c); setView('circle') }}>
          <div className="card-top">
            <strong>{c.name}</strong>
            <span className={`badge ${c.status}`}>{c.status}</span>
          </div>
          <div className="card-meta">{c.members.length} members · {formatNaira(c.contribution)} · Round {c.currentRound}</div>
        </div>
      ))}
    </div>
  )
}