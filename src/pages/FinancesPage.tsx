import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Edit3,
  PiggyBank,
  Plus,
  Settings2,
  Target,
  Trash2,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { usePlanner } from '../context/PlannerContext';
import {
  formatINR,
  formatShortDate,
  getMonthKey,
  MONTH_NAMES,
  MONTH_SHORT,
} from '../lib/dates';
import { Transaction, TransactionType } from '../types/planner';
import { GlassCard } from '../components/ui/GlassCard';
import { Modal } from '../components/ui/Modal';

const INCOME_CATS = ['Salary / Role', 'Freelance', 'Internship', 'Allowance', 'Other'];
const EXPENSE_CATS = ['Food', 'Transport', 'Study', 'Personal', 'Health', 'Subscriptions', 'Other'];
const SAVINGS_CATS = ['Emergency Fund', 'MSc PSGR Fund', 'Tech / Laptop', 'Personal Goal', 'Investment'];
const PIE_COLORS = ['#f2a4bc', '#c3adeb', '#9ec5f2', '#8ad8bd', '#f6bf93', '#f7d86c', '#d5c6e0'];

export const FinancesPage: React.FC = () => {
  const { state, addTransaction, updateTransaction, deleteTransaction, updateBudget, pushToast } =
    usePlanner();

  const [selectedMonth, setSelectedMonth] = useState(1); // January 2027
  const monthKey = getMonthKey(2027, selectedMonth);

  // Transaction Modal
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTxId, setEditingTxId] = useState<string | null>(null);
  const [txType, setTxType] = useState<TransactionType>('expense');
  const [txCategory, setTxCategory] = useState(EXPENSE_CATS[0]);
  const [txAmount, setTxAmount] = useState('');
  const [txDate, setTxDate] = useState(`${monthKey}-01`);
  const [txNote, setTxNote] = useState('');
  const [txError, setTxError] = useState('');

  // Budget Modal
  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [budgetVal, setBudgetVal] = useState(String(state.budget.monthlyBudget));
  const [savingsGoalVal, setSavingsGoalVal] = useState(String(state.budget.savingsGoal));
  const [targetMinVal, setTargetMinVal] = useState(String(state.budget.incomeTargetMin));
  const [targetMaxVal, setTargetMaxVal] = useState(String(state.budget.incomeTargetMax));

  const monthTxs = useMemo(
    () =>
      state.transactions
        .filter((t) => t.date.startsWith(monthKey))
        .sort((a, b) => b.date.localeCompare(a.date)),
    [monthKey, state.transactions]
  );

  const monthIncome = useMemo(
    () => monthTxs.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0),
    [monthTxs]
  );
  const monthExpense = useMemo(
    () => monthTxs.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0),
    [monthTxs]
  );
  const monthSavings = useMemo(
    () => monthTxs.filter((t) => t.type === 'savings').reduce((s, t) => s + t.amount, 0),
    [monthTxs]
  );

  const totalSavingsAllTime = useMemo(
    () => state.transactions.filter((t) => t.type === 'savings').reduce((s, t) => s + t.amount, 0),
    [state.transactions]
  );

  const remainingBalance = monthIncome - monthExpense - monthSavings;
  const budgetPct =
    state.budget.monthlyBudget > 0
      ? Math.min(100, Math.round((monthExpense / state.budget.monthlyBudget) * 100))
      : 0;
  const savingsPct =
    state.budget.savingsGoal > 0
      ? Math.min(100, Math.round((totalSavingsAllTime / state.budget.savingsGoal) * 100))
      : 0;

  const targetIncomeProgress =
    state.budget.incomeTargetMin > 0
      ? Math.min(100, Math.round((monthIncome / state.budget.incomeTargetMin) * 100))
      : 0;

  // Yearly Monthly Bar Chart (Real data from user transactions)
  const yearlyChart = useMemo(() => {
    return MONTH_SHORT.map((label, idx) => {
      const mk = getMonthKey(2027, idx + 1);
      const txs = state.transactions.filter((t) => t.date.startsWith(mk));
      return {
        month: label,
        income: txs.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0),
        expense: txs.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0),
        savings: txs.filter((t) => t.type === 'savings').reduce((s, t) => s + t.amount, 0),
      };
    });
  }, [state.transactions]);

  // Expense breakdown for current month
  const expenseByCategory = useMemo(() => {
    const map: Record<string, number> = {};
    monthTxs
      .filter((t) => t.type === 'expense')
      .forEach((t) => {
        map[t.category] = (map[t.category] || 0) + t.amount;
      });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [monthTxs]);

  const openNewTx = (type: TransactionType = 'expense') => {
    setEditingTxId(null);
    setTxType(type);
    setTxCategory(
      type === 'income' ? INCOME_CATS[0] : type === 'savings' ? SAVINGS_CATS[0] : EXPENSE_CATS[0]
    );
    setTxAmount('');
    setTxDate(`${monthKey}-01`);
    setTxNote('');
    setTxError('');
    setTxModalOpen(true);
  };

  const openEditTx = (tx: Transaction) => {
    setEditingTxId(tx.id);
    setTxType(tx.type);
    setTxCategory(tx.category);
    setTxAmount(String(tx.amount));
    setTxDate(tx.date);
    setTxNote(tx.note);
    setTxError('');
    setTxModalOpen(true);
  };

  const handleSaveTx = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(txAmount);
    if (!Number.isFinite(num) || num <= 0) {
      setTxError('Please enter a valid positive INR amount.');
      return;
    }
    if (!txDate) {
      setTxError('Please choose a date.');
      return;
    }
    const payload = {
      type: txType,
      category: txCategory,
      amount: Math.round(num),
      date: txDate,
      note: txNote.trim(),
    };
    if (editingTxId) {
      updateTransaction(editingTxId, payload);
      pushToast('Transaction updated.', 'info');
    } else {
      addTransaction(payload);
      pushToast(`${txType === 'income' ? 'Income' : txType === 'savings' ? 'Savings' : 'Expense'} added.`, 'success');
    }
    setTxModalOpen(false);
  };

  const saveBudgetSettings = (e: React.FormEvent) => {
    e.preventDefault();
    updateBudget({
      monthlyBudget: Math.max(0, Number(budgetVal) || 0),
      savingsGoal: Math.max(1, Number(savingsGoalVal) || 1),
      incomeTargetMin: Math.max(0, Number(targetMinVal) || 0),
      incomeTargetMax: Math.max(0, Number(targetMaxVal) || 0),
    });
    setBudgetModalOpen(false);
    pushToast('Budget & savings goal saved.', 'success');
  };

  const catsForType =
    txType === 'income' ? INCOME_CATS : txType === 'savings' ? SAVINGS_CATS : EXPENSE_CATS;

  return (
    <div className="space-y-5">
      {/* Header */}
      <GlassCard className="p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <h1 className="font-display text-2xl font-semibold text-[var(--ink)] sm:text-3xl">
              Finances &amp; Savings (INR)
            </h1>
            <p className="mt-1 text-xs text-[var(--ink-soft)]">
              Monthly income target:{' '}
              <span className="font-semibold text-[var(--accent-strong)]">
                {formatINR(state.budget.incomeTargetMin)}–{formatINR(state.budget.incomeTargetMax)}
              </span>{' '}
              (target only — actual totals come strictly from your recorded transactions)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(Number(e.target.value))}
              aria-label="Select month"
              className="bloom-input rounded-full px-3.5 py-2 text-xs font-semibold"
            >
              {MONTH_NAMES.map((m, idx) => (
                <option key={m} value={idx + 1}>
                  {m} 2027
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => {
                setBudgetVal(String(state.budget.monthlyBudget));
                setSavingsGoalVal(String(state.budget.savingsGoal));
                setTargetMinVal(String(state.budget.incomeTargetMin));
                setTargetMaxVal(String(state.budget.incomeTargetMax));
                setBudgetModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/85 bg-white/75 px-3.5 py-2 text-xs font-semibold text-[var(--ink)] hover:bg-white"
            >
              <Settings2 className="h-3.5 w-3.5" />
              Targets
            </button>
            <button
              type="button"
              onClick={() => openNewTx('expense')}
              className="bloom-btn-primary inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Entry
            </button>
          </div>
        </div>
      </GlassCard>

      {/* Top Summary Metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <GlassCard className="p-5" hover>
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Actual Income
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#dff6ed] text-[#2c7d63]">
              <ArrowDownLeft className="h-4 w-4" />
            </span>
          </div>
          <p className="font-num mt-3 text-2xl font-bold text-[var(--ink)]">{formatINR(monthIncome)}</p>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/75">
            <motion.div
              className="h-full rounded-full bg-[#77cfa8]"
              animate={{ width: `${targetIncomeProgress}%` }}
            />
          </div>
          <p className="mt-1 text-[10.5px] text-[var(--ink-muted)]">
            {targetIncomeProgress}% of {formatINR(state.budget.incomeTargetMin)} target
          </p>
        </GlassCard>

        <GlassCard className="p-5" hover>
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Expenses
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#fde6ef] text-[#a54162]">
              <ArrowUpRight className="h-4 w-4" />
            </span>
          </div>
          <p className="font-num mt-3 text-2xl font-bold text-[var(--ink)]">{formatINR(monthExpense)}</p>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/75">
            <motion.div
              className="h-full rounded-full"
              style={{ backgroundColor: budgetPct > 90 ? '#e36e8d' : '#f2a4bc' }}
              animate={{ width: `${budgetPct}%` }}
            />
          </div>
          <p className="mt-1 text-[10.5px] text-[var(--ink-muted)]">
            {budgetPct}% of {formatINR(state.budget.monthlyBudget)} budget
          </p>
        </GlassCard>

        <GlassCard className="p-5" hover>
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Monthly Savings
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#ece4fc] text-[#664ca4]">
              <PiggyBank className="h-4 w-4" />
            </span>
          </div>
          <p className="font-num mt-3 text-2xl font-bold text-[var(--ink)]">{formatINR(monthSavings)}</p>
          <p className="mt-2 text-[10.5px] text-[var(--ink-muted)]">
            All-time saved: <strong className="text-[var(--ink)]">{formatINR(totalSavingsAllTime)}</strong>
          </p>
        </GlassCard>

        <GlassCard className="p-5" hover>
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Remaining Balance
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#e3f1fd] text-[#356f9e]">
              <Wallet className="h-4 w-4" />
            </span>
          </div>
          <p
            className={`font-num mt-3 text-2xl font-bold ${
              remainingBalance < 0 ? 'text-[#b54063]' : 'text-[var(--ink)]'
            }`}
          >
            {formatINR(remainingBalance)}
          </p>
          <p className="mt-2 text-[10.5px] text-[var(--ink-muted)]">
            Income − Expenses − Savings
          </p>
        </GlassCard>
      </div>

      {/* Savings Jar + Monthly Charts */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Animated Glass Savings Jar */}
        <GlassCard className="flex flex-col items-center justify-between p-6 text-center lg:col-span-4">
          <div className="w-full">
            <div className="flex items-center justify-center gap-1.5">
              <Target className="h-4 w-4 text-[var(--accent)]" />
              <h2 className="font-display text-xl font-semibold text-[var(--ink)]">
                2027 Savings Jar
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
              Goal: {formatINR(state.budget.savingsGoal)}
            </p>
          </div>

          <div className="relative my-5 flex h-56 w-40 flex-col items-center justify-end">
            {/* Jar Lid */}
            <div className="z-10 h-5 w-24 rounded-t-xl border-2 border-white bg-gradient-to-b from-[#f3e1ec] to-[#e4cde0] shadow-sm" />
            {/* Jar Neck */}
            <div className="z-10 -mt-0.5 h-3 w-20 rounded-sm border-x-2 border-white/80 bg-white/50" />
            {/* Jar Body */}
            <div className="relative -mt-0.5 h-44 w-36 overflow-hidden rounded-[34px] border-2 border-white/95 bg-white/40 shadow-[inset_0_0_24px_rgba(255,255,255,0.85),0_16px_32px_-16px_rgba(116,80,126,0.3)]">
              {/* Animated Liquid Fill */}
              <motion.div
                className="absolute bottom-0 left-0 right-0"
                initial={{ height: 0 }}
                animate={{ height: `${Math.max(0, savingsPct)}%` }}
                transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
                style={{
                  background:
                    'linear-gradient(180deg, rgba(162,226,204,0.92) 0%, rgba(149,198,237,0.92) 55%, rgba(203,174,236,0.95) 100%)',
                }}
              >
                {savingsPct > 0 && (
                  <div className="animate-wave absolute -top-2.5 left-0 flex w-[200%]">
                    <svg viewBox="0 0 200 16" className="h-4 w-1/2" preserveAspectRatio="none">
                      <path
                        d="M0 8 Q25 0 50 8 T100 8 T150 8 T200 8 V16 H0 Z"
                        fill="rgba(162,226,204,0.92)"
                      />
                    </svg>
                    <svg viewBox="0 0 200 16" className="h-4 w-1/2" preserveAspectRatio="none">
                      <path
                        d="M0 8 Q25 0 50 8 T100 8 T150 8 T200 8 V16 H0 Z"
                        fill="rgba(162,226,204,0.92)"
                      />
                    </svg>
                  </div>
                )}
              </motion.div>
              {/* Glass Highlight Reflection */}
              <div className="pointer-events-none absolute left-3 top-4 h-28 w-2.5 rounded-full bg-white/55 blur-[1px]" />
              <div className="relative z-10 flex h-full flex-col items-center justify-center">
                <span className="font-num text-2xl font-bold text-[var(--ink)]">{savingsPct}%</span>
                <span className="text-[11px] font-semibold text-[var(--ink-soft)]">
                  {formatINR(totalSavingsAllTime)}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => openNewTx('savings')}
            className="bloom-btn-primary w-full rounded-2xl py-2.5 text-xs font-semibold"
          >
            + Drop into Savings Jar
          </button>
        </GlassCard>

        {/* Yearly Income vs Expense Chart */}
        <GlassCard className="p-5 sm:p-6 lg:col-span-8">
          <h2 className="font-display text-lg font-semibold text-[var(--ink)]">
            2027 Monthly Cashflow (INR)
          </h2>
          <p className="mb-4 text-xs text-[var(--ink-muted)]">
            Live income, expenses &amp; savings across all twelve months
          </p>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={yearlyChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(160,140,175,0.2)" />
                <XAxis dataKey="month" tick={{ fill: '#6f6178', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#6f6178', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(v: number) => formatINR(v)}
                  contentStyle={{
                    borderRadius: 16,
                    border: '1px solid rgba(255,255,255,0.9)',
                    background: 'rgba(255,255,255,0.92)',
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="income" name="Income" fill="#8ad8bd" radius={[6, 6, 0, 0]} />
                <Bar dataKey="expense" name="Expenses" fill="#f2a4bc" radius={[6, 6, 0, 0]} />
                <Bar dataKey="savings" name="Savings" fill="#c3adeb" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>
      </div>

      {/* Category Breakdown & Transaction History */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <GlassCard className="p-5 sm:p-6 lg:col-span-4">
          <h2 className="font-display text-lg font-semibold text-[var(--ink)]">
            {MONTH_NAMES[selectedMonth - 1]} Spending
          </h2>
          {expenseByCategory.length === 0 ? (
            <div className="mt-5 rounded-2xl border border-dashed border-[var(--glass-border-inner)] bg-white/35 p-8 text-center">
              <p className="text-xs text-[var(--ink-muted)]">
                No expenses recorded for {MONTH_NAMES[selectedMonth - 1]} yet.
              </p>
            </div>
          ) : (
            <div className="mt-2 flex flex-col items-center">
              <div className="h-[190px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={expenseByCategory}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={48}
                      outerRadius={76}
                      paddingAngle={3}
                    >
                      {expenseByCategory.map((_, i) => (
                        <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v: number) => formatINR(v)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 w-full space-y-1.5">
                {expenseByCategory.map((item, i) => (
                  <div key={item.name} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-[var(--ink-soft)]">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }}
                      />
                      {item.name}
                    </span>
                    <span className="font-num font-semibold text-[var(--ink)]">
                      {formatINR(item.value)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </GlassCard>

        <GlassCard className="p-5 sm:p-6 lg:col-span-8">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-[var(--ink)]">
              Transaction History ({MONTH_NAMES[selectedMonth - 1]})
            </h2>
            <span className="text-xs font-medium text-[var(--ink-muted)]">
              {monthTxs.length} entries
            </span>
          </div>

          {monthTxs.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--glass-border-inner)] bg-white/35 p-10 text-center">
              <Wallet className="mx-auto mb-2 h-7 w-7 text-[var(--accent)] opacity-70" />
              <p className="text-sm font-medium text-[var(--ink-soft)]">Clean slate for {MONTH_NAMES[selectedMonth - 1]}</p>
              <p className="mt-1 text-xs text-[var(--ink-muted)]">
                Add your first income, expense, or savings transaction in INR.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--glass-border-inner)] text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
                    <th className="pb-2.5 font-semibold">Date</th>
                    <th className="pb-2.5 font-semibold">Type</th>
                    <th className="pb-2.5 font-semibold">Category</th>
                    <th className="pb-2.5 font-semibold">Note</th>
                    <th className="pb-2.5 text-right font-semibold">Amount</th>
                    <th className="pb-2.5 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--glass-border-inner)]/60">
                  {monthTxs.map((tx) => (
                    <tr key={tx.id} className="transition hover:bg-white/45">
                      <td className="py-3 text-[var(--ink-soft)]">{formatShortDate(tx.date)}</td>
                      <td className="py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold capitalize ${
                            tx.type === 'income'
                              ? 'bg-[#dcf5ea] text-[#266f59]'
                              : tx.type === 'savings'
                              ? 'bg-[#ede5fc] text-[#5e449b]'
                              : 'bg-[#fde4ee] text-[#9b3d5c]'
                          }`}
                        >
                          {tx.type}
                        </span>
                      </td>
                      <td className="py-3 font-medium text-[var(--ink)]">{tx.category}</td>
                      <td className="py-3 text-[var(--ink-muted)]">{tx.note || '—'}</td>
                      <td className="py-3 text-right font-num font-bold text-[var(--ink)]">
                        {tx.type === 'expense' ? '-' : '+'}
                        {formatINR(tx.amount)}
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditTx(tx)}
                            className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-white hover:text-[var(--ink)]"
                            aria-label="Edit transaction"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              deleteTransaction(tx.id);
                              pushToast('Transaction deleted.', 'info');
                            }}
                            className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-[#fde7ef] hover:text-[#b44365]"
                            aria-label="Delete transaction"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </GlassCard>
      </div>

      {/* Add/Edit Transaction Modal */}
      <Modal
        open={txModalOpen}
        onClose={() => setTxModalOpen(false)}
        title={editingTxId ? 'Edit Transaction' : 'Record Transaction (₹)'}
      >
        <form onSubmit={handleSaveTx} className="space-y-4">
          <div className="grid grid-cols-3 gap-2 rounded-2xl bg-white/60 p-1">
            {(['income', 'expense', 'savings'] as TransactionType[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setTxType(t);
                  setTxCategory(
                    t === 'income'
                      ? INCOME_CATS[0]
                      : t === 'savings'
                      ? SAVINGS_CATS[0]
                      : EXPENSE_CATS[0]
                  );
                }}
                className={`rounded-xl py-2 text-xs font-semibold capitalize transition ${
                  txType === t ? 'bg-[var(--accent)] text-white shadow-sm' : 'text-[var(--ink-soft)]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-soft)]">
                Amount (₹)
              </label>
              <input
                type="number"
                min={1}
                value={txAmount}
                onChange={(e) => {
                  setTxAmount(e.target.value);
                  setTxError('');
                }}
                placeholder="e.g., 1500"
                className="bloom-input w-full rounded-2xl px-4 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-soft)]">Date</label>
              <input
                type="date"
                value={txDate}
                onChange={(e) => setTxDate(e.target.value)}
                className="bloom-input w-full rounded-2xl px-3 py-2.5 text-sm"
              />
            </div>
          </div>
          {txError && <p className="text-xs text-[#b94466]">{txError}</p>}

          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--ink-soft)]">Category</label>
            <select
              value={txCategory}
              onChange={(e) => setTxCategory(e.target.value)}
              className="bloom-input w-full rounded-2xl px-3 py-2.5 text-sm"
            >
              {catsForType.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--ink-soft)]">Note</label>
            <input
              type="text"
              value={txNote}
              onChange={(e) => setTxNote(e.target.value)}
              placeholder="Optional description..."
              className="bloom-input w-full rounded-2xl px-4 py-2.5 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setTxModalOpen(false)}
              className="rounded-2xl bg-white/75 px-4 py-2 text-xs font-semibold text-[var(--ink-soft)]"
            >
              Cancel
            </button>
            <button type="submit" className="bloom-btn-primary rounded-2xl px-5 py-2 text-xs font-semibold">
              {editingTxId ? 'Save Changes' : 'Add Transaction'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Budget Targets Modal */}
      <Modal
        open={budgetModalOpen}
        onClose={() => setBudgetModalOpen(false)}
        title="Customize Budgets & Goals"
      >
        <form onSubmit={saveBudgetSettings} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-soft)]">
                Monthly Budget (₹)
              </label>
              <input
                type="number"
                min={0}
                value={budgetVal}
                onChange={(e) => setBudgetVal(e.target.value)}
                className="bloom-input w-full rounded-2xl px-3 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-soft)]">
                Savings Jar Goal (₹)
              </label>
              <input
                type="number"
                min={1}
                value={savingsGoalVal}
                onChange={(e) => setSavingsGoalVal(e.target.value)}
                className="bloom-input w-full rounded-2xl px-3 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-soft)]">
                Income Target Min (₹)
              </label>
              <input
                type="number"
                min={0}
                value={targetMinVal}
                onChange={(e) => setTargetMinVal(e.target.value)}
                className="bloom-input w-full rounded-2xl px-3 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-soft)]">
                Income Target Max (₹)
              </label>
              <input
                type="number"
                min={0}
                value={targetMaxVal}
                onChange={(e) => setTargetMaxVal(e.target.value)}
                className="bloom-input w-full rounded-2xl px-3 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setBudgetModalOpen(false)}
              className="rounded-2xl bg-white/75 px-4 py-2 text-xs font-semibold text-[var(--ink-soft)]"
            >
              Cancel
            </button>
            <button type="submit" className="bloom-btn-primary rounded-2xl px-5 py-2 text-xs font-semibold">
              Save Targets
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
