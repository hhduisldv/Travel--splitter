/**
 * 债务最少化算法 (支持多币种强隔离)
 * @param {Object} balanceConfig - 包含按币种分类的余额数据，例如: { 'CNY': [{userId, balance}], 'USD': [{userId, balance}] }
 * @returns {Array} - 返回拉平后的转账数组，携带 currency 字段
 */
export const simplifyDebts = (balanceConfig) => {
  const transactions = []

  // 针对每一种独立的货币，单独运行由于算法
  for (const [currency, balances] of Object.entries(balanceConfig)) {
    const debtors = balances.filter(b => b.balance < -0.01).map(b => ({ ...b }))
    const creditors = balances.filter(b => b.balance > 0.01).map(b => ({ ...b }))

    debtors.sort((a, b) => Math.abs(b.balance) - Math.abs(a.balance))
    creditors.sort((a, b) => b.balance - a.balance)

    let i = 0 // debtors index
    let j = 0 // creditors index

    while (i < debtors.length && j < creditors.length) {
      const debtor = debtors[i]
      const creditor = creditors[j]

      const debtAmount = Math.abs(debtor.balance)
      const creditAmount = creditor.balance

      const amount = Math.min(debtAmount, creditAmount)

      if (amount > 0.01) {
        transactions.push({
          from: debtor.userId,
          fromName: debtor.name || debtor.userId,
          to: creditor.userId,
          toName: creditor.name || creditor.userId,
          amount: parseFloat(amount.toFixed(2)),
          currency
        })
      }

      debtor.balance += amount
      creditor.balance -= amount

      if (Math.abs(debtor.balance) < 0.01) i++
      if (Math.abs(creditor.balance) < 0.01) j++
    }
  }

  return transactions
}

/**
 * 辅助函数：将基础流水计算为 balance（按币种分类）
 * @param {Array} expenses - 单笔开支数组，包含 currency 字段
 */
export const calculateBalances = (expenses) => {
  // balanceMap 结构: { 'CNY': { 'usr_1': 100, 'usr_2': -100 } }
  const balanceMap = {}
  const nameMap = {}

  expenses.forEach(exp => {
    const curr = exp.currency || 'CNY'
    if (!balanceMap[curr]) balanceMap[curr] = {}

    nameMap[exp.paidBy] = exp.paidByName || exp.paidBy
    exp.splits.forEach(s => {
      nameMap[s.userId] = s.userName || s.userId
    })

    if (!balanceMap[curr][exp.paidBy]) balanceMap[curr][exp.paidBy] = 0
    balanceMap[curr][exp.paidBy] += parseFloat(exp.amount)

    exp.splits.forEach(split => {
      if (!balanceMap[curr][split.userId]) balanceMap[curr][split.userId] = 0
      balanceMap[curr][split.userId] -= parseFloat(split.amount)
    })
  })

  // 整理数据结构供给 simplifyDebts: { 'CNY': [{userId, name, balance}, ...] }
  const result = {}
  for (const [currency, usersHash] of Object.entries(balanceMap)) {
    result[currency] = Object.keys(usersHash).map(userId => ({
      userId,
      name: nameMap[userId],
      balance: usersHash[userId]
    })).filter(b => Math.abs(b.balance) > 0.01)
  }

  return result
}
