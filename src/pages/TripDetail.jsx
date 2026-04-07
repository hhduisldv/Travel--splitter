import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { getCurrentUser, fetchTripDetail, addExpenseWithSplits } from '../services/supabase'

const CURRENCY_MAP = {
  'CNY': { symbol: '¥', name: '人民币' },
  'USD': { symbol: '$', name: '美元' },
  'JPY': { symbol: '円', name: '日元' },
  'KRW': { symbol: '₩', name: '韩元' }
}

export default function TripDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [currentUser, setCurrentUser] = useState(null)
  
  const [members, setMembers] = useState([])
  const [expenses, setExpenses] = useState([])
  const [isLoading, setIsLoading] = useState(true)

  // 表单状态
  const [amount, setAmount] = useState('')
  const [title, setTitle] = useState('')
  const [currency, setCurrency] = useState('CNY')
  const [payerId, setPayerId] = useState('')
  const [selectedUserIds, setSelectedUserIds] = useState([])
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    const user = getCurrentUser()
    if (!user) {
      navigate('/')
      return
    }
    setCurrentUser(user)
    loadDetail(user.id)
  }, [id, navigate])

  const loadDetail = async (fallbackUserId) => {
    setIsLoading(true)
    try {
      const data = await fetchTripDetail(id)
      setMembers(data.members)
      setExpenses(data.expenses)
      // 初始化表单默认值
      setSelectedUserIds(data.members.map(m => m.id))
      setPayerId(fallbackUserId || currentUser?.id)
    } catch (error) {
      console.error('获取流水失败', error)
      alert('获取失败，请确保数据库运行正常')
    } finally {
      setIsLoading(false)
    }
  }

  const toggleMember = (memberId) => {
    setSelectedUserIds(prev => 
      prev.includes(memberId) 
        ? prev.filter(id => id !== memberId) 
        : [...prev, memberId]
    )
  }

  const handleSelectAll = (isAll) => {
    if (isAll) setSelectedUserIds(members.map(m => m.id))
    else setSelectedUserIds([])
  }

  const handleAddExpense = async () => {
    if (!amount || !title) return alert('请填写金额和事由！')
    if (isNaN(amount) || Number(amount) <= 0) return alert('金额必须是正数')
    if (selectedUserIds.length === 0) return alert('请至少选择一位参与平摊的成员')
    if (!payerId) return alert('请选择付款人')

    setIsSubmitting(true)
    try {
      await addExpenseWithSplits(id, title, Number(amount), currency, payerId, selectedUserIds)
      
      // 清空表单
      setAmount('')
      setTitle('')
      setCurrency('CNY')
      loadDetail(payerId) // 重新拉取
    } catch (e) {
      alert('记账失败: ' + e.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  const estimatedSplit = (Number(amount) || 0) / (selectedUserIds.length || 1)

  if (!currentUser) return null

  return (
    <div className="min-h-screen bg-theme-navy flex flex-col md:flex-row pb-24 md:pb-0 font-sans selection:bg-theme-light-blue selection:text-theme-navy">
      
      {/* 左侧：账单流水轴 */}
      <div className="w-full md:w-1/2 lg:w-3/5 p-6 md:p-12 md:overflow-y-auto max-h-[100vh] relative">
        <div className="flex items-center gap-4 mb-10">
          <button 
            onClick={() => navigate('/dashboard')}
            className="w-10 h-10 rounded-full bg-theme-surface flex items-center justify-center text-theme-light-blue hover:bg-theme-surface/80 transition-colors"
          >
            ←
          </button>
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-white mb-1">旅行流水中心</h1>
            <p className="text-theme-text-muted text-sm">{members.length} 人参与核算</p>
          </div>
        </div>

        {isLoading ? (
          <p className="text-theme-text-muted text-center py-10 animate-pulse">正在拉取云端数据...</p>
        ) : (
          <div className="space-y-6">
            {expenses.length === 0 ? (
              <p className="text-theme-text-muted text-center py-10">还没有产生任何消费账单</p>
            ) : (
              expenses.map(exp => (
                <div key={exp.id} className="bg-theme-surface rounded-2xl p-5 shadow-sm border border-transparent hover:border-theme-light-blue/30 transition-colors">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="text-lg font-bold text-theme-text-main">{exp.title}</h3>
                    <div className="flex items-center gap-1">
                      <span className="text-xs bg-theme-navy px-1.5 py-0.5 rounded text-theme-text-muted border border-theme-text-muted/30">{exp.currency}</span>
                      <span className="text-xl font-bold text-theme-light-blue">{CURRENCY_MAP[exp.currency]?.symbol || exp.currency}{exp.amount}</span>
                    </div>
                  </div>
                  
                  {/* 分摊人员小标 */}
                  <div className="mb-4 flex flex-wrap gap-1">
                    {exp.splits.map(s => (
                      <span key={s.userId} className="text-[10px] px-1.5 py-0.5 rounded border border-theme-light-blue/20 text-theme-light-blue/70">
                        {s.userName}
                      </span>
                    ))}
                    <span className="text-[10px] px-1.5 py-0.5 text-theme-text-muted">均摊</span>
                  </div>

                  <div className="flex justify-between items-center text-sm text-theme-text-muted pt-3 border-t border-theme-navy">
                    <span className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-theme-navy flex flex-col items-center justify-center text-[10px] text-white uppercase border border-theme-surface">
                        {exp.paidByName.charAt(0)}
                      </div>
                      <span className="text-white font-bold">{exp.paidByName}</span> <span className="opacity-50 text-xs">垫出</span>
                    </span>
                    <span className="text-xs opacity-50">{exp.date}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* 右侧：操作区 & 新建账单 */}
      <div className="w-full md:w-1/2 lg:w-2/5 md:border-l md:border-theme-surface/50 p-6 md:p-12 md:overflow-y-auto bg-theme-navy/50 md:bg-transparent">
        
        {/* 顶部结算操作 */}
        <div className="mb-10 p-6 bg-gradient-to-br from-theme-surface to-theme-navy rounded-3xl border border-theme-light-blue/20 shadow-lg relative overflow-hidden group">
          <div className="absolute -right-10 -top-10 w-32 h-32 bg-theme-light-blue/10 rounded-full blur-2xl group-hover:bg-theme-light-blue/20 transition-all"></div>
          <h2 className="text-xl font-bold text-white mb-2 relative z-10">准备算账？</h2>
          <p className="text-sm text-theme-text-muted mb-6 relative z-10">一键计算多币种最少转账次数并生成账单海报！</p>
          <button 
            onClick={() => navigate(`/settlement/${id}`)}
            className="w-full h-12 rounded-xl bg-theme-light-blue text-theme-navy font-bold shadow-lg shadow-theme-light-blue/20 hover:bg-[#52e8c6] transition-all active:scale-95 relative z-10"
          >
            去生成结算单
          </button>
        </div>

        {/* 记账表单 */}
        <div className="bg-theme-surface rounded-3xl p-6 shadow-md border border-theme-surface relative">
          <h2 className="text-lg font-bold text-white mb-6">📝 高级记账</h2>
          
          <div className="space-y-4">
            <div>
              <label className="block text-xs text-theme-text-muted mb-2">1. 谁付的钱 (垫资人)</label>
              <select 
                value={payerId}
                onChange={(e) => setPayerId(e.target.value)}
                className="w-full bg-theme-navy rounded-xl px-4 py-3 border border-theme-text-muted/20 text-white focus:outline-none focus:border-theme-light-blue/50 transition-colors cursor-pointer"
              >
                {members.map(m => (
                  <option key={m.id} value={m.id}>{m.name} {m.id === currentUser?.id && '(自己)'}</option>
                ))}
              </select>
            </div>

            <div className="flex gap-3">
              <div className="w-1/3">
                <label className="block text-xs text-theme-text-muted mb-2">2. 币种</label>
                <select 
                  value={currency} 
                  onChange={(e) => setCurrency(e.target.value)}
                  className="w-full bg-theme-navy rounded-xl px-2 py-3 border border-theme-text-muted/20 text-white focus:outline-none appearance-none text-center cursor-pointer font-bold tracking-widest"
                >
                  <option value="CNY">CNY ¥</option>
                  <option value="USD">USD $</option>
                  <option value="JPY">JPY ¥</option>
                  <option value="KRW">KRW ₩</option>
                </select>
              </div>
              <div className="w-2/3">
                <label className="block text-xs text-theme-text-muted mb-2">3. 消费金额</label>
                <div className="flex items-center bg-theme-navy rounded-xl px-4 py-3 border border-theme-text-muted/20 focus-within:border-theme-light-blue/50 transition-colors">
                  <span className="text-theme-light-blue mr-2 font-bold">{CURRENCY_MAP[currency]?.symbol || currency}</span>
                  <input 
                    type="number" 
                    placeholder="0.00" 
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="bg-transparent w-full text-white focus:outline-none" 
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs text-theme-text-muted mb-2">4. 消费事由</label>
              <input 
                type="text" 
                placeholder="比如：租车费、晚餐" 
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full bg-theme-navy rounded-xl px-4 py-3 border border-theme-text-muted/20 text-white focus:outline-none focus:border-theme-light-blue/50 transition-colors" 
              />
            </div>

            <div>
              <div className="flex justify-between items-end mb-2">
                <label className="block text-xs text-theme-text-muted">5. 谁参与平摊这笔钱？(可随时调整记录)</label>
                <div className="space-x-2 text-[10px]">
                  <button onClick={() => handleSelectAll(true)} className="text-theme-light-blue hover:underline">全选</button>
                  <span className="text-theme-text-muted/30">|</span>
                  <button onClick={() => handleSelectAll(false)} className="text-theme-text-muted hover:text-white">清空</button>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {members.map(m => {
                  const isSelected = selectedUserIds.includes(m.id)
                  return (
                    <button
                      key={m.id}
                      onClick={() => toggleMember(m.id)}
                      className={`py-2 px-1 rounded-lg text-xs font-bold transition-all ${
                        isSelected 
                          ? 'bg-theme-light-blue/20 text-theme-light-blue border border-theme-light-blue/50' 
                          : 'bg-theme-navy text-theme-text-muted border border-transparent hover:border-theme-text-muted/20'
                      }`}
                    >
                      {m.name}
                    </button>
                  )
                })}
              </div>
              {amount > 0 && selectedUserIds.length > 0 && (
                <div className="mt-3 text-right text-xs text-theme-text-muted">
                  预计选中者每人将分担 <span className="font-bold text-theme-light-blue">{CURRENCY_MAP[currency]?.symbol}{estimatedSplit.toFixed(2)}</span>
                </div>
              )}
            </div>
            
            <div className="pt-4 border-t border-theme-navy mt-6">
              <button 
                onClick={handleAddExpense}
                disabled={isSubmitting}
                className="w-full h-12 rounded-xl border-2 border-theme-light-blue text-theme-light-blue font-bold hover:bg-theme-light-blue hover:text-theme-navy transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? '入库中...' : '确认发布账单'}
              </button>
            </div>
          </div>

        </div>

      </div>
    </div>
  )
}
