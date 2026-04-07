import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import html2canvas from 'html2canvas'
import { simplifyDebts, calculateBalances } from '../utils/debtCalculator'
import { fetchTripDetail } from '../services/supabase'

const CURRENCY_MAP = {
  'CNY': { symbol: '¥', name: '人民币' },
  'USD': { symbol: '$', name: '美元' },
  'JPY': { symbol: '円', name: '日元' },
  'KRW': { symbol: '₩', name: '韩元' }
}

export default function Settlement() {
  const { id } = useParams()
  const navigate = useNavigate()
  const posterRef = useRef(null)
  const [isGenerating, setIsGenerating] = useState(false)
  const [downloadUrl, setDownloadUrl] = useState('')

  // 结算数据
  const [settlementData, setSettlementData] = useState({
    title: '加载中...',
    transactions: [] 
  })

  useEffect(() => {
    loadData()
  }, [id])

  const loadData = async () => {
    try {
      // 从 Supabase 拉取真实流水
      const { expenses } = await fetchTripDetail(id)
      
      // 算法计算出分别按币种归类的余额
      const balancesConfig = calculateBalances(expenses)
      // 算出包含 currency 标签的所有跨币种转账指令
      const txs = simplifyDebts(balancesConfig)
      
      setSettlementData({
        title: expenses.length > 0 ? expenses[0].title + ' (多币种结算)' : '当前账单', // 简化处理一个标题，如果需要更精确可使用 Trip title
        transactions: txs
      })
    } catch (e) {
      console.error(e)
    }
  }

  // 归类函数，将平铺出来的 txs 数组按下拉货币类型分别分组以便区块渲染
  const groupedTransactions = settlementData.transactions.reduce((acc, tx) => {
    if (!acc[tx.currency]) acc[tx.currency] = []
    acc[tx.currency].push(tx)
    return acc
  }, {})

  const handleGeneratePoster = async () => {
    if (!posterRef.current) return
    setIsGenerating(true)
    
    try {
      await new Promise(r => setTimeout(r, 100))
      const canvas = await html2canvas(posterRef.current, {
        scale: 2,
        backgroundColor: '#0A192F',
        useCORS: true
      })
      const imageURL = canvas.toDataURL('image/png')
      setDownloadUrl(imageURL)
    } catch (e) {
      console.error('海报生成失败', e)
    } finally {
      setIsGenerating(false)
    }
  }

  const handleDownload = () => {
    if (!downloadUrl) return
    const link = document.createElement('a')
    link.href = downloadUrl
    link.download = `Settlement_${id}.png`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  return (
    <div className="min-h-screen bg-theme-navy flex flex-col items-center justify-start p-6 md:p-12 font-sans selection:bg-theme-light-blue selection:text-theme-navy pb-32">
      
      <div className="w-full max-w-md md:max-w-xl mb-6 flex justify-between items-center">
        <button 
          onClick={() => navigate(`/trip/${id}`)}
          className="w-10 h-10 rounded-full bg-theme-surface flex items-center justify-center text-theme-light-blue hover:bg-theme-surface/80 transition-colors"
        >
          ←
        </button>
        <h1 className="text-xl md:text-2xl font-bold text-white tracking-widest uppercase">SETTLEMENT</h1>
        <div className="w-10 h-10"></div>
      </div>

      <div className="w-full max-w-md md:max-w-xl overflow-hidden rounded-3xl shadow-2xl shadow-black">
        <div 
          ref={posterRef} 
          className="w-full bg-gradient-to-br from-theme-navy via-[#0c1e38] to-theme-dark-green border border-theme-surface flex flex-col p-8 md:p-12 relative"
          style={{ minHeight: '600px' }}
        >
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-theme-light-blue to-theme-dark-green flex items-center justify-center">
              <span className="text-2xl font-bold text-theme-navy">TS</span>
            </div>
          </div>
          
          <h2 className="text-2xl md:text-3xl font-bold text-white text-center mb-2">FINAL SETTLEMENT</h2>
          <p className="text-theme-light-blue text-center text-sm font-bold tracking-widest mb-10">最优多币种结算矩阵 (严格隔离计算)</p>

          <div className="flex-1 space-y-10">
            {Object.keys(groupedTransactions).length === 0 ? (
              <p className="text-theme-text-muted text-center pt-10">系统核算中，或者目前无人亏欠任何账款</p>
            ) : (
              Object.entries(groupedTransactions).map(([currency, txs]) => (
                <div key={currency} className="space-y-4">
                  {/* 每个币种的标题大区 */}
                  <div className="flex items-center gap-4">
                    <div className="h-px bg-theme-light-blue/20 flex-1"></div>
                    <span className="text-xs font-bold tracking-widest uppercase bg-theme-surface px-4 py-1.5 rounded-full border border-theme-light-blue/30 text-theme-light-blue shadow-lg">
                      结算币组：{CURRENCY_MAP[currency]?.name || currency} ({CURRENCY_MAP[currency]?.symbol || currency})
                    </span>
                    <div className="h-px bg-theme-light-blue/20 flex-1"></div>
                  </div>

                  <div className="space-y-3">
                    {txs.map((tx, idx) => (
                      <div key={idx} className="flex items-center justify-between bg-theme-surface/30 rounded-2xl p-4 md:p-5 border border-transparent hover:border-theme-surface transition-colors">
                        <div className="flex flex-col items-center w-1/3">
                          <span className="text-xs text-theme-text-muted mb-1">付款方</span>
                          <span className="font-bold text-white truncate max-w-full text-sm">{tx.fromName}</span>
                        </div>
                        
                        <div className="flex flex-col items-center w-1/3 px-2">
                          <span className="text-lg font-bold text-theme-light-blue whitespace-nowrap">
                            {CURRENCY_MAP[currency]?.symbol || currency} {tx.amount.toFixed(2)}
                          </span>
                          <div className="w-full h-px bg-theme-light-blue/30 mt-1 relative">
                            <div className="absolute right-0 top-1/2 transform translate-x-1/2 -translate-y-1/2 border-t-[4px] border-l-[6px] border-b-[4px] border-transparent border-l-theme-light-blue/50"></div>
                          </div>
                        </div>

                        <div className="flex flex-col items-center w-1/3">
                          <span className="text-xs text-theme-text-muted mb-1">收款方</span>
                          <span className="font-bold text-white truncate max-w-full text-sm">{tx.toName}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="mt-16 border-t border-theme-surface pt-6 text-center">
            <p className="text-xs text-theme-text-muted">Generated by Travel Splitter App</p>
            <p className="text-[10px] text-theme-text-muted/50 mt-1">Multi-Currency Isolated Algorithm</p>
          </div>
        </div>
      </div>

      <div className="fixed bottom-0 left-0 w-full p-4 md:p-6 bg-theme-navy/90 backdrop-blur-md border-t border-theme-surface flex justify-center z-50">
        <div className="w-full max-w-md md:max-w-xl flex gap-4">
          <button 
            onClick={downloadUrl ? handleDownload : handleGeneratePoster}
            disabled={isGenerating}
            className={`flex-1 h-14 rounded-2xl font-bold text-lg flex items-center justify-center shadow-lg transition-all active:scale-95
              ${downloadUrl 
                ? 'bg-[#52e8c6] text-theme-navy shadow-[#52e8c6]/20' 
                : 'bg-theme-light-blue text-theme-navy shadow-theme-light-blue/20 hover:bg-[#52e8c6]'
              } ${isGenerating ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            {isGenerating ? '正在渲染图谱...' : (downloadUrl ? '↓ 保存长图到本地' : '✧ 确认生成结算海报')}
          </button>
        </div>
      </div>
      
    </div>
  )
}
